import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import { ChatSession } from '@/models/ChatSession';
import { ChatInvite } from '@/models/ChatInvite';
import { ChatParticipant } from '@/models/ChatParticipant';
import { User } from '@/models/User';
import { getSessionPermissions } from '@/lib/auth/session-permissions';
import dbConnect from '@/lib/db/mongoose';
import { sendInviteEmail } from '@/lib/email/invite-email';
import { randomBytes } from 'crypto';

function generateInviteToken(): string {
  return randomBytes(32).toString('hex');
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();
    const resolvedParams = await params;

    const permissions = await getSessionPermissions(resolvedParams.sessionId, session.user.email);
    if (!permissions.canRead) {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 });
    }

    const invites = await ChatInvite.find({
      sessionId: resolvedParams.sessionId,
    })
    .populate('inviterId', 'name email')
    .populate('inviteeId', 'name email')
    .sort({ createdAt: -1 });

    const formattedInvites = invites.map(invite => ({
      id: invite._id.toString(),
      sessionId: invite.sessionId.toString(),
      inviter: {
        id: invite.inviterId._id.toString(),
        name: invite.inviterId.name,
        email: invite.inviterId.email,
      },
      inviteeEmail: invite.inviteeEmail,
      invitee: invite.inviteeId ? {
        id: invite.inviteeId._id.toString(),
        name: invite.inviteeId.name,
        email: invite.inviteeId.email,
      } : null,
      status: invite.status,
      message: invite.message,
      expiresAt: invite.expiresAt.toISOString(),
      createdAt: invite.createdAt.toISOString(),
      acceptedAt: invite.acceptedAt?.toISOString() || null,
      declinedAt: invite.declinedAt?.toISOString() || null,
      cancelledAt: invite.cancelledAt?.toISOString() || null,
    }));

    return NextResponse.json({
      success: true,
      data: formattedInvites
    });
  } catch (error) {
    console.error('Error fetching invites:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();
    const resolvedParams = await params;

    const permissions = await getSessionPermissions(resolvedParams.sessionId, session.user.email);
    if (!permissions.canInvite) {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 });
    }

    const body = await request.json();
    const { inviteeEmail, message } = body;

    if (!inviteeEmail) {
      return NextResponse.json({ error: 'Invitee email is required' }, { status: 400 });
    }

    const chatSession = await ChatSession.findById(resolvedParams.sessionId);
    if (!chatSession || !chatSession.isShared) {
      return NextResponse.json({ error: 'Session not found or not shared' }, { status: 404 });
    }

    if (!chatSession.shareSettings.allowInvites) {
      return NextResponse.json({ error: 'Invites are not allowed for this session' }, { status: 403 });
    }

    const user = await User.findOne({ email: session.user.email });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Check if user is trying to invite themselves
    if (inviteeEmail.toLowerCase() === session.user.email.toLowerCase()) {
      return NextResponse.json({ error: 'Cannot invite yourself' }, { status: 400 });
    }

    // Check if user is already a participant
    const existingParticipant = await ChatParticipant.findOne({
      sessionId: resolvedParams.sessionId,
      $or: [
        { userId: (await User.findOne({ email: inviteeEmail }))?._id },
      ]
    });

    if (existingParticipant && existingParticipant.status === 'active') {
      return NextResponse.json({ error: 'User is already a participant' }, { status: 400 });
    }

    // Check for existing pending invite
    const existingInvite = await ChatInvite.findOne({
      sessionId: resolvedParams.sessionId,
      inviteeEmail: inviteeEmail.toLowerCase(),
      status: 'pending',
    });

    if (existingInvite) {
      return NextResponse.json({ error: 'Invite already sent to this email' }, { status: 400 });
    }

    // Check participant count limit
    const activeParticipants = await ChatParticipant.countDocuments({
      sessionId: resolvedParams.sessionId,
      status: 'active',
    });

    if (activeParticipants >= chatSession.shareSettings.maxParticipants) {
      return NextResponse.json({ error: 'Maximum participants limit reached' }, { status: 400 });
    }

    // Find invitee user if they exist
    const inviteeUser = await User.findOne({ email: inviteeEmail.toLowerCase() });

    // Create invite
    const invite = new ChatInvite({
      sessionId: resolvedParams.sessionId,
      inviterId: user._id,
      inviteeEmail: inviteeEmail.toLowerCase(),
      inviteeId: inviteeUser?._id || null,
      inviteToken: generateInviteToken(),
      message: message || '',
      status: 'pending',
    });

    await invite.save();

    // Populate inviter information for response
    await invite.populate('inviterId', 'name email');
    if (invite.inviteeId) {
      await invite.populate('inviteeId', 'name email');
    }

    // Send invitation email
    try {
      await sendInviteEmail({
        inviteeEmail: invite.inviteeEmail,
        inviterName: invite.inviterId.name || invite.inviterId.email,
        inviterEmail: invite.inviterId.email,
        sessionTitle: chatSession.title,
        inviteToken: invite.inviteToken,
        message: invite.message || undefined,
      });
    } catch (emailError) {
      console.error('Failed to send invitation email:', emailError);
      // Note: We don't fail the API call if email sending fails
      // The invite is still created in the database
    }

    return NextResponse.json({
      success: true,
      data: {
        id: invite._id.toString(),
        sessionId: invite.sessionId.toString(),
        inviter: {
          id: invite.inviterId._id.toString(),
          name: invite.inviterId.name,
          email: invite.inviterId.email,
        },
        inviteeEmail: invite.inviteeEmail,
        invitee: invite.inviteeId ? {
          id: invite.inviteeId._id.toString(),
          name: invite.inviteeId.name,
          email: invite.inviteeId.email,
        } : null,
        status: invite.status,
        message: invite.message,
        inviteToken: invite.inviteToken,
        expiresAt: invite.expiresAt.toISOString(),
        createdAt: invite.createdAt.toISOString(),
      }
    });
  } catch (error) {
    console.error('Error creating invite:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}