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
    const branch = await ChatBranch.findById(resolvedParams.branchId);

    if (!branch) {
      return NextResponse.json({ error: 'Branch not found' }, { status: 404 });
    }

    // Check if user has write access to the parent session
    const permissions = await getSessionPermissions(branch.sessionId.toString(), session.user.email);
    if (!permissions.canWrite) {
      return NextResponse.json({ error: 'Permission denied - cannot chat in this branch' }, { status: 403 });
    }

    // For shared branches, verify it's actually shared
    const chatSession = await ChatSession.findById(branch.sessionId);
    if (branch.isShared && (!chatSession || !chatSession.isShared)) {
      return NextResponse.json({ error: 'Branch is not properly shared' }, { status: 403 });
    }

    // Get existing chat history from separate collection
    // For shared branches, get all messages; for personal, only user's messages
    const existingMessages = await ChatMessage.find({
      parentId: resolvedParams.branchId,
      parentType: 'chatBranch'
    }).sort({ order: 1 }).limit(50); // Limit context to last 50 messages

    // Prepare messages for LLM including chat history
    const messages: Array<{role: 'system' | 'user' | 'assistant', content: string}> = [
      {
        role: 'system' as const,
        content: 'You are a helpful AI assistant. Please provide helpful, accurate information related to the user\'s prompt.'
      }
    ];

    // Add chat history
    existingMessages.forEach(msg => {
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

    // Create a streaming response
    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        try {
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
            parentId: resolvedParams.branchId,
            parentType: 'chatBranch'
          }).sort({ order: -1 });

          const nextOrder = (lastMessage?.order || 0) + 1;

          // Create and save new messages to separate collection
          const newUserMessage = new ChatMessage({
            parentId: resolvedParams.branchId,
            parentType: 'chatBranch',
            role: 'user',
            content: prompt,
            timestamp: new Date(),
            saved: false,
            order: nextOrder,
            userId: user._id
          });

          const newAssistantMessage = new ChatMessage({
            parentId: resolvedParams.branchId,
            parentType: 'chatBranch',
            role: 'assistant',
            content: llmResponse,
            timestamp: new Date(),
            saved: false,
            order: nextOrder + 1,
            userId: user._id
          });

          // Save both messages
          await Promise.all([
            newUserMessage.save(),
            newAssistantMessage.save()
          ]);

          // Update branch metadata
          await ChatBranch.findByIdAndUpdate(resolvedParams.branchId, {
            messageCount: (branch.messageCount || 0) + 2,
            lastMessageAt: new Date()
          });

          // Update session's last activity
          await ChatSession.findByIdAndUpdate(branch.sessionId, {
            lastActivity: new Date()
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
    console.error('Error in chat:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}