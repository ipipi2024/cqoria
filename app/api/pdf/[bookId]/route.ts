import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db/mongoose';
import { Book } from '@/models/Book';
import { User } from '@/models/User';
import { getServerSession } from 'next-auth';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ bookId: string }> }
) {
  try {
    const session = await getServerSession();
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();

    // Await params in Next.js 15
    const { bookId } = await params;

    // Find user by email
    const user = await User.findOne({ email: session.user.email });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Find the book and verify ownership
    const book = await Book.findOne({
      _id: bookId,
      userId: user._id
    });

    if (!book) {
      return NextResponse.json({ error: 'Book not found' }, { status: 404 });
    }

    // Fetch the PDF from Firebase Storage using streaming approach
    const firebaseResponse = await fetch(book.fileUrl);

    if (!firebaseResponse.ok) {
      console.error(`Firebase fetch failed: ${firebaseResponse.status} ${firebaseResponse.statusText}`);
      return NextResponse.json(
        { error: 'PDF file not available' },
        { status: firebaseResponse.status === 404 ? 404 : 502 }
      );
    }

    // Verify the response body exists for streaming
    if (!firebaseResponse.body) {
      console.error('Firebase response has no body for streaming');
      return NextResponse.json(
        { error: 'PDF stream not available' },
        { status: 502 }
      );
    }

    // Stream the PDF directly from Firebase to client without loading into memory
    // This prevents memory issues with large files (50MB+) and works within Vercel limits
    const headers = new Headers({
      'Content-Type': 'application/pdf',
      'Cache-Control': 'public, max-age=3600', // Cache for 1 hour
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET',
      'Access-Control-Allow-Headers': 'Content-Type',
    });

    // Forward Content-Length from Firebase if available for better browser handling
    const contentLength = firebaseResponse.headers.get('content-length');
    if (contentLength) {
      headers.set('Content-Length', contentLength);
    }

    // Return the stream directly - NextResponse will handle the streaming
    return new NextResponse(firebaseResponse.body, {
      status: 200,
      headers,
    });

  } catch (error) {
    console.error('Error serving PDF:', error);

    // Provide more specific error messages for common streaming failures
    if (error instanceof TypeError && error.message.includes('fetch')) {
      return NextResponse.json(
        { error: 'Unable to connect to file storage' },
        { status: 502 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to load PDF' },
      { status: 500 }
    );
  }
}