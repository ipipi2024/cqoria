import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import { redirect } from 'next/navigation';
import { QueryBranch, ChatMessage } from '@/models/QueryBranch';
import { Book } from '@/models/Book';
import { User } from '@/models/User';
import dbConnect from '@/lib/db/mongoose';
import BranchChatInterface from './BranchChatInterface';

interface BranchWithIds {
  _id: { toString(): string };
  userId: { toString(): string };
  bookId: { toString(): string };
  parentBranchId?: { toString(): string };
  highlightId?: { toString(): string };
  title: string;
  question: string;
  status: string;
  chatHistory: Array<ChatMessage & { id?: string }>;
  createdAt: Date;
  updatedAt: Date;
}

interface BookWithIds {
  _id: { toString(): string };
  userId: { toString(): string };
  title: string;
  author?: string;
  filename: string;
  fileUrl: string;
  fileType: string;
  totalPages: number;
  currentPage: number;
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
}

interface BranchChatPageProps {
  params: Promise<{
    id: string;
    branchId: string;
  }>;
}

interface HighlightType {
  _id?: string;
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

export default async function BranchChatPage({
  params,
}: BranchChatPageProps) {
  const resolvedParams = await params;

  // Debug logging
  console.log('Resolved params:', resolvedParams);
  console.log('Book ID:', resolvedParams.id);
  console.log('Branch ID:', resolvedParams.branchId);

  // Validate parameters
  if (!resolvedParams.id || resolvedParams.id === 'undefined') {
    console.error('Invalid book ID:', resolvedParams.id);
    redirect('/books');
  }

  if (!resolvedParams.branchId || resolvedParams.branchId === 'undefined') {
    console.error('Invalid branch ID:', resolvedParams.branchId);
    redirect('/books');
  }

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

  // Fetch the branch
  const branch = await QueryBranch.findOne({
    _id: resolvedParams.branchId,
    userId: user._id,
    bookId: resolvedParams.id,
  }).lean() as unknown as BranchWithIds;

  if (!branch) {
    redirect(`/books/${resolvedParams.id}`);
  }

  // Fetch the book for context
  const book = await Book.findOne({
    _id: resolvedParams.id,
    userId: user._id,
  }).lean() as unknown as BookWithIds;

  if (!book) {
    redirect('/books');
  }

  // Serialize the data
  const serializedBranch = {
    _id: branch._id.toString(),
    userId: branch.userId.toString(),
    bookId: branch.bookId.toString(),
    parentBranchId: branch.parentBranchId?.toString() || null,
    highlightId: branch.highlightId?.toString(),
    title: branch.title,
    question: branch.question,
    status: branch.status as 'active' | 'resolved' | 'archived',
    chatHistory: branch.chatHistory.map((msg: ChatMessage & { id?: string }) => ({
      role: msg.role,
      content: msg.content,
      timestamp: msg.timestamp,
      saved: msg.saved,
    })),
    createdAt: branch.createdAt,
    updatedAt: branch.updatedAt,
  };

  const serializedBook = {
    id: book._id.toString(),
    userId: book.userId.toString(),
    title: book.title,
    author: book.author || '',
    fileUrl: book.fileUrl,
    fileType: book.fileType as 'pdf',
    totalPages: book.totalPages,
    currentPage: book.currentPage,
    lastReadPosition: {
      page: book.currentPage,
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
    <BranchChatInterface
      branch={serializedBranch}
      book={serializedBook}
    />
  );
}