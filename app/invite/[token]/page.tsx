'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Check, X, Mail, Calendar, User, ArrowRight, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { H1, H3, BodyText, Caption } from '@/components/ui/typography';
import { acceptInvite, declineInvite } from '@/lib/api/chat-sharing';
import Link from 'next/link';

interface InvitePageProps {
  params: Promise<{ token: string }>;
}

export default function InvitePage({ params }: InvitePageProps) {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [token, setToken] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [declined, setDeclined] = useState(false);
  const [sessionData, setSessionData] = useState<unknown>(null);

  useEffect(() => {
    const resolveParams = async () => {
      const resolvedParams = await params;
      setToken(resolvedParams.token);
    };
    resolveParams();
  }, [params]);

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-learning-cream dark:bg-gray-900 flex items-center justify-center">
        <BodyText>Loading...</BodyText>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-learning-cream dark:bg-gray-900 flex items-center justify-center p-4">
        <Card variant="learning" className="w-full max-w-md">
          <div className="p-8 text-center">
            <Mail className="w-16 h-16 text-primary-500 dark:text-primary-400 mx-auto mb-4" />
            <H3 className="mb-4">Create Account to Continue</H3>
            <BodyText color="secondary" className="mb-6">
              You need to create an account to accept this chat invitation.
            </BodyText>
            <Link href={`/auth/signup?callbackUrl=${encodeURIComponent(`/invite/${token}`)}`}>
              <Button className="w-full mb-4">
                Sign Up to Continue
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
            <BodyText color="secondary" className="text-sm">
              Already have an account?{' '}
              <Link href={`/auth/signin?callbackUrl=${encodeURIComponent(`/invite/${token}`)}`} className="text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 font-medium">
                Sign in
              </Link>
            </BodyText>
          </div>
        </Card>
      </div>
    );
  }

  const handleAcceptInvite = async () => {
    try {
      setLoading(true);
      setError(null);

      const result = await acceptInvite(token);
      setSessionData(result);
      setAccepted(true);

      // Redirect to the session after a delay
      setTimeout(() => {
        router.push(`/chat/${result.sessionId}`);
      }, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to accept invite');
    } finally {
      setLoading(false);
    }
  };

  const handleDeclineInvite = async () => {
    try {
      setLoading(true);
      setError(null);

      await declineInvite(token);
      setDeclined(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to decline invite');
    } finally {
      setLoading(false);
    }
  };

  if (accepted && sessionData) {
    return (
      <div className="min-h-screen bg-learning-cream dark:bg-gray-900 flex items-center justify-center p-4">
        <Card variant="learning" className="w-full max-w-md">
          <div className="p-8 text-center">
            <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <Check className="w-8 h-8 text-green-600 dark:text-green-400" />
            </div>
            <H3 className="mb-4 text-green-900 dark:text-green-400">Invitation Accepted!</H3>
            <BodyText color="secondary" className="mb-6">
              Welcome to &quot;{(sessionData as {session?: {title?: string}})?.session?.title}&quot;. You&apos;ll be redirected to the chat session shortly.
            </BodyText>
            <Link href={`/chat/${(sessionData as {sessionId?: string})?.sessionId}`}>
              <Button className="w-full">
                Go to Chat Session
                <ExternalLink className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  if (declined) {
    return (
      <div className="min-h-screen bg-learning-cream dark:bg-gray-900 flex items-center justify-center p-4">
        <Card variant="learning" className="w-full max-w-md">
          <div className="p-8 text-center">
            <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
              <X className="w-8 h-8 text-gray-600 dark:text-gray-400" />
            </div>
            <H3 className="mb-4">Invitation Declined</H3>
            <BodyText color="secondary" className="mb-6">
              You have declined the invitation to join this chat session.
            </BodyText>
            <Link href="/chat/sessions">
              <Button variant="outline" className="w-full">
                View Your Chat Sessions
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-learning-cream dark:bg-gray-900">
      {/* Header */}
      <header className="bg-learning-cream/95 dark:bg-gray-900/95 backdrop-blur-sm shadow-learning border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <Link href="/" className="text-xl font-bold text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300">
              CQORIA
            </Link>
            <div className="flex items-center space-x-4">
              <BodyText color="secondary" className="hidden sm:block">
                {session.user?.email}
              </BodyText>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex items-center justify-center min-h-[calc(100vh-4rem)] p-4">
        <Card variant="learning" className="w-full max-w-lg">
          <div className="p-8">
            {/* Header */}
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                <Mail className="w-8 h-8 text-primary-600 dark:text-primary-400" />
              </div>
              <H1 className="mb-2">Chat Invitation</H1>
              <BodyText color="secondary">
                You&apos;ve been invited to join a collaborative chat session
              </BodyText>
            </div>

            {error && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 p-4 rounded-lg mb-6">
                <BodyText>{error}</BodyText>
              </div>
            )}

            {/* Invitation Details */}
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mb-6">
              <div className="flex items-center mb-3">
                <User className="w-4 h-4 text-blue-600 dark:text-blue-400 mr-2" />
                <BodyText className="font-medium text-blue-900 dark:text-blue-400">Invitation Details</BodyText>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex items-center text-gray-600 dark:text-gray-400">
                  <Calendar className="w-3 h-3 mr-2" />
                  <span>Valid invitation token</span>
                </div>
                <Caption color="secondary">
                  Join the conversation and collaborate with AI alongside other participants.
                </Caption>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-3">
              <Button
                onClick={handleAcceptInvite}
                disabled={loading}
                className="w-full"
              >
                {loading ? (
                  'Processing...'
                ) : (
                  <>
                    <Check className="w-4 h-4 mr-2" />
                    Accept Invitation
                  </>
                )}
              </Button>

              <Button
                variant="outline"
                onClick={handleDeclineInvite}
                disabled={loading}
                className="w-full text-red-600 dark:text-red-400 border-red-300 dark:border-red-800 hover:bg-red-50 dark:hover:bg-red-900/20"
              >
                <X className="w-4 h-4 mr-2" />
                Decline Invitation
              </Button>
            </div>

            {/* Footer */}
            <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700 text-center">
              <Caption color="secondary">
                By accepting, you agree to participate in this shared chat session.
              </Caption>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}