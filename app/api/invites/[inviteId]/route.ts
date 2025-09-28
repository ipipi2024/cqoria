import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import { ChatInvite } from '@/models/ChatInvite';
import { User } from '@/models/User';
import { getSessionPermissions } from '@/lib/auth/session-permissions';
import dbConnect from '@/lib/db/mongoose';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ inviteId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();
    const resolvedParams = await params;

    const body = await request.json();
    const { action } = body; // 'cancel'

    const invite = await ChatInvite.findById(resolvedParams.inviteId)
      .populate('inviterId', 'name email')
      .populate('sessionId');

    if (!invite) {
      return NextResponse.json({ error: 'Invite not found' }, { status: 404 });
    }

    const user = await User.findOne({ email: session.user.email });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    if (action === 'cancel') {
      // Only inviter or session owner can cancel
      const permissions = await getSessionPermissions(invite.sessionId._id, session.user.email);
      const isInviter = invite.inviterId._id.toString() === user._id.toString();

      if (!isInviter && !permissions.canRemoveParticipants) {
        return NextResponse.json({ error: 'Permission denied' }, { status: 403 });
      }

      if (invite.status !== 'pending') {
        return NextResponse.json({ error: 'Can only cancel pending invites' }, { status: 400 });
      }

      invite.status = 'cancelled';
      invite.cancelledAt = new Date();
      await invite.save();

      return NextResponse.json({
        success: true,
        data: {
          id: invite._id.toString(),
          status: invite.status,
          cancelledAt: invite.cancelledAt.toISOString(),
        }
      });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('Error updating invite:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ inviteId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();
    const resolvedParams = await params;

    const invite = await ChatInvite.findById(resolvedParams.inviteId)
      .populate('inviterId', 'name email');

    if (!invite) {
      return NextResponse.json({ error: 'Invite not found' }, { status: 404 });
    }

    const user = await User.findOne({ email: session.user.email });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Only inviter or session owner can delete
    const permissions = await getSessionPermissions(invite.sessionId, session.user.email);
    const isInviter = invite.inviterId._id.toString() === user._id.toString();

    if (!isInviter && !permissions.canRemoveParticipants) {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 });
    }

    await ChatInvite.findByIdAndDelete(resolvedParams.inviteId);

    return NextResponse.json({
      success: true,
      message: 'Invite deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting invite:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}