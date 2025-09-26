import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import { redirect } from 'next/navigation';
import { ChatSession } from '@/models/ChatSession';
import { ChatBranch } from '@/models/ChatBranch';
import ChatMessage from '@/models/ChatMessage';
import { User } from '@/models/User';
import dbConnect from '@/lib/db/mongoose';
import SessionChatInterface from './SessionChatInterface';

interface SessionPageProps {
  params: Promise<{
    sessionId: string;
  }>;
}

export default async function SessionPage({
  params,
}: SessionPageProps) {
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
    messageCount?: number;
    lastMessageAt?: Date;
    createdAt: Date;
    updatedAt: Date;
  };

  if (!chatSession) {
    redirect('/chat');
  }

  // Fetch chat messages from separate collection
  const sessionMessages = await ChatMessage.find({
    parentId: resolvedParams.sessionId,
    parentType: 'session',
    userId: user._id
  }).sort({ order: 1 }).lean() as unknown as Array<{
    _id: { toString(): string };
    role: string;
    content: string;
    timestamp: Date;
    saved: boolean;
  }>;

  // Fetch all branches for this session
  const branches = await ChatBranch.find({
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
      messageCount?: number;
      lastMessageAt?: Date;
      createdAt: Date;
      updatedAt: Date;
    }>;

  // For each branch, fetch its messages from separate collection
  const branchesWithMessages = await Promise.all(
    branches.map(async (branch) => {
      const branchMessages = await ChatMessage.find({
        parentId: branch._id.toString(),
        parentType: 'chatBranch',
        userId: user._id
      }).sort({ order: 1 }).lean() as unknown as Array<{
        _id: { toString(): string };
        role: string;
        content: string;
        timestamp: Date;
        saved: boolean;
      }>;

      return {
        _id: branch._id.toString(),
        userId: branch.userId.toString(),
        sessionId: branch.sessionId.toString(),
        parentBranchId: branch.parentBranchId?.toString() || null,
        title: branch.title,
        prompt: branch.prompt,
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
    })
  );

  const serializedSession = {
    id: chatSession._id.toString(),
    userId: chatSession.userId.toString(),
    title: chatSession.title,
    description: chatSession.description || '',
    status: chatSession.status,
    lastActivity: chatSession.lastActivity.toISOString(),
    messageCount: chatSession.messageCount || 0,
    lastMessageAt: chatSession.lastMessageAt?.toISOString(),
    createdAt: chatSession.createdAt.toISOString(),
    updatedAt: chatSession.updatedAt.toISOString(),
    chatHistory: sessionMessages.map((msg) => ({
      _id: msg._id.toString(),
      role: msg.role as 'user' | 'assistant',
      content: msg.content,
      timestamp: msg.timestamp,
      saved: msg.saved || false,
    })),
  };

  return (
    <SessionChatInterface
      session={serializedSession}
      branches={branchesWithMessages}
    />
  );
}