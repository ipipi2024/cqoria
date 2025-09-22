import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import { ChatSession } from '@/models/ChatSession';
import { User } from '@/models/User';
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

    const body = await request.json();
    const { messageIndexes } = body;

    if (!Array.isArray(messageIndexes)) {
      return NextResponse.json(
        { error: 'messageIndexes must be an array' },
        { status: 400 }
      );
    }

    await dbConnect();
    const resolvedParams = await params;

    // Find user by email
    const user = await User.findOne({ email: session.user.email });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Verify session exists and belongs to user
    const chatSession = await ChatSession.findOne({
      _id: resolvedParams.sessionId,
      userId: user._id,
    });

    if (!chatSession) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    // Mark specified messages as saved
    const updateOperations = messageIndexes.map((index: number) => ({
      updateOne: {
        filter: { _id: resolvedParams.sessionId },
        update: { $set: { [`chatHistory.${index}.saved`]: true } }
      }
    }));

    if (updateOperations.length > 0) {
      await ChatSession.bulkWrite(updateOperations);
    }

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error('Error saving messages:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}