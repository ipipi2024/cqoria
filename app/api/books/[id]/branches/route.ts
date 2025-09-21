import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import { QueryBranch } from '@/models/QueryBranch';
import dbConnect from '@/lib/db/mongoose';
import { BranchCreationData } from '@/types/branch';
import { chatWithLLM } from '@/lib/llm/groq-client';
import { Book } from '@/models/Book';

interface BookWithHighlights {
  _id: string;
  title: string;
  highlights?: Array<{
    _id: { toString(): string };
    text: string;
  }>;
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

    if (!body.prompt || !body.bookId) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    await dbConnect();
    const resolvedParams = await params;

    // Generate title from prompt if not provided
    const title = body.title || body.prompt.slice(0, 50) + (body.prompt.length > 50 ? '...' : '');

    // Get book details for context
    const book = await Book.findOne({
      _id: resolvedParams.id,
      userId: session.user.id,
    }).lean() as unknown as BookWithHighlights;

    if (!book) {
      return NextResponse.json({ error: 'Book not found' }, { status: 404 });
    }

    // Get highlighted text if highlightId is provided
    let highlightedText = '';
    if (body.highlightId && book.highlights) {
      const highlight = book.highlights.find((h) => h._id.toString() === body.highlightId);
      if (highlight) {
        highlightedText = highlight.text;
      }
    }

    // Create context for the LLM
    let systemContent = `You are a helpful assistant discussing content from the document "${book.title}".`;

    if (highlightedText) {
      systemContent += ` The user highlighted this text: "${highlightedText}".`;
    }

    if (body.contextResponse) {
      systemContent += ` The user is asking a follow-up question about this previous response: "${body.contextResponse}".`;
    }

    systemContent += ` Please provide helpful, accurate information related to the user's prompt.`;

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
      highlightId: body.highlightId || null,
      title,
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