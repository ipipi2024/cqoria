import { getServerSession } from 'next-auth';
import NewChatLanding from '@/components/chat/NewChatLanding';
import { authOptions } from '@/lib/auth/auth';

export default async function ChatPage() {
  const session = await getServerSession(authOptions);

  // Show the chat interface to both authenticated and unauthenticated users
  // The component will handle the authentication logic internally
  return <NewChatLanding user={session?.user || null} />;
}

export const metadata = {
  title: 'New Chat - CQORIA',
  description: 'Start a new conversation with AI.',
};