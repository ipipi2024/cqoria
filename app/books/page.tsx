import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import BookLibrary from '@/components/book-library';

export default async function BooksPage() {
  const session = await getServerSession();
  
  if (!session?.user?.email) {
    redirect('/auth/signin');
  }

  return <BookLibrary />;
}

export const metadata = {
  title: 'My Library - CQORIA',
  description: 'Manage and read your PDF books in your personal digital library.',
};