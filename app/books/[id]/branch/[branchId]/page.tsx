import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { redirect } from 'next/navigation';
import { QueryBranch } from '@/models/QueryBranch';
import { Book } from '@/models/Book';
import dbConnect from '@/lib/db/mongoose';
import BranchChatInterface from './BranchChatInterface';

interface BranchChatPageProps {
  params: {
    id: string;
    branchId: string;
  };
}

export default async function BranchChatPage({
  params,
}: BranchChatPageProps) {
  const resolvedParams = await params;
  const session = await getServerSession(authOptions);

  if (!session?.user?.email) {
    redirect('/auth/signin');
  }

  await dbConnect();

  // Fetch the branch
  const branch = await QueryBranch.findOne({
    _id: resolvedParams.branchId,
    userId: session.user.id,
    bookId: resolvedParams.id,
  }).lean();

  if (!branch) {
    redirect(`/books/${resolvedParams.id}`);
  }

  // Fetch the book for context
  const book = await Book.findOne({
    _id: resolvedParams.id,
    userId: session.user.id,
  }).lean();

  if (!book) {
    redirect('/books');
  }

  // Serialize the data
  const serializedBranch = {
    _id: branch._id.toString(),
    userId: branch.userId.toString(),
    bookId: branch.bookId.toString(),
    parentBranchId: branch.parentBranchId?.toString() || null,
    highlightId: branch.highlightId?.toString() || null,
    title: branch.title,
    question: branch.question,
    status: branch.status,
    chatHistory: branch.chatHistory.map((msg: any) => ({
      id: msg.id,
      role: msg.role,
      content: msg.content,
      timestamp: msg.timestamp.toISOString(),
    })),
    createdAt: branch.createdAt.toISOString(),
    updatedAt: branch.updatedAt.toISOString(),
  };

  const serializedBook = {
    _id: book._id.toString(),
    userId: book.userId.toString(),
    title: book.title,
    filename: book.filename,
    uploadedAt: book.uploadedAt?.toISOString() || null,
    highlights: book.highlights.map((highlight: any) => ({
      _id: highlight._id?.toString(),
      page: highlight.page,
      text: highlight.text,
      position: highlight.position,
      color: highlight.color,
      note: highlight.note,
      createdAt: highlight.createdAt.toISOString(),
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