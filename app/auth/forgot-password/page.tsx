'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { H1, BodyText, Text } from '@/components/ui/typography';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email) {
      setError('Please enter your email address');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess(true);
      } else {
        setError(data.error || 'Failed to send reset email');
      }
    } catch (error) {
      console.error('Forgot password error:', error);
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-learning-cream dark:bg-gray-900 transition-colors duration-300">
        {/* Header */}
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

        {/* Main Content */}
        <main className="flex items-center justify-center min-h-[calc(100vh-4rem)] px-4 py-section">
          <div className="w-full max-w-md">
            <Card variant="learning" className="shadow-branch animate-fade-in">
              <div className="text-center mb-component">
                <div className="w-20 h-20 bg-primary-500 rounded-full flex items-center justify-center mx-auto mb-component shadow-learning">
                  <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26c.3.16.67.16.97 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>

                <H1 className="text-primary-700 dark:text-primary-300 mb-3">
                  Check your email
                </H1>

                <Card variant="learning" className="bg-primary-50 dark:bg-primary-900/20 border-primary-200 dark:border-primary-700 p-component mb-component">
                  <BodyText color="primary" className="font-medium mb-2">
                    📧 Password reset link sent!
                  </BodyText>
                  <Text variant="body-sm" color="secondary">
                    If an account with that email exists, we&apos;ve sent you a password reset link.
                  </Text>
                </Card>

                <Card variant="learning" className="bg-learning-sage-light dark:bg-green-900/20 border-primary-200 dark:border-green-700 p-4 mb-component">
                  <Text variant="body-sm" color="secondary" className="leading-relaxed">
                    🔍 Click the link in your email to reset your password.<br />
                    <span className="font-medium text-primary-700 dark:text-primary-300">Don&apos;t see it? Check your spam folder.</span>
                  </Text>
                </Card>
              </div>

              <div className="space-y-3 text-center">
                <Button asChild className="w-full">
                  <Link href="/auth/signin">
                    Back to sign in
                  </Link>
                </Button>

                <div>
                  <Button variant="ghost" asChild>
                    <Link href="/">
                      ← Back to Home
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

  return (
    <div className="min-h-screen bg-learning-cream dark:bg-gray-900 transition-colors duration-300">
      {/* Header */}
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

      {/* Main Content */}
      <main className="flex items-center justify-center min-h-[calc(100vh-4rem)] px-4 py-section">
        <div className="w-full max-w-md">
          <Card variant="learning" className="shadow-branch animate-fade-in">
            <div className="text-center mb-component">
              <H1 className="bg-gradient-to-r from-primary-500 to-primary-700 bg-clip-text text-transparent mb-3">
                Forgot Password?
              </H1>
              <Text className="text-lg" color="secondary">
                Enter your email to receive a password reset link
              </Text>
            </div>

            <form onSubmit={handleSubmit} className="space-y-component">
              <div>
                <label htmlFor="email" className="block text-ui-sm font-medium text-gray-900 dark:text-gray-100 mb-2">
                  Email Address
                </label>
                <input
                  id="email"
                  type="email"
                  placeholder="your.email@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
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
                {loading ? 'Sending Reset Link...' : 'Send Reset Link'}
              </Button>
            </form>

            <div className="mt-component text-center">
              <BodyText color="secondary" className="text-sm">
                Remember your password?{' '}
                <Link href="/auth/signin" className="text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 font-medium">
                  Sign in
                </Link>
              </BodyText>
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