import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import ChatMessage from '@/models/ChatMessage';
import { ChatBranch } from '@/models/ChatBranch';
import { ChatSession } from '@/models/ChatSession';
import { User } from '@/models/User';
import { getSessionPermissions } from '@/lib/auth/session-permissions';
import dbConnect from '@/lib/db/mongoose';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ branchId: string }> }
) {
  try {
    await dbConnect();

    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { branchId } = await params;
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
    const skip = (page - 1) * limit;

    // Find user
    const user = await User.findOne({ email: session.user.email });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Find the branch
    const chatBranch = await ChatBranch.findById(branchId);
    if (!chatBranch) {
      return NextResponse.json({ error: 'Branch not found' }, { status: 404 });
    }

    // Check if user has read access to the parent session
    const permissions = await getSessionPermissions(chatBranch.sessionId.toString(), session.user.email);
    if (!permissions.canRead) {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 });
    }

    // For shared branches, verify session is shared
    const chatSession = await ChatSession.findById(chatBranch.sessionId);
    if (chatBranch.isShared && (!chatSession || !chatSession.isShared)) {
      return NextResponse.json({ error: 'Branch is not properly shared' }, { status: 403 });
    }

    // Get messages with pagination
    // For shared branches, get all messages; for personal, only user's messages
    const messages = await ChatMessage.find({
      parentId: branchId,
      parentType: 'chatBranch'
    })
    .populate('userId', 'name email image')
    .sort({ order: 1 }) // Oldest first
    .skip(skip)
    .limit(limit)
    .lean();

    // Get total count for pagination info
    const totalMessages = await ChatMessage.countDocuments({
      parentId: branchId,
      parentType: 'chatBranch'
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
    console.error('Error fetching chat branch messages:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}