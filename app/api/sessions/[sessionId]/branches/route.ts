import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import { ChatBranch } from '@/models/ChatBranch';
import ChatMessage from '@/models/ChatMessage';
import { ChatSession } from '@/models/ChatSession';
import { User } from '@/models/User';
import { getSessionPermissions } from '@/lib/auth/session-permissions';
import dbConnect from '@/lib/db/mongoose';
import { chatWithLLM } from '@/lib/llm/groq-client';

interface BranchCreationData {
  prompt: string;
  title?: string;
  parentBranchId?: string;
  contextResponse?: string;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();
    const resolvedParams = await params;

    // Find user by email
    const user = await User.findOne({ email: session.user.email });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Check if user has access to this session (owner or participant)
    const permissions = await getSessionPermissions(resolvedParams.sessionId, session.user.email);
    if (!permissions.canRead) {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 });
    }

    // Fetch the session to check if it's shared
    const chatSession = await ChatSession.findById(resolvedParams.sessionId);
    if (!chatSession) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    // If session is shared, get all branches (collaborative)
    // If not shared, get only user's branches (personal)
    const query = chatSession.isShared
      ? { sessionId: resolvedParams.sessionId, isShared: true }
      : { sessionId: resolvedParams.sessionId, userId: user._id };

    const branches = await ChatBranch.find(query)
      .populate('createdBy', 'name email image')
      .sort({ createdAt: -1 });

    return NextResponse.json({ branches });
  } catch (error) {
    console.error('Error fetching branches:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body: BranchCreationData = await request.json();

    if (!body.prompt) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    await dbConnect();
    const resolvedParams = await params;

    // Find user by email
    const user = await User.findOne({ email: session.user.email });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Check if user has write access to this session (owner or participant)
    const permissions = await getSessionPermissions(resolvedParams.sessionId, session.user.email);
    if (!permissions.canWrite) {
      return NextResponse.json({ error: 'Permission denied - cannot create branches in this session' }, { status: 403 });
    }

    // Fetch the session
    const chatSession = await ChatSession.findById(resolvedParams.sessionId);
    if (!chatSession) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    // Generate title from prompt if not provided
    const title = body.title || body.prompt.slice(0, 50) + (body.prompt.length > 50 ? '...' : '');

    // Create context for the LLM
    let systemContent = `You are a helpful AI assistant. Please provide helpful, accurate information related to the user's prompt.`;

    if (body.contextResponse) {
      systemContent += ` The user is asking a follow-up question about this previous response: "${body.contextResponse}".`;
    }

    const contextMessages = [
      {
        role: 'system' as const,
        content: systemContent
      },
      {
        role: 'user' as const,
        content: body.prompt
      }
    ];

    // Generate initial LLM response
    const llmResponse = await chatWithLLM(contextMessages);

    // Create the chat branch first (without chat history)
    // If session is shared, branch is also shared; otherwise personal
    const branch = new ChatBranch({
      userId: user._id,
      sessionId: resolvedParams.sessionId,
      parentBranchId: body.parentBranchId || null,
      title,
      prompt: body.prompt,
      status: 'active',
      messageCount: 2,
      lastMessageAt: new Date(),
      isShared: chatSession.isShared,
      createdBy: user._id,
    });

    const savedBranch = await branch.save();

    // Create initial messages in separate collection
    const userMessage = new ChatMessage({
      parentId: savedBranch._id,
      parentType: 'chatBranch',
      role: 'user',
      content: body.prompt,
      timestamp: new Date(),
      saved: false,
      order: 1,
      userId: user._id
    });

    const assistantMessage = new ChatMessage({
      parentId: savedBranch._id,
      parentType: 'chatBranch',
      role: 'assistant',
      content: llmResponse,
      timestamp: new Date(),
      saved: false,
      order: 2,
      userId: user._id
    });

    // Save both messages
    await Promise.all([
      userMessage.save(),
      assistantMessage.save()
    ]);

    // Update session's last activity
    await ChatSession.findByIdAndUpdate(resolvedParams.sessionId, {
      lastActivity: new Date()
    });

    // Get the created messages for response
    const createdMessages = await ChatMessage.find({
      parentId: savedBranch._id,
      parentType: 'chatBranch',
      userId: user._id
    }).sort({ order: 1 });

    const branchWithMessages = {
      _id: savedBranch._id.toString(),
      userId: savedBranch.userId.toString(),
      sessionId: savedBranch.sessionId.toString(),
      parentBranchId: savedBranch.parentBranchId?.toString() || null,
      title: savedBranch.title,
      prompt: savedBranch.prompt,
      status: savedBranch.status,
      messageCount: savedBranch.messageCount,
      lastMessageAt: savedBranch.lastMessageAt?.toISOString(),
      createdAt: savedBranch.createdAt.toISOString(),
      updatedAt: savedBranch.updatedAt.toISOString(),
      chatHistory: createdMessages.map(msg => ({
        _id: msg._id.toString(),
        role: msg.role,
        content: msg.content,
        timestamp: msg.timestamp,
        saved: msg.saved
      }))
    };

    return NextResponse.json({ branch: branchWithMessages }, { status: 201 });
  } catch (error) {
    console.error('Error creating branch:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}