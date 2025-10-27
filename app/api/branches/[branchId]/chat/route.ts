import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import { QueryBranch } from '@/models/QueryBranch';
import ChatMessage from '@/models/ChatMessage';
import { User } from '@/models/User';
import dbConnect from '@/lib/db/mongoose';
import { chatWithLLMStream } from '@/lib/llm/groq-client';
import { ChatMessage as ChatMessageType } from '@/types/branch';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ branchId: string }> }
) {
  try {
    const resolvedParams = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { message, model } = await request.json();

    if (!message || typeof message !== 'string') {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 }
      );
    }

    await dbConnect();

    // Find user by email
    const user = await User.findOne({ email: session.user.email });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const branch = await QueryBranch.findOne({
      _id: resolvedParams.branchId,
      userId: user._id
    });

    if (!branch) {
      return NextResponse.json({ error: 'Branch not found' }, { status: 404 });
    }

    // Get the next order number for messages
    const lastMessage = await ChatMessage.findOne({
      parentId: resolvedParams.branchId,
      parentType: 'queryBranch'
    }).sort({ order: -1 });

    const nextOrder = (lastMessage?.order || 0) + 1;

    // Create and save user message
    const userMessage = new ChatMessage({
      parentId: resolvedParams.branchId,
      parentType: 'queryBranch',
      role: 'user',
      content: message,
      timestamp: new Date(),
      saved: false,
      order: nextOrder,
      userId: user._id
    });

    await userMessage.save();

    // Get existing chat history from separate collection
    const existingMessages = await ChatMessage.find({
      parentId: resolvedParams.branchId,
      parentType: 'queryBranch',
      userId: user._id,
      order: { $lt: nextOrder } // Exclude the just-added user message
    }).sort({ order: 1 }).limit(50); // Limit context to last 50 messages

    // Add context from the original question
    const contextMessages = [
      {
        role: 'system' as const,
        content: `You are a helpful assistant discussing a topic from a document. The original question was: "${branch.prompt}". Please provide helpful, accurate information related to this topic.`
      },
      ...existingMessages.map(msg => ({
        role: msg.role,
        content: msg.content
      })),
      {
        role: 'user' as const,
        content: message
      }
    ];

    // Create a readable stream for Server-Sent Events
    const encoder = new TextEncoder();
    let fullResponse = '';

    const stream = new ReadableStream({
      async start(controller) {
        try {
          // Send user message first
          const userMessageData = `data: ${JSON.stringify({
            type: 'userMessage',
            message: {
              role: userMessage.role,
              content: userMessage.content,
              timestamp: userMessage.timestamp,
              saved: userMessage.saved
            }
          })}\n\n`;
          controller.enqueue(encoder.encode(userMessageData));

          // Stream LLM response
          for await (const chunk of chatWithLLMStream(contextMessages, model)) {
            fullResponse += chunk;
            const data = `data: ${JSON.stringify({
              type: 'chunk',
              chunk
            })}\n\n`;
            controller.enqueue(encoder.encode(data));
          }

          // Create and save assistant message
          const assistantMessage = new ChatMessage({
            parentId: resolvedParams.branchId,
            parentType: 'queryBranch',
            role: 'assistant',
            content: fullResponse,
            timestamp: new Date(),
            saved: false,
            order: nextOrder + 1,
            userId: user._id
          });

          await assistantMessage.save();

          // Update branch metadata
          await QueryBranch.findByIdAndUpdate(resolvedParams.branchId, {
            messageCount: (branch.messageCount || 0) + 2,
            lastMessageAt: new Date()
          });

          // Get updated chat history for response
          const updatedMessages = await ChatMessage.find({
            parentId: resolvedParams.branchId,
            parentType: 'queryBranch',
            userId: user._id
          }).sort({ order: 1 });

          // Send completion signal with final message
          const endData = `data: ${JSON.stringify({
            type: 'complete',
            message: {
              role: assistantMessage.role,
              content: assistantMessage.content,
              timestamp: assistantMessage.timestamp,
              saved: assistantMessage.saved
            },
            chatHistory: updatedMessages.map(msg => ({
              role: msg.role,
              content: msg.content,
              timestamp: msg.timestamp,
              saved: msg.saved
            }))
          })}\n\n`;
          controller.enqueue(encoder.encode(endData));
          controller.close();
        } catch (error) {
          console.error('Streaming error:', error);
          const errorData = `data: ${JSON.stringify({
            type: 'error',
            error: 'Stream error occurred'
          })}\n\n`;
          controller.enqueue(encoder.encode(errorData));
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    });
  } catch (error) {
    console.error('Error in chat stream:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}