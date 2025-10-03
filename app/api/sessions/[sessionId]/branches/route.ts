import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import { ChatBranch } from '@/models/ChatBranch';
import ChatMessage from '@/models/ChatMessage';
import { ChatSession } from '@/models/ChatSession';
import { User } from '@/models/User';
import { getSessionPermissions } from '@/lib/auth/session-permissions';
import dbConnect from '@/lib/db/mongoose';
import { chatWithLLM, chatWithLLMStream } from '@/lib/llm/groq-client';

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

    // Create the chat branch first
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

    // Create user message first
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

    await userMessage.save();

    // Create a streaming response
    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        try {
          let fullResponse = '';

          // Send branch ID first
          const branchData = JSON.stringify({
            branchId: savedBranch._id.toString(),
            content: '',
            done: false
          });
          controller.enqueue(encoder.encode(`data: ${branchData}\n\n`));

          // Stream the LLM response
          for await (const chunk of chatWithLLMStream(contextMessages)) {
            fullResponse += chunk;

            const data = JSON.stringify({
              branchId: savedBranch._id.toString(),
              content: chunk,
              done: false
            });
            controller.enqueue(encoder.encode(`data: ${data}\n\n`));
          }

          // Save the assistant message with full response
          const assistantMessage = new ChatMessage({
            parentId: savedBranch._id,
            parentType: 'chatBranch',
            role: 'assistant',
            content: fullResponse,
            timestamp: new Date(),
            saved: false,
            order: 2,
            userId: user._id
          });

          await assistantMessage.save();

          // Update session's last activity
          await ChatSession.findByIdAndUpdate(resolvedParams.sessionId, {
            lastActivity: new Date()
          });

          // Send completion signal
          const doneData = JSON.stringify({
            branchId: savedBranch._id.toString(),
            content: '',
            done: true
          });
          controller.enqueue(encoder.encode(`data: ${doneData}\n\n`));

        } catch (error) {
          console.error('Error in branch stream:', error);
          const errorData = JSON.stringify({
            error: 'Failed to generate response',
            done: true
          });
          controller.enqueue(encoder.encode(`data: ${errorData}\n\n`));
        } finally {
          controller.close();
        }
      }
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  } catch (error) {
    console.error('Error creating branch:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}