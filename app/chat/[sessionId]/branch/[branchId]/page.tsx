import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import { redirect } from 'next/navigation';
import { ChatBranch } from '@/models/ChatBranch';
import ChatMessage from '@/models/ChatMessage';
import { ChatSession } from '@/models/ChatSession';
import { User } from '@/models/User';
import { getSessionPermissions } from '@/lib/auth/session-permissions';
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

  // Check if user has access to this session (owner or participant)
  const permissions = await getSessionPermissions(resolvedParams.sessionId, session.user.email);
  if (!permissions.canRead) {
    redirect('/chat');
  }

  // Fetch the chat session
  const chatSession = await ChatSession.findById(resolvedParams.sessionId).lean() as unknown as {
    _id: { toString(): string };
    userId: { toString(): string };
    title: string;
    description?: string;
    status: string;
    isShared?: boolean;
    lastActivity: Date;
    createdAt: Date;
    updatedAt: Date;
  };

  if (!chatSession) {
    redirect('/chat');
  }

  // Fetch the specific branch
  // For shared sessions, allow access to shared branches (isShared: true)
  // Branches are automatically set to isShared: true when session is shared
  // For personal sessions, only allow access to user's own branches
  const branchQuery = chatSession.isShared
    ? { _id: resolvedParams.branchId, sessionId: resolvedParams.sessionId, isShared: true }
    : { _id: resolvedParams.branchId, sessionId: resolvedParams.sessionId, userId: user._id };

  const branch = await ChatBranch.findOne(branchQuery)
    .populate('createdBy', 'name email image')
    .lean() as unknown as {
    _id: { toString(): string };
    userId: { toString(): string };
    sessionId: { toString(): string };
    parentBranchId?: { toString(): string };
    title: string;
    prompt: string;
    question?: string;
    status: string;
    messageCount?: number;
    lastMessageAt?: Date;
    createdAt: Date;
    updatedAt: Date;
  };

  if (!branch) {
    redirect(`/chat/${resolvedParams.sessionId}`);
  }

  // Fetch branch messages from separate collection
  // For shared branches, get all messages regardless of userId
  const branchMessages = await ChatMessage.find({
    parentId: resolvedParams.branchId,
    parentType: 'chatBranch'
  })
    .populate('userId', 'name email image')
    .sort({ order: 1 })
    .lean() as unknown as Array<{
    _id: { toString(): string };
    role: string;
    content: string;
    timestamp: Date;
    saved: boolean;
  }>;

  // Fetch all branches for this session (for navigation)
  // For shared sessions, get all shared branches (isShared: true)
  // For personal sessions, get only user's branches
  const allBranchesQuery = chatSession.isShared
    ? { sessionId: resolvedParams.sessionId, isShared: true }
    : { sessionId: resolvedParams.sessionId, userId: user._id };

  const allBranches = await ChatBranch.find(allBranchesQuery)
    .populate('createdBy', 'name email image')
    .sort({ createdAt: -1 })
    .lean() as unknown as Array<{
      _id: { toString(): string };
      userId: { toString(): string };
      sessionId: { toString(): string };
      parentBranchId?: { toString(): string };
      title: string;
      prompt: string;
      status: string;
      messageCount?: number;
      lastMessageAt?: Date;
      createdAt: Date;
      updatedAt: Date;
    }>;

  // For each branch, fetch its messages from separate collection
  const branchesWithMessages = await Promise.all(
    allBranches.map(async (b) => {
      const bMessages = await ChatMessage.find({
        parentId: b._id.toString(),
        parentType: 'chatBranch'
      })
        .populate('userId', 'name email image')
        .sort({ order: 1 })
        .lean() as unknown as Array<{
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
    sessionId: branch.sessionId.toString(),
    parentBranchId: branch.parentBranchId?.toString() || null,
    title: branch.title,
    prompt: branch.prompt,
    question: branch.question || branch.prompt, // Backward compatibility
    status: branch.status as 'active' | 'resolved' | 'archived',
    chatHistory: branchMessages.map((msg) => ({
      _id: msg._id.toString(),
      role: msg.role as 'user' | 'assistant',
      content: msg.content,
      timestamp: msg.timestamp,
      saved: msg.saved || false,
    })),
    createdAt: branch.createdAt,
    updatedAt: branch.updatedAt,
  };

  const serializedAllBranches = branchesWithMessages.map((b) => ({
    _id: b._id.toString(),
    userId: b.userId.toString(),
    sessionId: b.sessionId.toString(),
    parentBranchId: b.parentBranchId?.toString() || null,
    title: b.title,
    prompt: b.prompt,
    status: b.status as 'active' | 'resolved' | 'archived',
    chatHistory: b.chatHistory.map((msg) => ({
      _id: msg._id.toString(),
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