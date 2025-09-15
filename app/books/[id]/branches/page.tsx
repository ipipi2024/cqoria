import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import { redirect } from 'next/navigation';
import { QueryBranch, ChatMessage } from '@/models/QueryBranch';
import { Book } from '@/models/Book';
import { User } from '@/models/User';
import dbConnect from '@/lib/db/mongoose';
import BranchOverviewInterface from './BranchOverviewInterface';

interface BranchOverviewPageProps {
  params: Promise<{
    id: string;
  }>;
}

interface QueryBranchType {
  _id: string | object;
  userId: string | object;
  bookId: string | object;
  parentBranchId?: string | object | null;
  highlightId?: string | object | null;
  title: string;
  question: string;
  status: string;
  chatHistory: (ChatMessage & { id?: string })[];
  createdAt: Date;
  updatedAt: Date;
}

interface HighlightType {
  _id?: string | object;
  page: number;
  text: string;
  position: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  color: string;
  note?: string;
  createdAt: Date;
}

export default async function BranchOverviewPage({
  params,
}: BranchOverviewPageProps) {
  const resolvedParams = await params;
  const session = await getServerSession(authOptions);

  if (!session?.user?.email) {
    redirect('/auth/signin');
  }

  await dbConnect();

  // Find user by email
  const user = await User.findOne({ email: session.user.email });
  if (!user) {
    redirect('/auth/signin');
  }

  // Fetch the book
  const book = await Book.findOne({
    _id: resolvedParams.id,
    userId: user._id,
  }).lean() as unknown as {
    _id: { toString(): string };
    userId: { toString(): string };
    title: string;
    author?: string;
    filename: string;
    fileUrl?: string;
    totalPages?: number;
    currentPage?: number;
    uploadedAt?: Date;
    createdAt: Date;
    updatedAt: Date;
    highlights: Array<{
      _id?: { toString(): string };
      page: number;
      text: string;
      position: {
        x: number;
        y: number;
        width: number;
        height: number;
      };
      color?: string;
      note?: string;
      createdAt: Date;
    }>;
  };

  if (!book) {
    redirect('/books');
  }

  // Fetch all branches for this book
  const branches = await QueryBranch.find({
    bookId: resolvedParams.id,
    userId: user._id,
  })
    .sort({ createdAt: -1 })
    .lean() as unknown as Array<{
      _id: { toString(): string };
      userId: { toString(): string };
      bookId: { toString(): string };
      parentBranchId?: { toString(): string };
      highlightId?: { toString(): string };
      title: string;
      question: string;
      status: string;
      chatHistory: Array<{ role: string; content: string; timestamp: Date; saved: boolean }>;
      createdAt: Date;
      updatedAt: Date;
    }>;

  // Serialize the data
  const serializedBranches = branches.map((branch) => ({
    _id: branch._id.toString(),
    userId: branch.userId.toString(),
    bookId: branch.bookId.toString(),
    parentBranchId: branch.parentBranchId?.toString() || null,
    highlightId: branch.highlightId?.toString() || null,
    title: branch.title,
    question: branch.question,
    status: branch.status,
    chatHistory: branch.chatHistory.map((msg) => ({
      role: msg.role as 'user' | 'assistant',
      content: msg.content,
      timestamp: msg.timestamp.toISOString(),
      saved: msg.saved || false,
    })),
    createdAt: branch.createdAt.toISOString(),
    updatedAt: branch.updatedAt.toISOString(),
  }));

  const serializedBook = {
    id: book._id.toString(),
    userId: book.userId.toString(),
    title: book.title,
    author: book.author || '',
    fileUrl: book.fileUrl || '',
    fileType: 'pdf' as const,
    totalPages: book.totalPages || 0,
    currentPage: book.currentPage || 1,
    lastReadPosition: {
      page: book.currentPage || 1,
      timestamp: new Date()
    },
    highlights: book.highlights.map((highlight) => ({
      id: highlight._id?.toString() || '',
      page: highlight.page,
      text: highlight.text,
      position: highlight.position,
      color: highlight.color,
      note: highlight.note,
      createdAt: highlight.createdAt
    })),
    createdAt: book.createdAt.toISOString(),
    updatedAt: book.updatedAt.toISOString(),
  };

  return (
    <BranchOverviewInterface
      book={serializedBook}
      branches={serializedBranches}
    />
  );
}