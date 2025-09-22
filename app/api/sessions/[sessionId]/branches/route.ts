import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import { ChatBranch } from '@/models/ChatBranch';
import { ChatSession } from '@/models/ChatSession';
import { User } from '@/models/User';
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

    const branches = await ChatBranch.find({
      sessionId: resolvedParams.sessionId,
      userId: user._id
    }).sort({ createdAt: -1 });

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

    // Verify session exists and belongs to user
    const chatSession = await ChatSession.findOne({
      _id: resolvedParams.sessionId,
      userId: user._id,
    });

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

    // Create initial chat history with user prompt and assistant response
    const initialChatHistory = [
      {
        role: 'user' as const,
        content: body.prompt,
        timestamp: new Date(),
        saved: false,
      },
      {
        role: 'assistant' as const,
        content: llmResponse,
        timestamp: new Date(),
        saved: false,
      }
    ];

    const branch = new ChatBranch({
      userId: user._id,
      sessionId: resolvedParams.sessionId,
      parentBranchId: body.parentBranchId || null,
      title,
      prompt: body.prompt,
      chatHistory: initialChatHistory,
      status: 'active',
    });

    await branch.save();

    // Update session's last activity
    await ChatSession.findByIdAndUpdate(resolvedParams.sessionId, {
      lastActivity: new Date()
    });

    return NextResponse.json({ branch }, { status: 201 });
  } catch (error) {
    console.error('Error creating branch:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}