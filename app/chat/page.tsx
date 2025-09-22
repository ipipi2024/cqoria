import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import NewChatLanding from '@/components/chat/NewChatLanding';

export default async function ChatPage() {
  const session = await getServerSession();

  if (!session?.user?.email) {
    redirect('/auth/signin');
  }

  return <NewChatLanding />;
}

export const metadata = {
  title: 'New Chat - CQORIA',
  description: 'Start a new conversation with AI.',
};