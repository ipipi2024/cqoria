import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import { ChatBranch, ChatMessage } from '@/models/ChatBranch';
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

    // Find the branch
    const branch = await ChatBranch.findOne({
      _id: resolvedParams.branchId,
      userId: user._id
    });

    if (!branch) {
      return NextResponse.json({ error: 'Branch not found' }, { status: 404 });
    }

    // Mark all messages as saved
    branch.chatHistory.forEach((message: ChatMessage) => {
      message.saved = true;
    });

    await branch.save();

    // Update session's last activity
    await ChatSession.findByIdAndUpdate(branch.sessionId, {
      lastActivity: new Date()
    });

    return NextResponse.json({
      success: true,
      message: 'Chat history saved successfully',
      chatHistory: branch.chatHistory
    });

  } catch (error) {
    console.error('Error saving chat history:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}