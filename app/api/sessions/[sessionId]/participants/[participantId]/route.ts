import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import { ChatParticipant } from '@/models/ChatParticipant';
import { User } from '@/models/User';
import { getSessionPermissions } from '@/lib/auth/session-permissions';
import dbConnect from '@/lib/db/mongoose';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string; participantId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();
    const resolvedParams = await params;

    const permissions = await getSessionPermissions(resolvedParams.sessionId, session.user.email);
    if (!permissions.canRemoveParticipants) {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 });
    }

    const body = await request.json();
    const { role, permissions: newPermissions } = body;

    const participant = await ChatParticipant.findOne({
      _id: resolvedParams.participantId,
      sessionId: resolvedParams.sessionId,
    }).populate('userId', 'name email');

    if (!participant) {
      return NextResponse.json({ error: 'Participant not found' }, { status: 404 });
    }

    // Cannot modify owner
    if (participant.role === 'owner') {
      return NextResponse.json({ error: 'Cannot modify session owner' }, { status: 403 });
    }

    // Update role if provided
    if (role && ['admin', 'member'].includes(role)) {
      participant.role = role;
    }

    // Update permissions if provided
    if (newPermissions) {
      participant.permissions = {
        ...participant.permissions,
        ...newPermissions,
      };
    }

    await participant.save();

    return NextResponse.json({
      success: true,
      data: {
        id: participant._id.toString(),
        role: participant.role,
        permissions: participant.permissions,
        user: {
          id: participant.userId._id.toString(),
          name: participant.userId.name,
          email: participant.userId.email,
        },
      }
    });
  } catch (error) {
    console.error('Error updating participant:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string; participantId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();
    const resolvedParams = await params;

    const user = await User.findOne({ email: session.user.email });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const participant = await ChatParticipant.findOne({
      _id: resolvedParams.participantId,
      sessionId: resolvedParams.sessionId,
    });

    if (!participant) {
      return NextResponse.json({ error: 'Participant not found' }, { status: 404 });
    }

    // Check permissions - user can remove themselves or if they have remove permissions
    const permissions = await getSessionPermissions(resolvedParams.sessionId, session.user.email);
    const isSelf = participant.userId.toString() === user._id.toString();

    if (!isSelf && !permissions.canRemoveParticipants) {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 });
    }

    // Cannot remove owner
    if (participant.role === 'owner') {
      return NextResponse.json({ error: 'Cannot remove session owner' }, { status: 403 });
    }

    // Update participant status instead of deleting
    participant.status = isSelf ? 'left' : 'removed';
    participant.leftAt = new Date();
    await participant.save();

    return NextResponse.json({
      success: true,
      message: isSelf ? 'Left session successfully' : 'Participant removed successfully'
    });
  } catch (error) {
    console.error('Error removing participant:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}