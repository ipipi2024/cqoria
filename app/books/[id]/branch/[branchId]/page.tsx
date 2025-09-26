import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import { redirect } from 'next/navigation';
import { QueryBranch } from '@/models/QueryBranch';
import ChatMessage from '@/models/ChatMessage';
import { Book } from '@/models/Book';
import { User } from '@/models/User';
import dbConnect from '@/lib/db/mongoose';
import BranchChatInterface from './BranchChatInterface';
import { ChatMessage as ChatMessageType } from '@/types/branch';

interface BranchWithIds {
  _id: { toString(): string };
  userId: { toString(): string };
  bookId: { toString(): string };
  parentBranchId?: { toString(): string };
  title: string;
  prompt: string;
  status: string;
  messageCount?: number;
  lastMessageAt?: Date;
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
}

interface BranchChatPageProps {
  params: Promise<{
    id: string;
    branchId: string;
  }>;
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

  // Fetch branch messages from separate collection
  const branchMessages = await ChatMessage.find({
    parentId: resolvedParams.branchId,
    parentType: 'queryBranch',
    userId: user._id
  }).sort({ order: 1 }).lean() as unknown as Array<{
    _id: { toString(): string };
    role: string;
    content: string;
    timestamp: Date;
    saved: boolean;
  }>;

  // Fetch the book for context
  const book = await Book.findOne({
    _id: resolvedParams.id,
    userId: user._id,
  }).lean() as unknown as BookWithIds;

  if (!book) {
    redirect('/books');
  }

  // Fetch all branches for this book to show in sidebar
  const allBranches = await QueryBranch.find({
    bookId: resolvedParams.id,
    userId: user._id,
  }).lean() as unknown as BranchWithIds[];

  // For each branch, fetch its messages from separate collection
  const branchesWithMessages = await Promise.all(
    allBranches.map(async (b) => {
      const bMessages = await ChatMessage.find({
        parentId: b._id.toString(),
        parentType: 'queryBranch',
        userId: user._id
      }).sort({ order: 1 }).lean() as unknown as Array<{
        _id: { toString(): string };
        role: string;
        content: string;
        timestamp: Date;
        saved: boolean;
      }>;

      return {
        ...b,
        chatHistory: bMessages
      };
    })
  );

  // Serialize the data
  const serializedBranch = {
    _id: branch._id.toString(),
    userId: branch.userId.toString(),
    bookId: branch.bookId.toString(),
    parentBranchId: branch.parentBranchId?.toString() || null,
    title: branch.title,
    prompt: branch.prompt,
    status: branch.status as 'active' | 'resolved' | 'archived',
    chatHistory: branchMessages.map((msg) => ({
      _id: msg._id.toString(),
      role: msg.role as 'user' | 'assistant',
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
    createdAt: book.createdAt.toISOString(),
    updatedAt: book.updatedAt.toISOString(),
  };

  const serializedBranches = branchesWithMessages.map(b => ({
    _id: b._id.toString(),
    userId: b.userId.toString(),
    bookId: b.bookId.toString(),
    parentBranchId: b.parentBranchId?.toString() || null,
    title: b.title,
    prompt: b.prompt,
    status: b.status as 'active' | 'resolved' | 'archived',
    chatHistory: b.chatHistory.map((msg) => ({
      _id: msg._id.toString(),
      role: msg.role as 'user' | 'assistant',
      content: msg.content,
      timestamp: msg.timestamp,
      saved: msg.saved,
    })),
    createdAt: b.createdAt,
    updatedAt: b.updatedAt,
  }));

  return (
    <BranchChatInterface
      branch={serializedBranch}
      book={serializedBook}
      branches={serializedBranches}
    />
  );
}