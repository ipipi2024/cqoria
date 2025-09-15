import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import { Book } from '@/models/Book';
import dbConnect from '@/lib/db/mongoose';
import { HighlightCreationData } from '@/types/highlight';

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

    const book = await Book.findOne({
      _id: resolvedParams.id,
      userId: session.user.id
    });

    if (!book) {
      return NextResponse.json({ error: 'Book not found' }, { status: 404 });
    }

    return NextResponse.json({ highlights: book.highlights });
  } catch (error) {
    console.error('Error fetching highlights:', error);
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

    const body: HighlightCreationData = await request.json();

    if (!body.text || !body.position || typeof body.page !== 'number') {
      return NextResponse.json(
        { error: 'Invalid highlight data' },
        { status: 400 }
      );
    }

    await dbConnect();
    const resolvedParams = await params;

    const book = await Book.findOne({
      _id: resolvedParams.id,
      userId: session.user.id
    });

    if (!book) {
      return NextResponse.json({ error: 'Book not found' }, { status: 404 });
    }

    const newHighlight = {
      page: body.page,
      text: body.text,
      position: body.position,
      color: body.color || '#ffff00',
      note: body.note || '',
      createdAt: new Date(),
    };

    book.highlights.push(newHighlight);
    await book.save();

    // Get the newly created highlight (last one in the array)
    const createdHighlight = book.highlights[book.highlights.length - 1];

    return NextResponse.json({ highlight: createdHighlight }, { status: 201 });
  } catch (error) {
    console.error('Error creating highlight:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}