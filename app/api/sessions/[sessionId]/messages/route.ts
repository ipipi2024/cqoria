import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import ChatMessage from '@/models/ChatMessage';
import { ChatSession } from '@/models/ChatSession';
// import { User } from '@/models/User';
import { getSessionPermissions } from '@/lib/auth/session-permissions';
import dbConnect from '@/lib/db/mongoose';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    await dbConnect();

    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { sessionId } = await params;
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
    const skip = (page - 1) * limit;

    // Check session permissions (supports both owned and shared sessions)
    const permissions = await getSessionPermissions(sessionId, session.user.email);
    if (!permissions.canRead) {
      return NextResponse.json({ error: 'Session not found or access denied' }, { status: 404 });
    }

    const chatSession = await ChatSession.findById(sessionId);
    if (!chatSession) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    // Get messages with pagination (include all participants' messages)
    const messages = await ChatMessage.find({
      parentId: sessionId,
      parentType: 'session'
    })
    .populate('userId', 'name email image')
    .sort({ order: 1 }) // Oldest first
    .skip(skip)
    .limit(limit)
    .lean();

    // Get total count for pagination info
    const totalMessages = await ChatMessage.countDocuments({
      parentId: sessionId,
      parentType: 'session'
    });

    const totalPages = Math.ceil(totalMessages / limit);
    const hasMore = page < totalPages;

    // Format messages with user information
    const formattedMessages = messages.map(msg => ({
      _id: msg._id?.toString(),
      role: msg.role,
      content: msg.content,
      timestamp: msg.timestamp,
      saved: msg.saved,
      order: msg.order,
      user: msg.userId ? {
        id: msg.userId._id?.toString(),
        name: msg.userId.name,
        email: msg.userId.email,
        image: msg.userId.image
      } : null
    }));

    return NextResponse.json({
      messages: formattedMessages,
      pagination: {
        currentPage: page,
        totalPages,
        totalMessages,
        hasMore,
        limit
      }
    });

  } catch (error) {
    console.error('Error fetching messages:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}