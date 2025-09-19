import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import { QueryBranch } from '@/models/QueryBranch';
import dbConnect from '@/lib/db/mongoose';
import { chatWithLLMStream } from '@/lib/llm/groq-client';
import { ChatMessage } from '@/types/branch';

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

    const { message } = await request.json();

    if (!message || typeof message !== 'string') {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 }
      );
    }

    await dbConnect();

    const branch = await QueryBranch.findOne({
      _id: resolvedParams.branchId,
      userId: session.user.id
    });

    if (!branch) {
      return NextResponse.json({ error: 'Branch not found' }, { status: 404 });
    }

    // Create user message
    const userMessage: ChatMessage = {
      role: 'user',
      content: message,
      timestamp: new Date(),
      saved: false,
    };

    // Add user message to branch immediately
    branch.chatHistory.push(userMessage);
    await branch.save();

    // Add context from the original question
    const contextMessages = [
      {
        role: 'system' as const,
        content: `You are a helpful assistant discussing a topic from a document. The original question was: "${branch.question}". Please provide helpful, accurate information related to this topic.`
      },
      ...branch.chatHistory
        .filter((msg: { role: string }) => msg.role !== 'user' || msg !== userMessage)
        .map((msg: { role: string; content: string }) => ({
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
            message: userMessage
          })}\n\n`;
          controller.enqueue(encoder.encode(userMessageData));

          // Stream LLM response
          for await (const chunk of chatWithLLMStream(contextMessages)) {
            fullResponse += chunk;
            const data = `data: ${JSON.stringify({
              type: 'chunk',
              chunk
            })}\n\n`;
            controller.enqueue(encoder.encode(data));
          }

          // Create assistant message and save to database
          const assistantMessage: ChatMessage = {
            role: 'assistant',
            content: fullResponse,
            timestamp: new Date(),
            saved: false,
          };

          // Add assistant message to chat history
          const updatedBranch = await QueryBranch.findById(resolvedParams.branchId);
          if (updatedBranch) {
            updatedBranch.chatHistory.push(assistantMessage);
            await updatedBranch.save();
          }

          // Send completion signal with final message
          const endData = `data: ${JSON.stringify({
            type: 'complete',
            message: assistantMessage,
            chatHistory: updatedBranch?.chatHistory || []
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