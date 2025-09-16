'use client';

import { useSession, signOut } from 'next-auth/react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { H1, H2, H3, Text, BodyText } from '@/components/ui/typography';

export default function Home() {
  const { data: session, status } = useSession();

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
              {session ? (
                <div className="flex items-center space-x-4">
                  <BodyText color="secondary">
                    Welcome, {session.user?.email}
                  </BodyText>
                  <Button variant="secondary" size="sm" asChild>
                    <Link href="/dashboard">
                      Dashboard
                    </Link>
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => signOut({ callbackUrl: '/' })}
                  >
                    Sign Out
                  </Button>
                </div>
              ) : (
                <Button asChild>
                  <Link href="/auth/signin">
                    Sign In
                  </Link>
                </Button>
              )}
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          {/* Hero Section */}
          <div className="animate-fade-in">
            <H1 className="text-5xl sm:text-6xl bg-gradient-to-r from-primary-500 to-primary-700 bg-clip-text text-transparent">
              CQORIA
            </H1>
            <Text className="mt-4 text-2xl font-light" color="secondary">
              Stop drowning in browser tabs
            </Text>
            <Text className="mt-2 text-xl" color="muted">
              Learn systematically with AI-powered branched conversations
            </Text>
          </div>

          {session ? (
            <Card variant="learning" className="mt-8 animate-slide-up bg-primary-50 border-primary-200">
              <H3 className="text-primary-800">
                🎉 You&apos;re logged in!
              </H3>
              <BodyText className="mt-2 text-primary-700">
                Email: {session.user?.email}
              </BodyText>
              <div className="mt-4">
                <Button asChild>
                  <Link href="/dashboard">
                    Go to Dashboard
                  </Link>
                </Button>
              </div>
            </Card>
          ) : (
            <div className="mt-12 space-y-16">
              {/* Problem Illustration */}
              <Card variant="learning" className="relative bg-gradient-to-br from-red-50 to-orange-50 animate-slide-up">
                <div className="absolute top-4 right-4 text-4xl animate-bounce">😵‍💫</div>
                <H2 className="text-gray-800 mb-6">
                  The Learning Bottleneck
                </H2>

                {/* Visual representation of tab chaos */}
                <div className="mb-6 flex justify-center">
                  <div className="bg-white rounded-lg p-4 shadow-lg transform rotate-3 hover:rotate-0 transition-transform duration-300">
                    <div className="text-xs text-gray-500 mb-2">📖 Original Book</div>
                    <div className="w-32 h-20 bg-gray-100 rounded"></div>
                  </div>
                  <div className="bg-white rounded-lg p-4 shadow-lg transform -rotate-2 hover:rotate-0 transition-transform duration-300 -ml-4">
                    <div className="text-xs text-gray-500 mb-2">💬 ChatGPT Tab</div>
                    <div className="w-32 h-20 bg-blue-100 rounded"></div>
                  </div>
                  <div className="bg-white rounded-lg p-4 shadow-lg transform rotate-1 hover:rotate-0 transition-transform duration-300 -ml-4">
                    <div className="text-xs text-gray-500 mb-2">🤖 Claude Tab</div>
                    <div className="w-32 h-20 bg-purple-100 rounded"></div>
                  </div>
                </div>

                <BodyText className="text-gray-700 mb-6 max-w-2xl mx-auto">
                  You&apos;re reading → You get confused → You open a new tab → AI explains → You get more confused → Another tab → Context lost → Learning derailed
                </BodyText>

                <Button size="lg" asChild>
                  <Link href="/auth/signin">
                    Try CQORIA - It&apos;s Free
                  </Link>
                </Button>
              </Card>

              {/* Solution Preview */}
              <Card variant="learning" className="bg-gradient-to-br from-primary-50 to-learning-sage-light animate-slide-up">
                <H2 className="text-gray-800 mb-6">
                  The CQORIA Way
                </H2>

                {/* Visual tree structure */}
                <div className="mb-6 flex justify-center">
                  <div className="relative">
                    {/* Main document */}
                    <div className="bg-white rounded-lg p-4 shadow-lg mb-4">
                      <div className="text-xs text-gray-500 mb-2">📖 Your Document</div>
                      <div className="w-40 h-24 bg-gray-100 rounded relative">
                        <div className="absolute inset-2 bg-yellow-200 rounded opacity-50"></div>
                      </div>
                    </div>

                    {/* Branches */}
                    <div className="flex space-x-4">
                      <div className="bg-white rounded-lg p-3 shadow-md hover:shadow-lg transition-shadow">
                        <div className="text-xs text-blue-600 mb-1">🌿 Branch 1</div>
                        <div className="w-24 h-16 bg-blue-100 rounded text-xs flex items-center justify-center">AI Chat</div>
                      </div>
                      <div className="bg-white rounded-lg p-3 shadow-md hover:shadow-lg transition-shadow">
                        <div className="text-xs text-green-600 mb-1">🌿 Branch 2</div>
                        <div className="w-24 h-16 bg-green-100 rounded text-xs flex items-center justify-center">AI Chat</div>
                      </div>
                      <div className="bg-white rounded-lg p-3 shadow-md hover:shadow-lg transition-shadow">
                        <div className="text-xs text-purple-600 mb-1">🌿 Branch 3</div>
                        <div className="w-24 h-16 bg-purple-100 rounded text-xs flex items-center justify-center">AI Chat</div>
                      </div>
                    </div>

                    {/* Connecting lines */}
                    <svg className="absolute top-28 left-1/2 transform -translate-x-1/2" width="200" height="40">
                      <line x1="100" y1="0" x2="50" y2="40" stroke="#cbd5e1" strokeWidth="2"/>
                      <line x1="100" y1="0" x2="100" y2="40" stroke="#cbd5e1" strokeWidth="2"/>
                      <line x1="100" y1="0" x2="150" y2="40" stroke="#cbd5e1" strokeWidth="2"/>
                    </svg>
                  </div>
                </div>

                <BodyText className="text-gray-700 mb-6 max-w-2xl mx-auto">
                  Highlight → Instant branch → Focused conversation → Return to reading → Perfect context preserved
                </BodyText>
              </Card>
            </div>
          )}

          {/* Features Grid */}
          <div className="mt-section grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            <Card variant="learning" className="group overflow-hidden hover:shadow-branch transition-all duration-300 hover:scale-105">
              <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center mb-4 mx-auto group-hover:bg-primary-200 transition-colors">
                <span className="text-2xl">🌳</span>
              </div>
              <H3 className="mb-2">Knowledge Branching</H3>
              <BodyText variant="body-sm" color="secondary">
                Organize questions in tree structures, not messy threads
              </BodyText>
            </Card>

            <Card variant="learning" className="group overflow-hidden hover:shadow-branch transition-all duration-300 hover:scale-105">
              <div className="w-12 h-12 bg-highlight-amber-light rounded-lg flex items-center justify-center mb-4 mx-auto group-hover:bg-highlight-amber transition-colors">
                <span className="text-2xl">✨</span>
              </div>
              <H3 className="mb-2">Smart Highlighting</H3>
              <BodyText variant="body-sm" color="secondary">
                Highlight confusing text, get instant AI branches
              </BodyText>
            </Card>

            <Card variant="learning" className="group overflow-hidden hover:shadow-branch transition-all duration-300 hover:scale-105">
              <div className="w-12 h-12 bg-learning-sage-light rounded-lg flex items-center justify-center mb-4 mx-auto group-hover:bg-primary-100 transition-colors">
                <span className="text-2xl">🎯</span>
              </div>
              <H3 className="mb-2">Context Preservation</H3>
              <BodyText variant="body-sm" color="secondary">
                Never lose track of your original learning goal
              </BodyText>
            </Card>
          </div>

          {/* CTA Section */}
          <Card variant="learning" className="mt-section bg-gradient-to-r from-primary-500 to-primary-700 text-white border-primary-600">
            <H2 className="text-white mb-4">
              Ready to revolutionize your learning?
            </H2>
            <Text className="text-xl text-white/90 mb-6">
              Join the future of text-based learning today
            </Text>
            <Button variant="secondary" size="lg" className="bg-white text-primary-600 hover:bg-gray-100" asChild>
              <Link href="/auth/signin">
                Get Started Free
              </Link>
            </Button>
          </Card>
        </div>
      </main>
    </div>
  );
}
