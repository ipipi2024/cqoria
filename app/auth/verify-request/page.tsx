import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { H1, BodyText, Text } from '@/components/ui/typography';

export default function VerifyRequestPage() {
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
              <div className="w-20 h-20 bg-primary-500 rounded-full flex items-center justify-center mx-auto mb-component shadow-learning">
                <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26c.3.16.67.16.97 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>

              <H1 className="text-primary-700 mb-3">
                Check your email
              </H1>

              <Card variant="learning" className="bg-primary-50 border-primary-200 p-component mb-component">
                <BodyText color="primary" className="font-medium mb-2">
                  📧 Magic link sent successfully!
                </BodyText>
                <Text variant="body-sm" color="secondary">
                  A sign in link has been sent to your email address.
                </Text>
              </Card>

              <Card variant="learning" className="bg-learning-sage-light border-primary-200 p-4 mb-component">
                <Text variant="body-sm" color="secondary" className="leading-relaxed">
                  🔍 Click the link in your email to complete the sign in process.<br />
                  <span className="font-medium text-primary-700">Don&apos;t see it? Check your spam folder.</span>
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