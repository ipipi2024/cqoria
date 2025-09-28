import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import { ChatInvite } from '@/models/ChatInvite';
import { ChatParticipant } from '@/models/ChatParticipant';
import { ChatSession } from '@/models/ChatSession';
import { User } from '@/models/User';
import dbConnect from '@/lib/db/mongoose';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();

    const body = await request.json();
    const { inviteToken, action } = body; // action: 'accept' | 'decline'

    if (!inviteToken || !action) {
      return NextResponse.json({ error: 'Invite token and action are required' }, { status: 400 });
    }

    if (!['accept', 'decline'].includes(action)) {
      return NextResponse.json({ error: 'Action must be accept or decline' }, { status: 400 });
    }

    const user = await User.findOne({ email: session.user.email });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const invite = await ChatInvite.findOne({
      inviteToken,
      status: 'pending',
      expiresAt: { $gt: new Date() },
    }).populate('sessionId');

    if (!invite) {
      return NextResponse.json({ error: 'Invalid or expired invite' }, { status: 404 });
    }

    // Check if the invite is for this user
    if (invite.inviteeEmail.toLowerCase() !== session.user.email.toLowerCase()) {
      return NextResponse.json({ error: 'This invite is not for you' }, { status: 403 });
    }

    const chatSession = invite.sessionId;
    if (!chatSession || !chatSession.isShared) {
      return NextResponse.json({ error: 'Session is no longer shared' }, { status: 400 });
    }

    if (action === 'decline') {
      invite.status = 'declined';
      invite.declinedAt = new Date();
      await invite.save();

      return NextResponse.json({
        success: true,
        message: 'Invite declined successfully'
      });
    }

    if (action === 'accept') {
      // Check if user is already a participant
      const existingParticipant = await ChatParticipant.findOne({
        sessionId: invite.sessionId._id,
        userId: user._id,
        status: 'active',
      });

      if (existingParticipant) {
        return NextResponse.json({ error: 'You are already a participant in this session' }, { status: 400 });
      }

      // Check participant limit
      const activeParticipants = await ChatParticipant.countDocuments({
        sessionId: invite.sessionId._id,
        status: 'active',
      });

      if (activeParticipants >= chatSession.shareSettings.maxParticipants) {
        return NextResponse.json({ error: 'Session has reached maximum participants limit' }, { status: 400 });
      }

      // Create participant record
      const participant = new ChatParticipant({
        sessionId: invite.sessionId._id,
        userId: user._id,
        role: 'member',
        status: 'active',
        joinedAt: new Date(),
        permissions: {
          canInviteOthers: chatSession.shareSettings.participantPermissions.canInviteOthers,
          canModifySession: chatSession.shareSettings.participantPermissions.canModifySession,
          canRemoveParticipants: false,
        },
        lastActivity: new Date(),
      });

      await participant.save();

      // Update invite status
      invite.status = 'accepted';
      invite.acceptedAt = new Date();
      invite.inviteeId = user._id;
      await invite.save();

      // Update session activity
      chatSession.lastActivity = new Date();
      await chatSession.save();

      return NextResponse.json({
        success: true,
        data: {
          sessionId: chatSession._id.toString(),
          session: {
            id: chatSession._id.toString(),
            title: chatSession.title,
            description: chatSession.description,
            isShared: chatSession.isShared,
            shareSettings: chatSession.shareSettings,
          },
          participant: {
            id: participant._id.toString(),
            role: participant.role,
            status: participant.status,
            joinedAt: participant.joinedAt.toISOString(),
            permissions: participant.permissions,
          }
        }
      });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('Error processing invite:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}