import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import { QueryBranch } from '@/models/QueryBranch';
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

    const branches = await QueryBranch.find({
      bookId: resolvedParams.id,
      userId: session.user.id
    }).sort({ createdAt: -1 });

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

    // Get book details for context
    const book = await Book.findOne({
      _id: resolvedParams.id,
      userId: session.user.id,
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

    // Create initial chat history with user prompt and assistant response
    const initialChatHistory = [
      {
        role: 'user' as const,
        content: body.prompt,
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

    const branch = new QueryBranch({
      userId: session.user.id,
      bookId: resolvedParams.id,
      parentBranchId: body.parentBranchId || null,
      title: body.title,
      prompt: body.prompt,
      chatHistory: initialChatHistory,
      status: 'active',
    });

    await branch.save();

    return NextResponse.json({ branch }, { status: 201 });
  } catch (error) {
    console.error('Error creating branch:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}