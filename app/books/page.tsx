import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import BookLibraryWithSidebar from '@/components/books/BookLibraryWithSidebar';

export default async function BooksPage() {
  const session = await getServerSession();

  if (!session?.user?.email) {
    redirect('/auth/signin');
  }

  return <BookLibraryWithSidebar />;
}

export const metadata = {
  title: 'My Library - CQORIA',
  description: 'Manage and read your PDF books in your personal digital library.',
};