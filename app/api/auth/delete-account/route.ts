import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth/auth';
import dbConnect from '@/lib/db/mongoose';
import { User } from '@/models/User';
import { ChatSession } from '@/models/ChatSession';
import { Book } from '@/models/Book';
import { ChatBranch } from '@/models/ChatBranch';
import { QueryBranch } from '@/models/QueryBranch';

export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user?.email) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    await dbConnect();

    const user = await User.findOne({ email: session.user.email.toLowerCase() });
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    const userId = user._id;

    // Delete all user-related data
    await Promise.all([
      // Delete chat sessions
      ChatSession.deleteMany({ userId }),
      // Delete books
      Book.deleteMany({ userId }),
      // Delete chat branches
      ChatBranch.deleteMany({ userId }),
      // Delete query branches
      QueryBranch.deleteMany({ userId }),
    ]);

    // Finally, delete the user account
    await User.findByIdAndDelete(userId);

    return NextResponse.json(
      { message: 'Account deleted successfully' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Account deletion error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}