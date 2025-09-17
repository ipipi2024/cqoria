'use client';

import { useState, Suspense } from 'react';
import { signIn } from 'next-auth/react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { H1, BodyText, Text } from '@/components/ui/typography';

function SignInForm() {
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get('callbackUrl') || '/books';
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email) {
      setError('Please enter your email address');
      return;
    }

    setLoading(true);

    try {
      const result = await signIn('email', {
        email,
        callbackUrl,
        redirect: false,
      });

      console.log('SignIn result:', result);

      if (result?.error) {
        console.error('SignIn error:', result.error);
        setError(`Failed to send login email: ${result.error}`);
      } else {
        window.location.href = '/auth/verify-request';
      }
    } catch (error) {
      console.error('SignIn exception:', error);
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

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
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex items-center justify-center min-h-[calc(100vh-4rem)] px-4 py-section">
        <div className="w-full max-w-md">
          <Card variant="learning" className="shadow-branch animate-fade-in">
            <div className="text-center mb-component">
              <H1 className="bg-gradient-to-r from-primary-500 to-primary-700 bg-clip-text text-transparent mb-3">
                Welcome to CQORIA
              </H1>
              <Text className="text-lg" color="secondary">
                Enter your email to receive a magic link
              </Text>
            </div>

            <form onSubmit={handleSubmit} className="space-y-component">
              <div>
                <label htmlFor="email" className="block text-ui-sm font-medium text-text-primary mb-2">
                  Email Address
                </label>
                <input
                  id="email"
                  type="email"
                  placeholder="your.email@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-learning shadow-learning focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all duration-200 text-text-primary"
                  required
                />
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded-learning text-ui-sm">
                  {error}
                </div>
              )}

              <Button
                type="submit"
                className="w-full"
                disabled={loading}
              >
                {loading ? 'Sending Magic Link...' : 'Send Magic Link'}
              </Button>
            </form>

            <div className="mt-component text-center">
              <Card variant="learning" className="bg-primary-50 border-primary-200 p-4">
                <BodyText color="secondary" className="text-sm">
                  🪄 We&apos;ll send you a magic link to sign in.<br />
                  <span className="font-medium text-primary-700">No password required!</span>
                </BodyText>
              </Card>
            </div>

            <div className="mt-component text-center">
              <Button variant="ghost" asChild>
                <Link href="/">
                  ← Back to Home
                </Link>
              </Button>
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-learning-cream">
        <header className="bg-white/95 backdrop-blur-sm shadow-learning border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between h-16 items-center">
              <div>
                <Link href="/" className="text-xl font-bold text-primary-600 hover:text-primary-700 transition-colors">
                  CQORIA
                </Link>
              </div>
            </div>
          </div>
        </header>
        <main className="flex items-center justify-center min-h-[calc(100vh-4rem)] px-4">
          <div className="w-full max-w-md">
            <Card variant="learning" className="shadow-branch">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500 mx-auto mb-4"></div>
                <H1>Loading...</H1>
              </div>
            </Card>
          </div>
        </main>
      </div>
    }>
      <SignInForm />
    </Suspense>
  );
}