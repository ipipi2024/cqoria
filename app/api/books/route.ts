import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { Book } from '@/models/Book';
import { User } from '@/models/User';
import dbConnect from '@/lib/db/mongoose';
import { CreateBookRequest, BookLeanDocument } from '@/types/book';

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession();
    
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    await dbConnect();
    
    // Find user by email
    const user = await User.findOne({ email: session.user.email });
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Get query parameters for pagination
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const sortBy = searchParams.get('sortBy') || 'created';
    const skip = (page - 1) * limit;

    // Determine sort order based on sortBy parameter
    let sortQuery: Record<string, 1 | -1> = { createdAt: -1 }; // Default: recently uploaded
    if (sortBy === 'lastRead') {
      sortQuery = { 'lastReadPosition.timestamp': -1 };
    }

    // Fetch user's books with pagination
    const [books, total] = await Promise.all([
      Book.find({ userId: user._id })
        .sort(sortQuery)
        .skip(skip)
        .limit(limit)
        .lean() as unknown as BookLeanDocument[],
      Book.countDocuments({ userId: user._id }),
    ]);

    const formattedBooks = books.map((book) => ({
      id: book._id.toString(),
      userId: book.userId.toString(),
      title: book.title,
      author: book.author,
      fileUrl: book.fileUrl,
      fileType: book.fileType,
      totalPages: book.totalPages,
      currentPage: book.currentPage,
      lastReadPosition: book.lastReadPosition,
      highlights: book.highlights,
      thumbnail: book.thumbnail,
      fileSize: book.fileSize,
      createdAt: book.createdAt.toISOString(),
      updatedAt: book.updatedAt.toISOString(),
    }));

    return NextResponse.json({
      success: true,
      data: {
        books: formattedBooks,
        total,
        page,
        limit,
      }
    });

  } catch (error) {
    console.error('Error fetching books:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession();
    
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    await dbConnect();
    
    // Find user by email
    const user = await User.findOne({ email: session.user.email });
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    const body: CreateBookRequest = await req.json();
    
    const { title, author, fileUrl, totalPages, fileSize, publicId, thumbnail } = body;

    if (!title || !author || !fileUrl || !totalPages || !publicId) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Create new book
    const newBook = new Book({
      userId: user._id,
      title,
      author,
      fileUrl,
      totalPages,
      fileSize,
      publicId,
      thumbnail,
      currentPage: 1,
      lastReadPosition: {
        page: 1,
        scrollTop: 0,
        timestamp: new Date(),
      },
    });

    const savedBook = await newBook.save();

    return NextResponse.json({
      success: true,
      data: {
        id: savedBook._id.toString(),
        userId: savedBook.userId.toString(),
        title: savedBook.title,
        author: savedBook.author,
        fileUrl: savedBook.fileUrl,
        fileType: savedBook.fileType,
        totalPages: savedBook.totalPages,
        currentPage: savedBook.currentPage,
        lastReadPosition: savedBook.lastReadPosition,
        highlights: savedBook.highlights,
        thumbnail: savedBook.thumbnail,
        fileSize: savedBook.fileSize,
        createdAt: savedBook.createdAt.toISOString(),
        updatedAt: savedBook.updatedAt.toISOString(),
      }
    });

  } catch (error) {
    console.error('Error creating book:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}