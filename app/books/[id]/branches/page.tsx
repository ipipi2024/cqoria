import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import { redirect } from 'next/navigation';
import { QueryBranch } from '@/models/QueryBranch';
import ChatMessage from '@/models/ChatMessage';
import { Book } from '@/models/Book';
import { User } from '@/models/User';
import dbConnect from '@/lib/db/mongoose';
import BranchOverviewInterface from './BranchOverviewInterface';

interface BranchOverviewPageProps {
  params: Promise<{
    id: string;
  }>;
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
    fileUrl?: string;
    totalPages?: number;
    currentPage?: number;
    createdAt: Date;
    updatedAt: Date;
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
      prompt: string;
      status: string;
      createdAt: Date;
      updatedAt: Date;
    }>;

  // For each branch, fetch its messages from separate collection
  const branchesWithMessages = await Promise.all(
    branches.map(async (branch) => {
      const branchMessages = await ChatMessage.find({
        parentId: branch._id,
        parentType: 'queryBranch',
        userId: user._id
      }).sort({ order: 1 });

      return {
        branch,
        chatHistory: branchMessages.map(msg => ({
          role: msg.role as 'user' | 'assistant',
          content: msg.content,
          timestamp: msg.timestamp,
          saved: msg.saved || false,
        }))
      };
    })
  );

  // Serialize the data
  const serializedBranches = branchesWithMessages.map(({ branch, chatHistory }) => ({
    _id: branch._id.toString(),
    userId: branch.userId.toString(),
    bookId: branch.bookId.toString(),
    parentBranchId: branch.parentBranchId?.toString() || null,
    highlightId: branch.highlightId?.toString(),
    title: branch.title,
    prompt: branch.prompt,
    status: branch.status as 'active' | 'resolved' | 'archived',
    chatHistory,
    createdAt: branch.createdAt,
    updatedAt: branch.updatedAt,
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
    highlights: [], // Highlights field doesn't exist in Book schema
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