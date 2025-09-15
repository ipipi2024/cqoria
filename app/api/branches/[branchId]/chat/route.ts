import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import { QueryBranch } from '@/models/QueryBranch';
import dbConnect from '@/lib/db/mongoose';
import { chatWithLLM } from '@/lib/llm/groq-client';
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

    // Add context from the original question
    const contextMessages = [
      {
        role: 'system' as const,
        content: `You are a helpful assistant discussing a topic from a document. The original question was: "${branch.question}". Please provide helpful, accurate information related to this topic.`
      },
      ...branch.chatHistory.map((msg: { role: string; content: string }) => ({
        role: msg.role,
        content: msg.content
      })),
      {
        role: 'user' as const,
        content: message
      }
    ];

    // Get LLM response
    const llmResponse = await chatWithLLM(contextMessages);

    // Create assistant message
    const assistantMessage: ChatMessage = {
      role: 'assistant',
      content: llmResponse,
      timestamp: new Date(),
      saved: false,
    };

    // Add both messages to chat history
    branch.chatHistory.push(userMessage, assistantMessage);
    await branch.save();

    return NextResponse.json({
      userMessage,
      assistantMessage,
      chatHistory: branch.chatHistory
    });
  } catch (error) {
    console.error('Error in chat:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}