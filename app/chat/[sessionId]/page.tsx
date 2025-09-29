import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import { redirect } from 'next/navigation';
import { ChatSession } from '@/models/ChatSession';
import { ChatParticipant } from '@/models/ChatParticipant';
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

  // Check session permissions and fetch session data
  const chatSession = await ChatSession.findById(resolvedParams.sessionId);
  if (!chatSession) {
    redirect('/chat');
  }

  // Check if user has access to this session
  let userPermissions = {
    canRead: false,
    canWrite: false,
    canInvite: false,
    canModify: false,
    canRemoveParticipants: false,
    role: null as 'owner' | 'admin' | 'member' | null,
  };

  // Check if user is the original owner
  if (chatSession.userId.toString() === user._id.toString()) {
    userPermissions = {
      canRead: true,
      canWrite: true,
      canInvite: true,
      canModify: true,
      canRemoveParticipants: true,
      role: 'owner',
    };
  } else if (chatSession.isShared) {
    // Check participant permissions
    const participant = await ChatParticipant.findOne({
      sessionId: resolvedParams.sessionId,
      userId: user._id,
      status: 'active',
    });

    if (participant) {
      userPermissions = {
        canRead: true,
        canWrite: true,
        canInvite: participant.permissions.canInviteOthers,
        canModify: participant.permissions.canModifySession,
        canRemoveParticipants: participant.permissions.canRemoveParticipants,
        role: participant.role,
      };
    } else {
      // User doesn't have access to this shared session
      redirect('/chat');
    }
  } else {
    // Session is not shared and user is not owner
    redirect('/chat');
  }

  // Fetch chat messages from separate collection
  // For shared sessions, fetch all messages, not just current user's messages
  const sessionMessages = await ChatMessage.find({
    parentId: resolvedParams.sessionId,
    parentType: 'session'
  }).populate('userId', 'name email image').sort({ order: 1 }).lean() as unknown as Array<{
    _id: { toString(): string };
    role: string;
    content: string;
    timestamp: Date;
    saved: boolean;
    userId?: {
      _id: { toString(): string };
      name: string;
      email: string;
      image: string | null;
    };
  }>;

  // Fetch all branches for this session
  // For shared sessions, fetch all branches, not just current user's branches
  const branches = await ChatBranch.find({
    sessionId: resolvedParams.sessionId,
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
        parentType: 'chatBranch'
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
    isShared: chatSession.isShared || false,
    shareSettings: chatSession.shareSettings ? {
      allowInvites: chatSession.shareSettings.allowInvites,
      maxParticipants: chatSession.shareSettings.maxParticipants,
      participantPermissions: {
        canInviteOthers: chatSession.shareSettings.participantPermissions?.canInviteOthers || false,
        canModifySession: chatSession.shareSettings.participantPermissions?.canModifySession || false,
      },
    } : undefined,
    userPermissions,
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
      user: msg.userId ? {
        id: msg.userId._id.toString(),
        name: msg.userId.name,
        email: msg.userId.email,
        image: msg.userId.image || undefined
      } : undefined,
    })),
  };

  return (
    <SessionChatInterface
      session={serializedSession}
      branches={branchesWithMessages}
    />
  );
}