import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import ChatMessage from '@/models/ChatMessage';
import { ChatSession } from '@/models/ChatSession';
import dbConnect from '@/lib/db/mongoose';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    await dbConnect();

    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { sessionId } = await params;
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
    const skip = (page - 1) * limit;

    // Verify user owns this session
    const chatSession = await ChatSession.findOne({
      _id: sessionId,
      userId: session.user.id
    });

    if (!chatSession) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    // Get messages with pagination
    const messages = await ChatMessage.find({
      parentId: sessionId,
      parentType: 'session',
      userId: session.user.id
    })
    .sort({ order: 1 }) // Oldest first
    .skip(skip)
    .limit(limit)
    .lean();

    // Get total count for pagination info
    const totalMessages = await ChatMessage.countDocuments({
      parentId: sessionId,
      parentType: 'session',
      userId: session.user.id
    });

    const totalPages = Math.ceil(totalMessages / limit);
    const hasMore = page < totalPages;

    return NextResponse.json({
      messages,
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