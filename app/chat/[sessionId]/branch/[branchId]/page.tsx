import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import { redirect } from 'next/navigation';
import { ChatBranch } from '@/models/ChatBranch';
import { ChatSession } from '@/models/ChatSession';
import { User } from '@/models/User';
import dbConnect from '@/lib/db/mongoose';
import ChatBranchInterface from './ChatBranchInterface';

interface ChatBranchPageProps {
  params: Promise<{
    sessionId: string;
    branchId: string;
  }>;
}

export default async function ChatBranchPage({
  params,
}: ChatBranchPageProps) {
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

  // Fetch the chat session
  const chatSession = await ChatSession.findOne({
    _id: resolvedParams.sessionId,
    userId: user._id,
  }).lean() as unknown as {
    _id: { toString(): string };
    userId: { toString(): string };
    title: string;
    description?: string;
    status: string;
    lastActivity: Date;
    createdAt: Date;
    updatedAt: Date;
  };

  if (!chatSession) {
    redirect('/chat');
  }

  // Fetch the specific branch
  const branch = await ChatBranch.findOne({
    _id: resolvedParams.branchId,
    sessionId: resolvedParams.sessionId,
    userId: user._id,
  }).lean() as unknown as {
    _id: { toString(): string };
    userId: { toString(): string };
    sessionId: { toString(): string };
    parentBranchId?: { toString(): string };
    title: string;
    prompt: string;
    question?: string;
    status: string;
    chatHistory: Array<{ role: string; content: string; timestamp: Date; saved: boolean }>;
    createdAt: Date;
    updatedAt: Date;
  };

  if (!branch) {
    redirect(`/chat/${resolvedParams.sessionId}`);
  }

  // Fetch all branches for this session (for navigation)
  const allBranches = await ChatBranch.find({
    sessionId: resolvedParams.sessionId,
    userId: user._id,
  })
    .sort({ createdAt: -1 })
    .lean() as unknown as Array<{
      _id: { toString(): string };
      userId: { toString(): string };
      sessionId: { toString(): string };
      parentBranchId?: { toString(): string };
      title: string;
      prompt: string;
      status: string;
      chatHistory: Array<{ role: string; content: string; timestamp: Date; saved: boolean }>;
      createdAt: Date;
      updatedAt: Date;
    }>;

  // Serialize the data
  const serializedBranch = {
    _id: branch._id.toString(),
    userId: branch.userId.toString(),
    sessionId: branch.sessionId.toString(),
    parentBranchId: branch.parentBranchId?.toString() || null,
    title: branch.title,
    prompt: branch.prompt,
    question: branch.question || branch.prompt, // Backward compatibility
    status: branch.status as 'active' | 'resolved' | 'archived',
    chatHistory: branch.chatHistory.map((msg) => ({
      role: msg.role as 'user' | 'assistant',
      content: msg.content,
      timestamp: msg.timestamp,
      saved: msg.saved || false,
    })),
    createdAt: branch.createdAt,
    updatedAt: branch.updatedAt,
  };

  const serializedAllBranches = allBranches.map((b) => ({
    _id: b._id.toString(),
    userId: b.userId.toString(),
    sessionId: b.sessionId.toString(),
    parentBranchId: b.parentBranchId?.toString() || null,
    title: b.title,
    prompt: b.prompt,
    status: b.status as 'active' | 'resolved' | 'archived',
    chatHistory: b.chatHistory.map((msg) => ({
      role: msg.role as 'user' | 'assistant',
      content: msg.content,
      timestamp: msg.timestamp,
      saved: msg.saved || false,
    })),
    createdAt: b.createdAt,
    updatedAt: b.updatedAt,
  }));

  const serializedSession = {
    id: chatSession._id.toString(),
    userId: chatSession.userId.toString(),
    title: chatSession.title,
    description: chatSession.description || '',
    status: chatSession.status,
    lastActivity: chatSession.lastActivity.toISOString(),
    createdAt: chatSession.createdAt.toISOString(),
    updatedAt: chatSession.updatedAt.toISOString(),
  };

  return (
    <ChatBranchInterface
      session={serializedSession}
      branch={serializedBranch}
      allBranches={serializedAllBranches}
    />
  );
}