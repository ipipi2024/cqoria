import { ChatSession } from '@/models/ChatSession';
import { ChatParticipant } from '@/models/ChatParticipant';
import { User } from '@/models/User';
import { Types } from 'mongoose';

export interface SessionPermissions {
  canRead: boolean;
  canWrite: boolean;
  canInvite: boolean;
  canModify: boolean;
  canRemoveParticipants: boolean;
  role: 'owner' | 'admin' | 'member' | null;
}

export async function getSessionPermissions(
  sessionId: string | Types.ObjectId,
  userEmail: string
): Promise<SessionPermissions> {
  try {
    const user = await User.findOne({ email: userEmail });
    if (!user) {
      return {
        canRead: false,
        canWrite: false,
        canInvite: false,
        canModify: false,
        canRemoveParticipants: false,
        role: null,
      };
    }

    const session = await ChatSession.findById(sessionId);
    if (!session) {
      return {
        canRead: false,
        canWrite: false,
        canInvite: false,
        canModify: false,
        canRemoveParticipants: false,
        role: null,
      };
    }

    // Check if user is the original owner
    if (session.userId.toString() === user._id.toString()) {
      return {
        canRead: true,
        canWrite: true,
        canInvite: true,
        canModify: true,
        canRemoveParticipants: true,
        role: 'owner',
      };
    }

    // If session is not shared, only owner has access
    if (!session.isShared) {
      return {
        canRead: false,
        canWrite: false,
        canInvite: false,
        canModify: false,
        canRemoveParticipants: false,
        role: null,
      };
    }

    // Check participant permissions
    const participant = await ChatParticipant.findOne({
      sessionId: sessionId,
      userId: user._id,
      status: 'active',
    });

    if (!participant) {
      return {
        canRead: false,
        canWrite: false,
        canInvite: false,
        canModify: false,
        canRemoveParticipants: false,
        role: null,
      };
    }

    return {
      canRead: true,
      canWrite: true,
      canInvite: participant.permissions.canInviteOthers,
      canModify: participant.permissions.canModifySession,
      canRemoveParticipants: participant.permissions.canRemoveParticipants,
      role: participant.role,
    };
  } catch (error) {
    console.error('Error getting session permissions:', error);
    return {
      canRead: false,
      canWrite: false,
      canInvite: false,
      canModify: false,
      canRemoveParticipants: false,
      role: null,
    };
  }
}

export async function requireSessionPermission(
  sessionId: string | Types.ObjectId,
  userEmail: string,
  requiredPermission: keyof Pick<SessionPermissions, 'canRead' | 'canWrite' | 'canInvite' | 'canModify' | 'canRemoveParticipants'>
): Promise<{ hasPermission: boolean; permissions: SessionPermissions }> {
  const permissions = await getSessionPermissions(sessionId, userEmail);
  return {
    hasPermission: permissions[requiredPermission],
    permissions,
  };
}