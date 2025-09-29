'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { H1, BodyText, Text } from '@/components/ui/typography';

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams?.get('token');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [validatingToken, setValidatingToken] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);
  const [userEmail, setUserEmail] = useState('');

  useEffect(() => {
    const validateToken = async () => {
      if (!token) {
        setError('Invalid reset link');
        setValidatingToken(false);
        return;
      }

      try {
        const response = await fetch(`/api/auth/reset-password?token=${token}`);
        const data = await response.json();

        if (response.ok) {
          setTokenValid(true);
          setUserEmail(data.email);
        } else {
          setError(data.error || 'Invalid or expired reset link');
        }
      } catch (error) {
        console.error('Token validation error:', error);
        setError('Failed to validate reset link');
      } finally {
        setValidatingToken(false);
      }
    };

    validateToken();
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!password || !confirmPassword) {
      setError('Please fill in all fields');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token,
          password,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess(true);
        setTimeout(() => {
          router.push('/auth/signin?message=Password reset successfully. Please sign in with your new password.');
        }, 3000);
      } else {
        setError(data.error || 'Failed to reset password');
      }
    } catch (error) {
      console.error('Reset password error:', error);
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  if (validatingToken) {
    return (
      <div className="min-h-screen bg-learning-cream dark:bg-gray-900 transition-colors duration-300">
        <header className="bg-learning-cream dark:bg-gray-900 shadow-learning border-b border-gray-200 dark:border-gray-700 transition-colors duration-300">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between h-16 items-center">
              <div>
                <Link href="/" className="text-xl font-bold text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 transition-colors">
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
                <H1>Validating reset link...</H1>
              </div>
            </Card>
          </div>
        </main>
      </div>
    );
  }

  if (!tokenValid) {
    return (
      <div className="min-h-screen bg-learning-cream dark:bg-gray-900 transition-colors duration-300">
        <header className="bg-learning-cream dark:bg-gray-900 shadow-learning border-b border-gray-200 dark:border-gray-700 transition-colors duration-300">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between h-16 items-center">
              <div>
                <Link href="/" className="text-xl font-bold text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 transition-colors">
                  CQORIA
                </Link>
              </div>
            </div>
          </div>
        </header>
        <main className="flex items-center justify-center min-h-[calc(100vh-4rem)] px-4 py-section">
          <div className="w-full max-w-md">
            <Card variant="learning" className="shadow-branch animate-fade-in">
              <div className="text-center mb-component">
                <div className="w-20 h-20 bg-red-500 rounded-full flex items-center justify-center mx-auto mb-component shadow-learning">
                  <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 15.5c-.77.833.192 2.5 1.732 2.5z" />
                  </svg>
                </div>

                <H1 className="text-red-700 mb-3">
                  Invalid Reset Link
                </H1>

                <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded-learning text-ui-sm mb-component">
                  {error}
                </div>

                <Text variant="body-sm" color="secondary" className="mb-component">
                  The password reset link is invalid or has expired. Please request a new one.
                </Text>
              </div>

              <div className="space-y-3 text-center">
                <Button asChild className="w-full">
                  <Link href="/auth/forgot-password">
                    Request New Reset Link
                  </Link>
                </Button>

                <div>
                  <Button variant="ghost" asChild>
                    <Link href="/auth/signin">
                      Back to Sign In
                    </Link>
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        </main>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-learning-cream dark:bg-gray-900 transition-colors duration-300">
        <header className="bg-learning-cream dark:bg-gray-900 shadow-learning border-b border-gray-200 dark:border-gray-700 transition-colors duration-300">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between h-16 items-center">
              <div>
                <Link href="/" className="text-xl font-bold text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 transition-colors">
                  CQORIA
                </Link>
              </div>
            </div>
          </div>
        </header>
        <main className="flex items-center justify-center min-h-[calc(100vh-4rem)] px-4 py-section">
          <div className="w-full max-w-md">
            <Card variant="learning" className="shadow-branch animate-fade-in">
              <div className="text-center mb-component">
                <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-component shadow-learning">
                  <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>

                <H1 className="text-green-700 mb-3">
                  Password Reset Successfully!
                </H1>

                <Card variant="learning" className="bg-green-50 border-green-200 p-component mb-component">
                  <BodyText color="primary" className="font-medium mb-2">
                    🎉 Your password has been updated!
                  </BodyText>
                  <Text variant="body-sm" color="secondary">
                    You will be redirected to the sign-in page in a few seconds.
                  </Text>
                </Card>
              </div>

              <div className="text-center">
                <Button asChild className="w-full">
                  <Link href="/auth/signin">
                    Sign In Now
                  </Link>
                </Button>
              </div>
            </Card>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-learning-cream dark:bg-gray-900 transition-colors duration-300">
      <header className="bg-learning-cream dark:bg-gray-900 shadow-learning border-b border-gray-200 dark:border-gray-700 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div>
              <Link href="/" className="text-xl font-bold text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 transition-colors">
                CQORIA
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="flex items-center justify-center min-h-[calc(100vh-4rem)] px-4 py-section">
        <div className="w-full max-w-md">
          <Card variant="learning" className="shadow-branch animate-fade-in">
            <div className="text-center mb-component">
              <H1 className="bg-gradient-to-r from-primary-500 to-primary-700 bg-clip-text text-transparent mb-3">
                Reset Your Password
              </H1>
              <Text className="text-lg" color="secondary">
                Enter a new password for {userEmail}
              </Text>
            </div>

            <form onSubmit={handleSubmit} className="space-y-component">
              <div>
                <label htmlFor="password" className="block text-ui-sm font-medium text-gray-900 dark:text-gray-100 mb-2">
                  New Password
                </label>
                <input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-learning shadow-learning focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all duration-200 text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-800 placeholder-gray-500 dark:placeholder-gray-400"
                  required
                />
              </div>

              <div>
                <label htmlFor="confirmPassword" className="block text-ui-sm font-medium text-text-primary mb-2">
                  Confirm New Password
                </label>
                <input
                  id="confirmPassword"
                  type="password"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-learning shadow-learning focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all duration-200 text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-800 placeholder-gray-500 dark:placeholder-gray-400"
                  required
                />
              </div>

              {error && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-300 p-4 rounded-learning text-ui-sm transition-colors duration-300">
                  {error}
                </div>
              )}

              <Button
                type="submit"
                className="w-full"
                disabled={loading}
              >
                {loading ? 'Resetting Password...' : 'Reset Password'}
              </Button>
            </form>

            <div className="mt-component text-center">
              <Button variant="ghost" asChild>
                <Link href="/auth/signin">
                  ← Back to Sign In
                </Link>
              </Button>
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-learning-cream dark:bg-gray-900 transition-colors duration-300">
        <header className="bg-learning-cream dark:bg-gray-900 shadow-learning border-b border-gray-200 dark:border-gray-700 transition-colors duration-300">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between h-16 items-center">
              <div>
                <Link href="/" className="text-xl font-bold text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 transition-colors">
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
      <ResetPasswordForm />
    </Suspense>
  );
}