import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import { redirect } from 'next/navigation';
import { ChatSession } from '@/models/ChatSession';
import { User } from '@/models/User';
import dbConnect from '@/lib/db/mongoose';
import SessionChatInterface from './SessionChatInterface';

interface SessionPageProps {
  params: Promise<{
    sessionId: string;
  }>;
}

export default async function SessionPage({
  params,
}: SessionPageProps) {
  const resolvedParams = await params;
  const session = await getServerSession(authOptions);

  if (!session?.user?.email) {
    redirect('/auth/signin');
  }

  await dbConnect();

  // Find user by email
  const user = await User.findOne({ email: session.user.email });
  if (!user) {
    redirect('/auth/signin');
  }

  // Fetch the chat session
  const chatSession = await ChatSession.findOne({
    _id: resolvedParams.sessionId,
    userId: user._id,
  }).lean() as unknown as {
    _id: { toString(): string };
    userId: { toString(): string };
    title: string;
    description?: string;
    status: string;
    lastActivity: Date;
    createdAt: Date;
    updatedAt: Date;
    chatHistory?: Array<{ role: string; content: string; timestamp: Date; saved: boolean }>;
  };

  if (!chatSession) {
    redirect('/chat');
  }

  const serializedSession = {
    id: chatSession._id.toString(),
    userId: chatSession.userId.toString(),
    title: chatSession.title,
    description: chatSession.description || '',
    status: chatSession.status,
    lastActivity: chatSession.lastActivity.toISOString(),
    createdAt: chatSession.createdAt.toISOString(),
    updatedAt: chatSession.updatedAt.toISOString(),
    chatHistory: (chatSession.chatHistory || []).map((msg) => ({
      role: msg.role as 'user' | 'assistant',
      content: msg.content,
      timestamp: msg.timestamp,
      saved: msg.saved || false,
    })),
  };

  return (
    <SessionChatInterface
      session={serializedSession}
    />
  );
}