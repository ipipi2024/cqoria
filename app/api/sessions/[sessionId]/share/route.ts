import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import { ChatSession } from '@/models/ChatSession';
import { ChatParticipant } from '@/models/ChatParticipant';
import { ChatBranch } from '@/models/ChatBranch';
import { User } from '@/models/User';
import { getSessionPermissions } from '@/lib/auth/session-permissions';
import dbConnect from '@/lib/db/mongoose';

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

    const user = await User.findOne({ email: session.user.email });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const chatSession = await ChatSession.findById(resolvedParams.sessionId);
    if (!chatSession) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    // Only session owner can enable sharing
    if (chatSession.userId.toString() !== user._id.toString()) {
      return NextResponse.json({ error: 'Only session owner can enable sharing' }, { status: 403 });
    }

    if (chatSession.isShared) {
      return NextResponse.json({ error: 'Session is already shared' }, { status: 400 });
    }

    const body = await request.json();
    const { shareSettings } = body;

    // Update session to enable sharing
    chatSession.isShared = true;
    if (shareSettings) {
      chatSession.shareSettings = {
        ...chatSession.shareSettings,
        ...shareSettings,
      };
    }
    await chatSession.save();

    // CASCADE UPDATE: Make all existing branches in this session shared
    // This ensures branches created before sharing become accessible to all participants
    const branchUpdateResult = await ChatBranch.updateMany(
      { sessionId: chatSession._id },
      { $set: { isShared: true } }
    );

    console.log(`Cascaded sharing to ${branchUpdateResult.modifiedCount} branches in session ${chatSession._id}`);

    // Create participant record for the owner
    const ownerParticipant = new ChatParticipant({
      sessionId: chatSession._id,
      userId: user._id,
      role: 'owner',
      status: 'active',
      joinedAt: new Date(),
      permissions: {
        canInviteOthers: true,
        canModifySession: true,
        canRemoveParticipants: true,
      },
      lastActivity: new Date(),
    });

    await ownerParticipant.save();

    return NextResponse.json({
      success: true,
      data: {
        id: chatSession._id.toString(),
        isShared: chatSession.isShared,
        shareSettings: chatSession.shareSettings,
        participants: [{
          id: ownerParticipant._id.toString(),
          userId: user._id.toString(),
          userEmail: user.email,
          userName: user.name,
          role: ownerParticipant.role,
          status: ownerParticipant.status,
          joinedAt: ownerParticipant.joinedAt.toISOString(),
          permissions: ownerParticipant.permissions,
        }],
      }
    });
  } catch (error) {
    console.error('Error enabling session sharing:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PUT(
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
    if (!permissions.canModify) {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 });
    }

    const body = await request.json();
    const { shareSettings } = body;

    const chatSession = await ChatSession.findByIdAndUpdate(
      resolvedParams.sessionId,
      {
        shareSettings: shareSettings,
        lastActivity: new Date(),
      },
      { new: true }
    );

    if (!chatSession) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: {
        id: chatSession._id.toString(),
        shareSettings: chatSession.shareSettings,
      }
    });
  } catch (error) {
    console.error('Error updating share settings:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(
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

    const user = await User.findOne({ email: session.user.email });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const chatSession = await ChatSession.findById(resolvedParams.sessionId);
    if (!chatSession) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    // Only session owner can disable sharing
    if (chatSession.userId.toString() !== user._id.toString()) {
      return NextResponse.json({ error: 'Only session owner can disable sharing' }, { status: 403 });
    }

    if (!chatSession.isShared) {
      return NextResponse.json({ error: 'Session is not shared' }, { status: 400 });
    }

    // Disable sharing
    chatSession.isShared = false;
    await chatSession.save();

    // Remove all participant records except owner
    await ChatParticipant.deleteMany({
      sessionId: chatSession._id,
      userId: { $ne: user._id },
    });

    // Update owner participant status
    await ChatParticipant.findOneAndUpdate(
      { sessionId: chatSession._id, userId: user._id },
      { status: 'active' }
    );

    return NextResponse.json({
      success: true,
      message: 'Session sharing disabled successfully'
    });
  } catch (error) {
    console.error('Error disabling session sharing:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}