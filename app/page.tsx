'use client';

import { useSession, signOut } from 'next-auth/react';
import Link from 'next/link';

export default function Home() {
  const { data: session, status } = useSession();

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div>
              <Link href="/" className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                CQORIA
              </Link>
            </div>
            
            <nav className="flex items-center space-x-4">
              {session ? (
                <div className="flex items-center space-x-4">
                  <span className="text-gray-700">
                    Welcome, {session.user?.email}
                  </span>
                  <Link 
                    href="/dashboard"
                    className="bg-blue-100 hover:bg-blue-200 text-blue-800 px-3 py-2 rounded-md text-sm font-medium"
                  >
                    Dashboard
                  </Link>
                  <button
                    onClick={() => signOut({ callbackUrl: '/' })}
                    className="bg-red-100 hover:bg-red-200 text-red-800 px-3 py-2 rounded-md text-sm font-medium"
                  >
                    Sign Out
                  </button>
                </div>
              ) : (
                <Link
                  href="/auth/signin"
                  className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-6 py-2 rounded-full text-sm font-medium transition-all duration-200 hover:scale-105 shadow-lg"
                >
                  Sign In
                </Link>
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
            <h1 className="text-5xl font-bold text-gray-900 sm:text-6xl bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              CQORIA
            </h1>
            <p className="mt-4 text-2xl text-gray-600 font-light">
              Stop drowning in browser tabs
            </p>
            <p className="mt-2 text-xl text-gray-500">
              Learn systematically with AI-powered branched conversations
            </p>
          </div>

          {session ? (
            <div className="mt-8 bg-green-50 border border-green-200 rounded-lg p-6 animate-slide-up">
              <h2 className="text-lg font-semibold text-green-800">
                🎉 You&apos;re logged in!
              </h2>
              <p className="mt-2 text-green-700">
                Email: {session.user?.email}
              </p>
              <div className="mt-4">
                <Link
                  href="/dashboard"
                  className="inline-block bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-md font-medium transition-all duration-200 hover:scale-105"
                >
                  Go to Dashboard
                </Link>
              </div>
            </div>
          ) : (
            <div className="mt-12 space-y-16">
              {/* Problem Illustration */}
              <div className="relative bg-gradient-to-br from-red-50 to-orange-50 rounded-2xl p-8 animate-slide-up">
                <div className="absolute top-4 right-4 text-4xl animate-bounce">😵‍💫</div>
                <h2 className="text-2xl font-bold text-gray-800 mb-6">
                  The Learning Bottleneck
                </h2>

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

                <p className="text-gray-700 mb-6 max-w-2xl mx-auto">
                  You&apos;re reading → You get confused → You open a new tab → AI explains → You get more confused → Another tab → Context lost → Learning derailed
                </p>

                <Link
                  href="/auth/signin"
                  className="inline-block bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-8 py-4 rounded-full font-medium transition-all duration-200 hover:scale-105 shadow-lg"
                >
                  Try CQORIA - It&apos;s Free
                </Link>
              </div>

              {/* Solution Preview */}
              <div className="bg-gradient-to-br from-blue-50 to-green-50 rounded-2xl p-8 animate-slide-up">
                <h2 className="text-2xl font-bold text-gray-800 mb-6">
                  The CQORIA Way
                </h2>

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

                <p className="text-gray-700 mb-6 max-w-2xl mx-auto">
                  Highlight → Instant branch → Focused conversation → Return to reading → Perfect context preserved
                </p>
              </div>
            </div>
          )}

          {/* Features Grid */}
          <div className="mt-16 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            <div className="group bg-white overflow-hidden shadow-lg rounded-xl hover:shadow-2xl transition-all duration-300 hover:scale-105">
              <div className="p-6">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4 mx-auto group-hover:bg-blue-200 transition-colors">
                  <span className="text-2xl">🌳</span>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Knowledge Branching</h3>
                <p className="text-gray-600 text-sm">
                  Organize questions in tree structures, not messy threads
                </p>
              </div>
            </div>

            <div className="group bg-white overflow-hidden shadow-lg rounded-xl hover:shadow-2xl transition-all duration-300 hover:scale-105">
              <div className="p-6">
                <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center mb-4 mx-auto group-hover:bg-yellow-200 transition-colors">
                  <span className="text-2xl">✨</span>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Smart Highlighting</h3>
                <p className="text-gray-600 text-sm">
                  Highlight confusing text, get instant AI branches
                </p>
              </div>
            </div>

            <div className="group bg-white overflow-hidden shadow-lg rounded-xl hover:shadow-2xl transition-all duration-300 hover:scale-105">
              <div className="p-6">
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-4 mx-auto group-hover:bg-green-200 transition-colors">
                  <span className="text-2xl">🎯</span>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Context Preservation</h3>
                <p className="text-gray-600 text-sm">
                  Never lose track of your original learning goal
                </p>
              </div>
            </div>
          </div>

          {/* CTA Section */}
          <div className="mt-16 bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl p-8 text-white">
            <h2 className="text-3xl font-bold mb-4">
              Ready to revolutionize your learning?
            </h2>
            <p className="text-xl opacity-90 mb-6">
              Join the future of text-based learning today
            </p>
            <Link
              href="/auth/signin"
              className="inline-block bg-white text-blue-600 px-8 py-4 rounded-full font-semibold text-lg hover:bg-gray-100 transition-all duration-200 hover:scale-105 shadow-lg"
            >
              Get Started Free
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
