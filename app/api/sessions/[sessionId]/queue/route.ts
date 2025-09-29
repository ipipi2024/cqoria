import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import { getSessionPermissions } from '@/lib/auth/session-permissions';
import { messageQueue } from '@/lib/utils/message-queue';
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

    // Check session permissions
    const permissions = await getSessionPermissions(resolvedParams.sessionId, session.user.email);
    if (!permissions.canRead) {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 });
    }

    const queueStatus = messageQueue.getQueueStatus(resolvedParams.sessionId);

    return NextResponse.json({
      success: true,
      data: queueStatus
    });
  } catch (error) {
    console.error('Error fetching queue status:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}