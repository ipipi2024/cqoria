'use client';

import { useState, useEffect, useCallback } from 'react';
import { Plus, Search, MessageCircle, RefreshCw, Users, Crown, User } from 'lucide-react';
import { useSession, signOut } from 'next-auth/react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import TreeLoading from './tree-loading';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { H1, H3, BodyText, Caption } from '@/components/ui/typography';

interface ChatSession {
  id: string;
  userId: string;
  title: string;
  description?: string;
  status: string;
  isShared?: boolean;
  isParticipant?: boolean;
  isOwner?: boolean;
  shareSettings?: unknown;
  lastActivity: string;
  createdAt: string;
  updatedAt: string;
}

interface ChatSessionsResponse {
  sessions: ChatSession[];
  total: number;
  page: number;
  limit: number;
}

export default function ChatLibrary() {
  const { data: session } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [includeShared, setIncludeShared] = useState(true);
  const [showOnlyShared, setShowOnlyShared] = useState(false);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 12,
    total: 0,
  });

  // Check URL parameter to determine if showing only shared chats
  useEffect(() => {
    const filter = searchParams?.get('filter');
    if (filter === 'shared') {
      setShowOnlyShared(true);
      setIncludeShared(true);
    }
  }, [searchParams]);

  const fetchSessions = useCallback(async (page = 1) => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams({
        page: page.toString(),
        limit: pagination.limit.toString(),
        includeShared: includeShared.toString(),
      });

      const response = await fetch(`/api/sessions?${params}`);

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error('Please sign in to view your chat sessions');
        }
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch chat sessions');
      }

      const data: { success: boolean; data: ChatSessionsResponse } = await response.json();

      if (data.success) {
        setSessions(data.data.sessions);
        setPagination({
          page: data.data.page,
          limit: data.data.limit,
          total: data.data.total,
        });
      }
    } catch (error) {
      console.error('Error fetching chat sessions:', error);
      setError(error instanceof Error ? error.message : 'Failed to load chat sessions');
    } finally {
      setLoading(false);
    }
  }, [pagination.limit, includeShared]);

  const handleCreateSession = async () => {
    try {
      const response = await fetch('/api/sessions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: 'New Chat Session',
          description: '',
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create chat session');
      }

      const data = await response.json();

      if (data.success) {
        // Navigate to the new session
        router.push(`/chat/${data.data.id}`);
      }
    } catch (error) {
      console.error('Error creating chat session:', error);
      setError(error instanceof Error ? error.message : 'Failed to create chat session');
    }
  };

  const handleDeleteSession = async (sessionId: string) => {
    try {
      const response = await fetch(`/api/sessions/${sessionId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to delete session');
      }

      // Remove session from local state
      setSessions(prevSessions => prevSessions.filter(session => session.id !== sessionId));

      // Update pagination total
      setPagination(prev => ({ ...prev, total: prev.total - 1 }));

    } catch (error) {
      console.error('Error deleting session:', error);
      throw error;
    }
  };

  const filteredSessions = sessions.filter(session => {
    const matchesSearch = session.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (session.description && session.description.toLowerCase().includes(searchQuery.toLowerCase()));

    if (showOnlyShared) {
      return matchesSearch && session.isParticipant;
    }

    return matchesSearch;
  });

  const totalPages = Math.ceil(pagination.total / pagination.limit);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  if (loading && sessions.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[500px]">
        <TreeLoading />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-learning-cream dark:bg-gray-900 transition-colors duration-300">
      {/* Header */}
      <header className="bg-learning-cream/95 dark:bg-gray-800/95 backdrop-blur-sm shadow-learning border-b border-gray-200 dark:border-gray-700 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div>
              <Link href="/" className="text-xl font-bold text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 transition-colors">
                CQORIA
              </Link>
            </div>

            <nav className="flex items-center space-x-4">
              <Link
                href="/books"
                className="text-sm text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
              >
                Books
              </Link>
              <Link
                href="/chat"
                className="text-sm text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
              >
                New Chat
              </Link>
              <Link
                href="/chat/sessions"
                className="text-sm text-primary-600 dark:text-primary-400 font-medium transition-colors"
              >
                Chat History
              </Link>
              {session && (
                <div className="flex items-center space-x-4">
                  <BodyText color="secondary" className="hidden sm:block">
                    {session.user?.email}
                  </BodyText>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => signOut({ callbackUrl: '/' })}
                    className="border-red-300 dark:border-red-600 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 hover:border-red-400 dark:hover:border-red-500"
                  >
                    Sign Out
                  </Button>
                </div>
              )}
            </nav>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-component">
        {/* Chat Library Header */}
        <div className="flex items-center justify-between mb-component">
          <div>
            <H1 className="flex items-center">
              {showOnlyShared ? (
                <>
                  <Users className="w-7 h-7 mr-2 text-blue-500 dark:text-blue-400" />
                  Shared Chat Sessions
                </>
              ) : (
                <>
                  <MessageCircle className="w-7 h-7 mr-2 text-primary-500 dark:text-primary-400" />
                  Chat Sessions
                </>
              )}
            </H1>
            <Caption color="secondary" className="mt-1">
              {showOnlyShared
                ? `${filteredSessions.length} shared ${filteredSessions.length === 1 ? 'session' : 'sessions'}`
                : `${pagination.total} ${pagination.total === 1 ? 'session' : 'sessions'} in your collection`
              }
            </Caption>
          </div>

          <div className="flex items-center space-x-3">
            {showOnlyShared && (
              <Link href="/chat/sessions">
                <Button variant="outline">
                  <MessageCircle className="w-4 h-4 mr-2" />
                  All Sessions
                </Button>
              </Link>
            )}
            <Link href="/chat">
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                New Chat
              </Button>
            </Link>
          </div>
        </div>

        {/* Search and Filter Bar */}
        {sessions.length > 0 && (
          <div className="flex flex-col sm:flex-row gap-4 mb-component">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-text-muted dark:text-gray-400" />
              <input
                type="text"
                placeholder="Search sessions by title or description..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-learning focus:outline-none focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-primary-500 dark:focus:border-primary-400 transition-all duration-200 placeholder:text-gray-500 dark:placeholder:text-gray-400"
              />
            </div>

            <label className="flex items-center space-x-2 whitespace-nowrap">
              <input
                type="checkbox"
                checked={includeShared}
                onChange={(e) => setIncludeShared(e.target.checked)}
                className="rounded border-gray-300 dark:border-gray-600 text-primary-600 dark:text-primary-400 focus:ring-primary-500 dark:focus:ring-primary-400 dark:bg-gray-700"
              />
              <Caption>Include shared sessions</Caption>
            </label>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <Card variant="learning" className="bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 mb-component">
            <BodyText className="text-red-700 dark:text-red-300">{error}</BodyText>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => fetchSessions()}
              className="mt-2 text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300"
            >
              Try again
            </Button>
          </Card>
        )}

        {/* Empty State */}
        {!loading && sessions.length === 0 && !error && (
          <div className="text-center py-section">
            {showOnlyShared ? (
              <>
                <Users className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                <H3 className="mb-2">No shared chat sessions</H3>
                <BodyText color="secondary" className="mb-4">
                  You haven&apos;t been invited to any shared chat sessions yet.
                </BodyText>
                <Link href="/chat/sessions">
                  <Button variant="outline">
                    <MessageCircle className="w-4 h-4 mr-2" />
                    View All Sessions
                  </Button>
                </Link>
              </>
            ) : (
              <>
                <MessageCircle className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                <H3 className="mb-2">No chat sessions yet</H3>
                <BodyText color="secondary" className="mb-4">Start a conversation with AI to begin exploring ideas and getting answers.</BodyText>
                <Link href="/chat">
                  <Button>
                    <Plus className="w-4 h-4 mr-2" />
                    Start Your First Chat
                  </Button>
                </Link>
              </>
            )}
          </div>
        )}

        {/* No Search Results */}
        {!loading && sessions.length > 0 && filteredSessions.length === 0 && searchQuery && (
          <div className="text-center py-component">
            <Search className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
            <H3 className="mb-2">No sessions found</H3>
            <BodyText color="secondary">
              No sessions match &quot;{searchQuery}&quot;. Try a different search term.
            </BodyText>
          </div>
        )}

        {/* Sessions Grid */}
        {filteredSessions.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-component mb-component">
            {filteredSessions.map((session) => (
              <Card key={session.id} variant="learning" className="hover:shadow-md transition-shadow cursor-pointer">
                <Link href={`/chat/${session.id}`} className="block p-4">
                  <div className="flex items-start justify-between mb-2">
                    <H3 className="flex-1 truncate pr-2">{session.title}</H3>
                    <div className="flex items-center space-x-1 flex-shrink-0">
                      {session.isShared && (
                        <Users className="w-4 h-4 text-blue-500 dark:text-blue-400" />
                      )}
                      <MessageCircle className="w-5 h-5 text-primary-500 dark:text-primary-400" />
                    </div>
                  </div>
                  {session.description && (
                    <BodyText color="secondary" className="mb-3 line-clamp-2">
                      {session.description}
                    </BodyText>
                  )}

                  {/* Sharing status */}
                  {session.isShared && (
                    <div className="mb-2 flex items-center space-x-2">
                      <div className="flex items-center space-x-1">
                        {session.isOwner ? (
                          <Crown className="w-3 h-3 text-yellow-600 dark:text-yellow-500" />
                        ) : (
                          <User className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                        )}
                        <Caption className="text-blue-700 dark:text-blue-400">
                          {session.isOwner ? 'Shared by you' : 'Shared session'}
                        </Caption>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                    <span>Last activity: {new Date(session.lastActivity).toLocaleDateString()}</span>
                    <div className="flex items-center space-x-2">
                      {session.isShared && (
                        <span className="px-2 py-1 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300">
                          Shared
                        </span>
                      )}
                      <span className={`px-2 py-1 rounded-full ${
                        session.status === 'active' ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300' : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300'
                      }`}>
                        {session.status}
                      </span>
                    </div>
                  </div>
                </Link>
              </Card>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && !searchQuery && (
          <div className="flex items-center justify-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchSessions(pagination.page - 1)}
              disabled={pagination.page === 1 || loading}
            >
              Previous
            </Button>

            <Caption className="px-3 py-2" color="secondary">
              Page {pagination.page} of {totalPages}
            </Caption>

            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchSessions(pagination.page + 1)}
              disabled={pagination.page === totalPages || loading}
            >
              Next
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}