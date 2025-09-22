import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import { ChatBranch, ChatMessage } from '@/models/ChatBranch';
import { ChatSession } from '@/models/ChatSession';
import { User } from '@/models/User';
import dbConnect from '@/lib/db/mongoose';
import { chatWithLLM } from '@/lib/llm/groq-client';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ branchId: string }> }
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

    const body = await request.json();
    const { prompt } = body;

    if (!prompt) {
      return NextResponse.json(
        { error: 'Prompt is required' },
        { status: 400 }
      );
    }

    // Find the branch
    const branch = await ChatBranch.findOne({
      _id: resolvedParams.branchId,
      userId: user._id
    });

    if (!branch) {
      return NextResponse.json({ error: 'Branch not found' }, { status: 404 });
    }

    // Prepare messages for LLM including chat history
    const messages: Array<{role: 'system' | 'user' | 'assistant', content: string}> = [
      {
        role: 'system' as const,
        content: 'You are a helpful AI assistant. Please provide helpful, accurate information related to the user\'s prompt.'
      }
    ];

    // Add chat history
    branch.chatHistory.forEach((msg: ChatMessage) => {
      messages.push({
        role: msg.role,
        content: msg.content
      });
    });

    // Add the new user message
    messages.push({
      role: 'user' as const,
      content: prompt
    });

    // Get LLM response
    const llmResponse = await chatWithLLM(messages);

    // Add new messages to chat history
    const newUserMessage = {
      role: 'user' as const,
      content: prompt,
      timestamp: new Date(),
      saved: false,
    };

    const newAssistantMessage = {
      role: 'assistant' as const,
      content: llmResponse,
      timestamp: new Date(),
      saved: false,
    };

    branch.chatHistory.push(newUserMessage, newAssistantMessage);
    await branch.save();

    // Update session's last activity
    await ChatSession.findByIdAndUpdate(branch.sessionId, {
      lastActivity: new Date()
    });

    return NextResponse.json({
      success: true,
      response: llmResponse,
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