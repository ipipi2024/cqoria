import { redirect } from 'next/navigation';

export default async function Home() {
  // Always redirect to chat - authenticated users will see chat,
  // unauthenticated users will be redirected to sign-in
  redirect('/chat');
}
