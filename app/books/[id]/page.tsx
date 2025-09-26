import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import dbConnect from '@/lib/db/mongoose';
import { Book } from '@/models/Book';
import { User } from '@/models/User';
import { BookResponse, BookLeanDocument } from '@/types/book';
import PDFViewer from '@/components/pdf-viewer';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import mongoose from 'mongoose';

interface BookPageProps {
  params: Promise<{
    id: string;
  }>;
}

async function getBook(bookId: string, userEmail: string): Promise<BookResponse | null> {
  try {
    await dbConnect();
    
    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(bookId)) {
      return null;
    }

    // Find user by email
    const user = await User.findOne({ email: userEmail });
    if (!user) {
      return null;
    }

    // Find book by ID and user
    const book = await Book.findOne({
      _id: bookId,
      userId: user._id,
    }).lean() as BookLeanDocument | null;

    if (!book) {
      return null;
    }

    return {
      id: book._id.toString(),
      userId: book.userId.toString(),
      title: book.title,
      author: book.author,
      fileUrl: book.fileUrl,
      fileType: book.fileType,
      totalPages: book.totalPages,
      currentPage: book.currentPage,
      lastReadPosition: book.lastReadPosition,
      thumbnail: book.thumbnail,
      fileSize: book.fileSize,
      createdAt: book.createdAt.toISOString(),
      updatedAt: book.updatedAt.toISOString(),
    };
  } catch (error) {
    console.error('Error fetching book:', error);
    return null;
  }
}

export default async function BookViewerPage({ params }: BookPageProps) {
  const session = await getServerSession();
  
  if (!session?.user?.email) {
    redirect('/auth/signin');
  }

  const { id } = await params;
  const book = await getBook(id, session.user.email);

  if (!book) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center transition-colors duration-300">
        <div className="text-center max-w-md mx-auto p-6">
          <div className="bg-red-100 dark:bg-red-900/20 text-red-700 dark:text-red-300 p-4 rounded-lg mb-4 border border-red-200 dark:border-red-800 transition-colors duration-300">
            <h1 className="font-medium text-lg mb-2">Book Not Found</h1>
            <p className="text-sm">
              The book you&apos;re looking for doesn&apos;t exist or you don&apos;t have permission to view it.
            </p>
          </div>
          <Link
            href="/books"
            className="inline-flex items-center px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Library
          </Link>
        </div>
      </div>
    );
  }

  return <PDFViewer book={book} />;
}

export async function generateMetadata({ params }: BookPageProps) {
  const session = await getServerSession();
  
  if (!session?.user?.email) {
    return {
      title: 'Sign In Required - CQORIA',
      description: 'Please sign in to view this book.',
    };
  }

  const { id } = await params;
  const book = await getBook(id, session.user.email);

  if (!book) {
    return {
      title: 'Book Not Found - CQORIA',
      description: 'The requested book could not be found.',
    };
  }

  return {
    title: `${book.title} - CQORIA`,
    description: `Read "${book.title}" by ${book.author} in your CQORIA digital library.`,
  };
}