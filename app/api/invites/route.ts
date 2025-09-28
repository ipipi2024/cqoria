import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import { ChatInvite } from '@/models/ChatInvite';
import { User } from '@/models/User';
import dbConnect from '@/lib/db/mongoose';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();

    const user = await User.findOne({ email: session.user.email });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || 'all'; // 'sent', 'received', 'all'
    const status = searchParams.get('status'); // 'pending', 'accepted', 'declined', 'expired', 'cancelled'

    const query: Record<string, unknown> = {};

    if (type === 'sent') {
      query.inviterId = user._id;
    } else if (type === 'received') {
      query.$or = [
        { inviteeEmail: session.user.email.toLowerCase() },
        { inviteeId: user._id }
      ];
    } else {
      // all
      query.$or = [
        { inviterId: user._id },
        { inviteeEmail: session.user.email.toLowerCase() },
        { inviteeId: user._id }
      ];
    }

    if (status) {
      query.status = status;
    }

    const invites = await ChatInvite.find(query)
      .populate('inviterId', 'name email')
      .populate('inviteeId', 'name email')
      .populate('sessionId', 'title description isShared')
      .sort({ createdAt: -1 });

    const formattedInvites = invites.map(invite => ({
      id: invite._id.toString(),
      sessionId: invite.sessionId._id.toString(),
      session: {
        title: invite.sessionId.title,
        description: invite.sessionId.description,
        isShared: invite.sessionId.isShared,
      },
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
      acceptedAt: invite.acceptedAt?.toISOString() || null,
      declinedAt: invite.declinedAt?.toISOString() || null,
      cancelledAt: invite.cancelledAt?.toISOString() || null,
      type: invite.inviterId._id.toString() === user._id.toString() ? 'sent' : 'received',
    }));

    return NextResponse.json({
      success: true,
      data: formattedInvites
    });
  } catch (error) {
    console.error('Error fetching user invites:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}