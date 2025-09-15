import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { QueryBranch } from '@/models/QueryBranch';
import dbConnect from '@/lib/db/mongoose';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ branchId: string }> }
) {
  try {
    const resolvedParams = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { messageIndexes } = await request.json();

    if (!Array.isArray(messageIndexes)) {
      return NextResponse.json(
        { error: 'messageIndexes must be an array' },
        { status: 400 }
      );
    }

    await dbConnect();

    const branch = await QueryBranch.findOne({
      _id: resolvedParams.branchId,
      userId: session.user.id
    });

    if (!branch) {
      return NextResponse.json({ error: 'Branch not found' }, { status: 404 });
    }

    // Mark specified messages as saved
    messageIndexes.forEach((index: number) => {
      if (index >= 0 && index < branch.chatHistory.length) {
        branch.chatHistory[index].saved = true;
      }
    });

    await branch.save();

    return NextResponse.json({
      message: 'Messages saved successfully',
      chatHistory: branch.chatHistory
    });
  } catch (error) {
    console.error('Error saving messages:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}