import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import { ChatBranch } from '@/models/ChatBranch';
import ChatMessage from '@/models/ChatMessage';
import { ChatSession } from '@/models/ChatSession';
import { User } from '@/models/User';
import dbConnect from '@/lib/db/mongoose';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ branchId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();
    const resolvedParams = await params;

    // Find user by email
    const user = await User.findOne({ email: session.user.email });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const body = await request.json();
    const { messageIds } = body;

    if (!Array.isArray(messageIds)) {
      return NextResponse.json(
        { error: 'messageIds must be an array' },
        { status: 400 }
      );
    }

    // Verify branch exists and belongs to user
    const branch = await ChatBranch.findOne({
      _id: resolvedParams.branchId,
      userId: user._id
    });

    if (!branch) {
      return NextResponse.json({ error: 'Branch not found' }, { status: 404 });
    }

    // Mark specified messages as saved in the separate collection
    if (messageIds.length > 0) {
      await ChatMessage.updateMany(
        {
          _id: { $in: messageIds },
          parentId: resolvedParams.branchId,
          parentType: 'chatBranch',
          userId: user._id
        },
        { $set: { saved: true } }
      );
    }

    // Update session's last activity
    await ChatSession.findByIdAndUpdate(branch.sessionId, {
      lastActivity: new Date()
    });

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error('Error saving messages:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}