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
              <Link href="/" className="text-xl font-bold text-gray-900">
                Cqoria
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
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium"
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
          <h1 className="text-4xl font-bold text-gray-900 sm:text-5xl">
            Welcome to Cqoria
          </h1>
          <p className="mt-4 text-xl text-gray-600">
            A modern web application with authentication
          </p>
          
          {session ? (
            <div className="mt-8 bg-green-50 border border-green-200 rounded-lg p-6">
              <h2 className="text-lg font-semibold text-green-800">
                🎉 You&apos;re logged in!
              </h2>
              <p className="mt-2 text-green-700">
                Email: {session.user?.email}
              </p>
              <p className="mt-1 text-green-700">
                User ID: {session.user?.id}
              </p>
              <div className="mt-4">
                <Link 
                  href="/dashboard"
                  className="inline-block bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-md font-medium"
                >
                  Go to Dashboard
                </Link>
              </div>
            </div>
          ) : (
            <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
              <h2 className="text-lg font-semibold text-blue-800">
                Get Started
              </h2>
              <p className="mt-2 text-blue-700">
                Sign in to access your dashboard and protected features
              </p>
              <div className="mt-4">
                <Link 
                  href="/auth/signin"
                  className="inline-block bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-md font-medium"
                >
                  Sign In with Email
                </Link>
              </div>
            </div>
          )}

          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-6">
                <h3 className="text-lg font-medium text-gray-900">Email Authentication</h3>
                <p className="mt-2 text-gray-600">
                  Secure magic link authentication without passwords
                </p>
              </div>
            </div>
            
            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-6">
                <h3 className="text-lg font-medium text-gray-900">Session Management</h3>
                <p className="mt-2 text-gray-600">
                  Automatic session handling with NextAuth.js
                </p>
              </div>
            </div>
            
            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-6">
                <h3 className="text-lg font-medium text-gray-900">Protected Routes</h3>
                <p className="mt-2 text-gray-600">
                  Route protection with middleware and authentication checks
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
