import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import { ChatSession } from '@/models/ChatSession';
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

    // Find user by email
    const user = await User.findOne({ email: session.user.email });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Check permissions first
    const permissions = await getSessionPermissions(resolvedParams.sessionId, session.user.email);
    if (!permissions.canRead) {
      return NextResponse.json({ error: 'Session not found or access denied' }, { status: 404 });
    }

    const chatSession = await ChatSession.findById(resolvedParams.sessionId);
    if (!chatSession) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: {
        id: chatSession._id.toString(),
        userId: chatSession.userId.toString(),
        title: chatSession.title,
        description: chatSession.description,
        status: chatSession.status,
        isShared: chatSession.isShared || false,
        shareSettings: chatSession.shareSettings || null,
        userPermissions: permissions,
        lastActivity: chatSession.lastActivity.toISOString(),
        createdAt: chatSession.createdAt.toISOString(),
        updatedAt: chatSession.updatedAt.toISOString(),
      }
    });
  } catch (error) {
    console.error('Error fetching chat session:', error);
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

    // Find user by email
    const user = await User.findOne({ email: session.user.email });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const body = await request.json();
    const { title, description, status } = body;

    const updatedSession = await ChatSession.findOneAndUpdate(
      { _id: resolvedParams.sessionId, userId: user._id },
      {
        ...(title && { title }),
        ...(description !== undefined && { description }),
        ...(status && { status }),
        lastActivity: new Date(),
      },
      { new: true }
    );

    if (!updatedSession) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: {
        id: updatedSession._id.toString(),
        userId: updatedSession.userId.toString(),
        title: updatedSession.title,
        description: updatedSession.description,
        status: updatedSession.status,
        lastActivity: updatedSession.lastActivity.toISOString(),
        createdAt: updatedSession.createdAt.toISOString(),
        updatedAt: updatedSession.updatedAt.toISOString(),
      }
    });
  } catch (error) {
    console.error('Error updating chat session:', error);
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

    // Find user by email
    const user = await User.findOne({ email: session.user.email });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const deletedSession = await ChatSession.findOneAndDelete({
      _id: resolvedParams.sessionId,
      userId: user._id
    });

    if (!deletedSession) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: 'Session deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting chat session:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}