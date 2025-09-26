import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import { QueryBranch } from '@/models/QueryBranch';
import ChatMessage from '@/models/ChatMessage';
import { User } from '@/models/User';
import dbConnect from '@/lib/db/mongoose';
import { BranchCreationData } from '@/types/branch';
import { chatWithLLM } from '@/lib/llm/groq-client';
import { Book } from '@/models/Book';

interface BookData {
  _id: string;
  title: string;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();
    const resolvedParams = await params;

    // Find user by email first
    const user = await User.findOne({ email: session.user.email });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const branches = await QueryBranch.find({
      bookId: resolvedParams.id,
      userId: user._id
    }).sort({ createdAt: -1 });

    // For each branch, fetch its messages from separate collection
    const branchesWithMessages = await Promise.all(
      branches.map(async (branch) => {
        const branchMessages = await ChatMessage.find({
          parentId: branch._id,
          parentType: 'queryBranch',
          userId: user._id
        }).sort({ order: 1 });

        return {
          _id: branch._id.toString(),
          userId: branch.userId.toString(),
          bookId: branch.bookId.toString(),
          parentBranchId: branch.parentBranchId?.toString() || null,
          title: branch.title,
          prompt: branch.prompt,
          status: branch.status,
          messageCount: branch.messageCount,
          lastMessageAt: branch.lastMessageAt?.toISOString(),
          createdAt: branch.createdAt.toISOString(),
          updatedAt: branch.updatedAt.toISOString(),
          chatHistory: branchMessages.map(msg => ({
            _id: msg._id.toString(),
            role: msg.role,
            content: msg.content,
            timestamp: msg.timestamp,
            saved: msg.saved
          }))
        };
      })
    );

    return NextResponse.json({ branches: branchesWithMessages });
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
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body: BranchCreationData = await request.json();

    if (!body.prompt || !body.title) {
      return NextResponse.json(
        { error: 'Missing required fields: prompt and title are required' },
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

    // Get book details for context
    const book = await Book.findOne({
      _id: resolvedParams.id,
      userId: user._id,
    }).lean() as unknown as BookData;

    if (!book) {
      return NextResponse.json({ error: 'Book not found' }, { status: 404 });
    }

    // Create context for the LLM
    let systemContent = `You are a helpful assistant discussing content from the document "${book.title}". The user has shared some text or asked a question about the document. Please provide helpful, accurate information related to their prompt.`;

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

    // Create the query branch first (without chat history)
    const branch = new QueryBranch({
      userId: user._id,
      bookId: resolvedParams.id,
      parentBranchId: body.parentBranchId || null,
      title: body.title,
      prompt: body.prompt,
      status: 'active',
      messageCount: 2,
      lastMessageAt: new Date(),
    });

    const savedBranch = await branch.save();

    // Create initial messages in separate collection
    const userMessage = new ChatMessage({
      parentId: savedBranch._id,
      parentType: 'queryBranch',
      role: 'user',
      content: body.prompt,
      timestamp: new Date(),
      saved: false,
      order: 1,
      userId: user._id
    });

    const assistantMessage = new ChatMessage({
      parentId: savedBranch._id,
      parentType: 'queryBranch',
      role: 'assistant',
      content: llmResponse,
      timestamp: new Date(),
      saved: false,
      order: 2,
      userId: user._id
    });

    // Save both messages
    await Promise.all([
      userMessage.save(),
      assistantMessage.save()
    ]);

    // Get the created messages for response
    const createdMessages = await ChatMessage.find({
      parentId: savedBranch._id,
      parentType: 'queryBranch',
      userId: user._id
    }).sort({ order: 1 });

    const branchWithMessages = {
      _id: savedBranch._id.toString(),
      userId: savedBranch.userId.toString(),
      bookId: savedBranch.bookId.toString(),
      parentBranchId: savedBranch.parentBranchId?.toString() || null,
      title: savedBranch.title,
      prompt: savedBranch.prompt,
      status: savedBranch.status,
      messageCount: savedBranch.messageCount,
      lastMessageAt: savedBranch.lastMessageAt?.toISOString(),
      createdAt: savedBranch.createdAt.toISOString(),
      updatedAt: savedBranch.updatedAt.toISOString(),
      chatHistory: createdMessages.map(msg => ({
        _id: msg._id.toString(),
        role: msg.role,
        content: msg.content,
        timestamp: msg.timestamp,
        saved: msg.saved
      }))
    };

    return NextResponse.json({ branch: branchWithMessages }, { status: 201 });
  } catch (error) {
    console.error('Error creating branch:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}