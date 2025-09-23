import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import NewChatLanding from '@/components/chat/NewChatLanding';
import { authOptions } from '@/lib/auth/auth';

export default async function ChatPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.email) {
    redirect('/auth/signin');
  }

  return <NewChatLanding user={session.user} />;
}

export const metadata = {
  title: 'New Chat - CQORIA',
  description: 'Start a new conversation with AI.',
};