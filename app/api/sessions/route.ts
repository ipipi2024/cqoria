import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import { ChatSession } from '@/models/ChatSession';
import { ChatParticipant } from '@/models/ChatParticipant';
import ChatMessage from '@/models/ChatMessage';
import { User } from '@/models/User';
import dbConnect from '@/lib/db/mongoose';
import { chatWithLLM, chatWithLLMStream } from '@/lib/llm/groq-client';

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

    // Get query parameters
    const includeShared = searchParams.get('includeShared') === 'true';

    let sessionQuery: Record<string, unknown> = { userId: user._id };
    let sharedSessionIds: string[] = [];

    if (includeShared) {
      // Get sessions where user is a participant
      const participantSessions = await ChatParticipant.find({
        userId: user._id,
        status: 'active',
      }).distinct('sessionId');

      sharedSessionIds = participantSessions.map(id => id.toString());

      // Include both owned and participated sessions
      sessionQuery = {
        $or: [
          { userId: user._id },
          { _id: { $in: participantSessions } }
        ]
      };
    }

    // Fetch user's chat sessions with pagination
    const [sessions, total] = await Promise.all([
      ChatSession.find(sessionQuery)
        .sort({ lastActivity: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ChatSession.countDocuments(sessionQuery),
    ]);

    const formattedSessions = sessions.map((session) => {
      const sessionId = (session._id as { toString(): string }).toString();
      const isParticipant = sharedSessionIds.includes(sessionId);

      return {
        id: sessionId,
        userId: (session.userId as { toString(): string }).toString(),
        title: session.title,
        description: session.description,
        status: session.status,
        isShared: session.isShared || false,
        isParticipant: isParticipant,
        isOwner: (session.userId as { toString(): string }).toString() === user._id.toString(),
        shareSettings: session.shareSettings || null,
        lastActivity: session.lastActivity.toISOString(),
        createdAt: session.createdAt.toISOString(),
        updatedAt: session.updatedAt.toISOString(),
      };
    });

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

    const { title, description, initialPrompt, model } = body;

    // If initialPrompt is provided, create session with streaming response
    if (initialPrompt) {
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

      // Create new chat session first
      const newSession = new ChatSession({
        userId: user._id,
        title: title || initialPrompt.slice(0, 50) + (initialPrompt.length > 50 ? '...' : ''),
        description: description || '',
        status: 'active',
        lastActivity: new Date(),
        messageCount: 2,
        lastMessageAt: new Date(),
      });

      const savedSession = await newSession.save();

      // Create user message first
      const userMessage = new ChatMessage({
        parentId: savedSession._id,
        parentType: 'session',
        role: 'user',
        content: initialPrompt,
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

            // Send session ID first
            const sessionData = JSON.stringify({
              sessionId: savedSession._id.toString(),
              content: '',
              done: false
            });
            controller.enqueue(encoder.encode(`data: ${sessionData}\n\n`));

            // Stream the LLM response
            for await (const chunk of chatWithLLMStream(contextMessages, model)) {
              fullResponse += chunk;

              const data = JSON.stringify({
                sessionId: savedSession._id.toString(),
                content: chunk,
                done: false
              });
              controller.enqueue(encoder.encode(`data: ${data}\n\n`));
            }

            // Save the assistant message with full response
            const assistantMessage = new ChatMessage({
              parentId: savedSession._id,
              parentType: 'session',
              role: 'assistant',
              content: fullResponse,
              timestamp: new Date(),
              saved: false,
              order: 2,
              userId: user._id
            });

            await assistantMessage.save();

            // Send completion signal
            const doneData = JSON.stringify({
              sessionId: savedSession._id.toString(),
              content: '',
              done: true
            });
            controller.enqueue(encoder.encode(`data: ${doneData}\n\n`));

          } catch (error) {
            console.error('Error in chat stream:', error);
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
    } else {
      // Create empty session only (no initial messages)
      const newSession = new ChatSession({
        userId: user._id,
        title: title || 'New Chat Session',
        description: description || '',
        status: 'active',
        lastActivity: new Date(),
        messageCount: 0,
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
          messageCount: savedSession.messageCount,
          lastMessageAt: savedSession.lastMessageAt?.toISOString(),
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