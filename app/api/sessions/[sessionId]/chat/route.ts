import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import { ChatSession } from '@/models/ChatSession';
import ChatMessage from '@/models/ChatMessage';
import { User } from '@/models/User';
import dbConnect from '@/lib/db/mongoose';
import { chatWithLLM, ChatMessage as LLMChatMessage } from '@/lib/llm/groq-client';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { message } = body;

    if (!message) {
      return NextResponse.json(
        { error: 'Message is required' },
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

    // Build context from existing chat history
    const contextMessages: LLMChatMessage[] = [
      {
        role: 'system',
        content: 'You are a helpful AI assistant. Please provide helpful, accurate information related to the user\'s prompt.'
      }
    ];

    // Get existing chat history from separate collection
    const existingMessages = await ChatMessage.find({
      parentId: resolvedParams.sessionId,
      parentType: 'session',
      userId: user._id
    }).sort({ order: 1 }).limit(50); // Limit context to last 50 messages

    // Add existing chat history as context
    for (const msg of existingMessages) {
      if (msg.role === 'user' || msg.role === 'assistant') {
        contextMessages.push({
          role: msg.role,
          content: msg.content
        });
      }
    }

    // Add the new user message
    contextMessages.push({
      role: 'user',
      content: message
    });

    // Create a streaming response
    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        try {
          // Generate LLM response (this should be made streaming in the future)
          const llmResponse = await chatWithLLM(contextMessages);

          // Simulate streaming by sending chunks
          const chunks = llmResponse.split(' ');
          let currentResponse = '';

          for (let i = 0; i < chunks.length; i++) {
            currentResponse += (i > 0 ? ' ' : '') + chunks[i];

            const data = JSON.stringify({
              content: chunks[i] + (i < chunks.length - 1 ? ' ' : ''),
              done: false
            });

            controller.enqueue(encoder.encode(`data: ${data}\n\n`));

            // Small delay to simulate streaming
            await new Promise(resolve => setTimeout(resolve, 50));
          }

          // Get the next order number for messages
          const lastMessage = await ChatMessage.findOne({
            parentId: resolvedParams.sessionId,
            parentType: 'session'
          }).sort({ order: -1 });

          const nextOrder = (lastMessage?.order || 0) + 1;

          // Save the new messages to separate collection
          const userMessage = new ChatMessage({
            parentId: resolvedParams.sessionId,
            parentType: 'session',
            role: 'user',
            content: message,
            timestamp: new Date(),
            saved: false,
            order: nextOrder,
            userId: user._id
          });

          const assistantMessage = new ChatMessage({
            parentId: resolvedParams.sessionId,
            parentType: 'session',
            role: 'assistant',
            content: llmResponse,
            timestamp: new Date(),
            saved: false,
            order: nextOrder + 1,
            userId: user._id
          });

          // Save both messages
          await Promise.all([
            userMessage.save(),
            assistantMessage.save()
          ]);

          // Update session metadata
          await ChatSession.findByIdAndUpdate(resolvedParams.sessionId, {
            lastActivity: new Date(),
            messageCount: (chatSession.messageCount || 0) + 2,
            lastMessageAt: new Date()
          });

          // Send completion signal
          const doneData = JSON.stringify({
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

  } catch (error) {
    console.error('Error in session chat:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}