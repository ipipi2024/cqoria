import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import ChatLibrary from '@/components/chat-library';

export default async function ChatSessionsPage() {
  const session = await getServerSession();

  if (!session?.user?.email) {
    redirect('/auth/signin');
  }

  return <ChatLibrary />;
}

export const metadata = {
  title: 'Chat Sessions - CQORIA',
  description: 'Manage your AI chat sessions and conversations.',
};