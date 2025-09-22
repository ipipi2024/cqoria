import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import { ChatSession } from '@/models/ChatSession';
import { ChatBranch } from '@/models/ChatBranch';
import { User } from '@/models/User';
import dbConnect from '@/lib/db/mongoose';
import { chatWithLLM } from '@/lib/llm/groq-client';

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.email) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    await dbConnect();

    // Find user by email
    const user = await User.findOne({ email: session.user.email });
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Get query parameters for pagination
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const skip = (page - 1) * limit;

    // Fetch user's chat sessions with pagination
    const [sessions, total] = await Promise.all([
      ChatSession.find({ userId: user._id })
        .sort({ lastActivity: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ChatSession.countDocuments({ userId: user._id }),
    ]);

    const formattedSessions = sessions.map((session) => ({
      id: (session._id as { toString(): string }).toString(),
      userId: (session.userId as { toString(): string }).toString(),
      title: session.title,
      description: session.description,
      status: session.status,
      lastActivity: session.lastActivity.toISOString(),
      createdAt: session.createdAt.toISOString(),
      updatedAt: session.updatedAt.toISOString(),
    }));

    return NextResponse.json({
      success: true,
      data: {
        sessions: formattedSessions,
        total,
        page,
        limit,
      }
    });

  } catch (error) {
    console.error('Error fetching chat sessions:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.email) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    await dbConnect();

    // Find user by email
    const user = await User.findOne({ email: session.user.email });
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    const body = await req.json();

    const { title, description, initialPrompt } = body;

    // If initialPrompt is provided, create session + branch + LLM response
    if (initialPrompt) {
      // Create new chat session
      const newSession = new ChatSession({
        userId: user._id,
        title: title || initialPrompt.slice(0, 50) + (initialPrompt.length > 50 ? '...' : ''),
        description: description || '',
        status: 'active',
        lastActivity: new Date(),
      });

      const savedSession = await newSession.save();

      // Create context for the LLM
      const systemContent = `You are a helpful AI assistant. Please provide helpful, accurate information related to the user's prompt.`;

      const contextMessages = [
        {
          role: 'system' as const,
          content: systemContent
        },
        {
          role: 'user' as const,
          content: initialPrompt
        }
      ];

      // Generate initial LLM response
      const llmResponse = await chatWithLLM(contextMessages);

      // Create initial chat history with user prompt and assistant response
      const initialChatHistory = [
        {
          role: 'user' as const,
          content: initialPrompt,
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

      // Create initial branch
      const initialBranch = new ChatBranch({
        userId: user._id,
        sessionId: savedSession._id,
        parentBranchId: null,
        title: initialPrompt.slice(0, 50) + (initialPrompt.length > 50 ? '...' : ''),
        prompt: initialPrompt,
        chatHistory: initialChatHistory,
        status: 'active',
      });

      const savedBranch = await initialBranch.save();

      return NextResponse.json({
        success: true,
        data: {
          sessionId: savedSession._id.toString(),
          branchId: savedBranch._id.toString(),
          session: {
            id: savedSession._id.toString(),
            userId: savedSession.userId.toString(),
            title: savedSession.title,
            description: savedSession.description,
            status: savedSession.status,
            lastActivity: savedSession.lastActivity.toISOString(),
            createdAt: savedSession.createdAt.toISOString(),
            updatedAt: savedSession.updatedAt.toISOString(),
          },
          branch: savedBranch
        }
      });
    } else {
      // Legacy behavior: create empty session only
      const newSession = new ChatSession({
        userId: user._id,
        title: title || 'New Chat Session',
        description: description || '',
        status: 'active',
        lastActivity: new Date(),
      });

      const savedSession = await newSession.save();

      return NextResponse.json({
        success: true,
        data: {
          id: savedSession._id.toString(),
          userId: savedSession.userId.toString(),
          title: savedSession.title,
          description: savedSession.description,
          status: savedSession.status,
          lastActivity: savedSession.lastActivity.toISOString(),
          createdAt: savedSession.createdAt.toISOString(),
          updatedAt: savedSession.updatedAt.toISOString(),
        }
      });
    }

  } catch (error) {
    console.error('Error creating chat session:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}