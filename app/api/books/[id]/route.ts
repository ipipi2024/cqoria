import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { Book } from '@/models/Book';
import { User } from '@/models/User';
import { QueryBranch } from '@/models/QueryBranch';
import dbConnect from '@/lib/db/mongoose';
import { deleteFromFirebase } from '@/lib/firebase';
import { UpdateBookRequest, BookLeanDocument } from '@/types/book';
import mongoose from 'mongoose';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id } = await params;

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: 'Invalid book ID' },
        { status: 400 }
      );
    }

    // Find book by ID and user
    const book = await Book.findOne({
      _id: id,
      userId: user._id,
    }).lean() as BookLeanDocument | null;

    if (!book) {
      return NextResponse.json(
        { error: 'Book not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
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
      }
    });

  } catch (error) {
    console.error('Error fetching book:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id } = await params;

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: 'Invalid book ID' },
        { status: 400 }
      );
    }

    const body: UpdateBookRequest = await req.json();

    // Update book
    const updatedBook = await Book.findOneAndUpdate(
      {
        _id: id,
        userId: user._id,
      },
      {
        $set: {
          ...body,
          updatedAt: new Date(),
        }
      },
      { new: true }
    );

    if (!updatedBook) {
      return NextResponse.json(
        { error: 'Book not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        id: updatedBook._id.toString(),
        userId: updatedBook.userId.toString(),
        title: updatedBook.title,
        author: updatedBook.author,
        fileUrl: updatedBook.fileUrl,
        fileType: updatedBook.fileType,
        totalPages: updatedBook.totalPages,
        currentPage: updatedBook.currentPage,
        lastReadPosition: updatedBook.lastReadPosition,
        highlights: updatedBook.highlights,
        thumbnail: updatedBook.thumbnail,
        fileSize: updatedBook.fileSize,
        createdAt: updatedBook.createdAt.toISOString(),
        updatedAt: updatedBook.updatedAt.toISOString(),
      }
    });

  } catch (error) {
    console.error('Error updating book:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id } = await params;

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: 'Invalid book ID' },
        { status: 400 }
      );
    }

    // Find book first to get publicId for Cloudinary deletion
    const book = await Book.findOne({
      _id: id,
      userId: user._id,
    });

    if (!book) {
      return NextResponse.json(
        { error: 'Book not found' },
        { status: 404 }
      );
    }

    // Delete from Firebase Storage first
    try {
      await deleteFromFirebase(book.publicId);
    } catch (firebaseError) {
      console.error('Error deleting from Firebase:', firebaseError);
      // Continue with database deletion even if Firebase fails
    }

    // Delete all query branches associated with this book
    try {
      await deleteAllQueryBranchesForBook(id, user._id.toString());
    } catch (branchError) {
      console.error('Error deleting query branches:', branchError);
      // Continue with book deletion even if branch cleanup fails
    }

    // Delete from database
    await Book.findByIdAndDelete(id);

    return NextResponse.json({
      success: true,
      message: 'Book deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting book:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

async function deleteAllQueryBranchesForBook(bookId: string, userId: string) {
  // Find all root branches (branches without parent) for this book
  const rootBranches = await QueryBranch.find({
    bookId: bookId,
    userId: userId,
    parentBranchId: null
  });

  // Recursively delete each root branch and its children
  for (const rootBranch of rootBranches) {
    await deleteBranchAndChildren(rootBranch._id.toString(), userId);
  }
}

async function deleteBranchAndChildren(branchId: string, userId: string) {
  // Find all child branches
  const childBranches = await QueryBranch.find({
    parentBranchId: branchId,
    userId: userId
  });

  // Recursively delete children
  for (const child of childBranches) {
    await deleteBranchAndChildren(child._id.toString(), userId);
  }

  // Delete the branch itself
  await QueryBranch.findByIdAndDelete(branchId);
}