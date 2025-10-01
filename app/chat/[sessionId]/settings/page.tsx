import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import { redirect } from 'next/navigation';
import { ChatSession } from '@/models/ChatSession';
import { ChatParticipant } from '@/models/ChatParticipant';
import { User } from '@/models/User';
import dbConnect from '@/lib/db/mongoose';
import SessionSettingsInterface from './SessionSettingsInterface';

interface SessionSettingsPageProps {
  params: Promise<{
    sessionId: string;
  }>;
}

export default async function SessionSettingsPage({
  params,
}: SessionSettingsPageProps) {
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
    createdAt: chatSession.createdAt.toISOString(),
    updatedAt: chatSession.updatedAt.toISOString(),
  };

  return (
    <SessionSettingsInterface
      session={serializedSession}
    />
  );
}
