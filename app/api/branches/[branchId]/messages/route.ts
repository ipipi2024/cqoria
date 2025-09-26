import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import ChatMessage from '@/models/ChatMessage';
import { QueryBranch } from '@/models/QueryBranch';
import dbConnect from '@/lib/db/mongoose';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ branchId: string }> }
) {
  try {
    await dbConnect();

    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { branchId } = await params;
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
    const skip = (page - 1) * limit;

    // Verify user owns this branch
    const queryBranch = await QueryBranch.findOne({
      _id: branchId,
      userId: session.user.id
    });

    if (!queryBranch) {
      return NextResponse.json({ error: 'Branch not found' }, { status: 404 });
    }

    // Get messages with pagination
    const messages = await ChatMessage.find({
      parentId: branchId,
      parentType: 'queryBranch',
      userId: session.user.id
    })
    .sort({ order: 1 }) // Oldest first
    .skip(skip)
    .limit(limit)
    .lean();

    // Get total count for pagination info
    const totalMessages = await ChatMessage.countDocuments({
      parentId: branchId,
      parentType: 'queryBranch',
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
    console.error('Error fetching branch messages:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}