import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import { ChatParticipant } from '@/models/ChatParticipant';
import { User } from '@/models/User';
import { getSessionPermissions } from '@/lib/auth/session-permissions';
import dbConnect from '@/lib/db/mongoose';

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

    const participants = await ChatParticipant.find({
      sessionId: resolvedParams.sessionId,
      status: 'active',
    })
    .populate('userId', 'name email image')
    .sort({ joinedAt: 1 });

    const formattedParticipants = participants.map(participant => ({
      id: participant._id.toString(),
      sessionId: participant.sessionId.toString(),
      user: {
        id: participant.userId._id.toString(),
        name: participant.userId.name,
        email: participant.userId.email,
        image: participant.userId.image,
      },
      role: participant.role,
      status: participant.status,
      joinedAt: participant.joinedAt.toISOString(),
      permissions: participant.permissions,
      lastActivity: participant.lastActivity.toISOString(),
    }));

    return NextResponse.json({
      success: true,
      data: formattedParticipants
    });
  } catch (error) {
    console.error('Error fetching participants:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}