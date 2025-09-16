'use client';

import { useSession, signOut } from 'next-auth/react';
import Link from 'next/link';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { H1, H3, BodyText } from '@/components/ui/typography';

export default function Dashboard() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === 'loading') return; // Still loading
    if (!session) router.push('/auth/signin'); // Redirect if not logged in
  }, [session, status, router]);

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500 mx-auto"></div>
          <BodyText className="mt-2" color="secondary">Loading...</BodyText>
        </div>
      </div>
    );
  }

  if (!session) {
    return null; // Will redirect via useEffect
  }

  return (
    <div className="min-h-screen bg-learning-cream">
      {/* Header */}
      <header className="bg-white/95 backdrop-blur-sm shadow-learning border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div>
              <Link href="/" className="text-xl font-bold text-primary-600 hover:text-primary-700 transition-colors">
                CQORIA
              </Link>
            </div>
            
            <nav className="flex items-center space-x-4">
              <Button variant="ghost" size="sm" asChild>
                <Link href="/">
                  Home
                </Link>
              </Button>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/books">
                  My Books
                </Link>
              </Button>
              <BodyText color="secondary">
                {session.user?.email}
              </BodyText>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => signOut({ callbackUrl: '/' })}
              >
                Sign Out
              </Button>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto py-section px-4 sm:px-6 lg:px-8">
        <div className="mb-component">
          <H1>Dashboard</H1>
          <BodyText className="mt-2" color="secondary">
            Welcome to your protected dashboard area
          </BodyText>
        </div>

        <div className="grid grid-cols-1 gap-component sm:grid-cols-2 lg:grid-cols-3">
          <Card variant="learning">
            <H3>Your Profile</H3>
            <div className="mt-4 space-y-2">
              <BodyText variant="body-sm">
                <span className="font-medium">Email:</span> {session.user?.email}
              </BodyText>
              <BodyText variant="body-sm">
                <span className="font-medium">Name:</span> {session.user?.name || 'Not set'}
              </BodyText>
              <BodyText variant="body-sm">
                <span className="font-medium">User ID:</span> {session.user?.id || 'Not available'}
              </BodyText>
            </div>
          </Card>

          <Card variant="learning">
            <H3>Quick Actions</H3>
            <div className="mt-4 space-y-3">
              <Button className="w-full" asChild>
                <Link href="/books">
                  View My Books
                </Link>
              </Button>
              <Button variant="secondary" className="w-full">
                Settings
              </Button>
            </div>
          </Card>

          <Card variant="learning">
            <H3>Statistics</H3>
            <div className="mt-4">
              <div className="text-2xl font-bold text-primary-600">0</div>
              <BodyText variant="body-sm" color="secondary">Total items</BodyText>
            </div>
          </Card>
        </div>

        <Card variant="learning" className="mt-component bg-primary-50 border-primary-200">
          <H3 className="text-primary-800">
            🔒 Protected Area
          </H3>
          <BodyText className="mt-2 text-primary-700">
            This dashboard is only accessible to authenticated users. The authentication system is working correctly!
          </BodyText>
        </Card>
      </main>
    </div>
  );
}