import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { Book } from '@/models/Book';
import dbConnect from '@/lib/db/mongoose';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; highlightId: string }> }
) {
  try {
    const resolvedParams = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();

    await dbConnect();

    const book = await Book.findOne({
      _id: resolvedParams.id,
      userId: session.user.id
    });

    if (!book) {
      return NextResponse.json({ error: 'Book not found' }, { status: 404 });
    }

    const highlightIndex = book.highlights.findIndex(
      (h: { _id: { toString(): string } }) => h._id.toString() === resolvedParams.highlightId
    );

    if (highlightIndex === -1) {
      return NextResponse.json({ error: 'Highlight not found' }, { status: 404 });
    }

    // Update highlight properties
    if (body.color !== undefined) {
      book.highlights[highlightIndex].color = body.color;
    }
    if (body.note !== undefined) {
      book.highlights[highlightIndex].note = body.note;
    }

    await book.save();

    return NextResponse.json({
      highlight: book.highlights[highlightIndex]
    });
  } catch (error) {
    console.error('Error updating highlight:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; highlightId: string }> }
) {
  try {
    const resolvedParams = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();

    const book = await Book.findOne({
      _id: resolvedParams.id,
      userId: session.user.id
    });

    if (!book) {
      return NextResponse.json({ error: 'Book not found' }, { status: 404 });
    }

    const highlightIndex = book.highlights.findIndex(
      (h: { _id: { toString(): string } }) => h._id.toString() === resolvedParams.highlightId
    );

    if (highlightIndex === -1) {
      return NextResponse.json({ error: 'Highlight not found' }, { status: 404 });
    }

    // Remove highlight
    book.highlights.splice(highlightIndex, 1);
    await book.save();

    // TODO: Also delete associated branches
    // This would require importing QueryBranch model and deleting branches
    // where highlightId matches params.highlightId

    return NextResponse.json({ message: 'Highlight deleted successfully' });
  } catch (error) {
    console.error('Error deleting highlight:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}