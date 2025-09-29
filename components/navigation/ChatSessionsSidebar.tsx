'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';
import {
  MessageCircle,
  ChevronLeft,
  ChevronRight,
  Search,
  Plus,
  Calendar,
  Trash2
} from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { BodyText, Caption } from '@/components/ui/typography';

interface ChatSession {
  id: string;
  userId: string;
  title: string;
  description?: string;
  status: string;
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

interface ChatSessionsSidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  className?: string;
}

export default function ChatSessionsSidebar({
  isOpen,
  onToggle,
  className = '',
}: ChatSessionsSidebarProps) {
  const { data: session } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [error, setError] = useState<string | null>(null);

  const currentSessionId = pathname?.includes('/chat/')
    ? pathname?.split('/chat/')[1]?.split('/')[0]
    : null;

  const fetchSessions = useCallback(async () => {
    if (!session?.user || !isOpen) return;

    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams({
        page: '1',
        limit: '50', // Get more sessions for the sidebar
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
      }
    } catch (error) {
      console.error('Error fetching chat sessions:', error);
      setError(error instanceof Error ? error.message : 'Failed to load chat sessions');
    } finally {
      setLoading(false);
    }
  }, [session?.user, isOpen]);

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
        // Refresh sessions list
        fetchSessions();
      }
    } catch (error) {
      console.error('Error creating chat session:', error);
      setError(error instanceof Error ? error.message : 'Failed to create chat session');
    }
  };

  const filteredSessions = sessions.filter(session =>
    session.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (session.description && session.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days} days ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  return (
    <>
      {/* Backdrop for mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={onToggle}
        />
      )}

      {/* Sidebar */}
      <div className={`
        fixed top-0 left-0 h-full bg-learning-cream/95 dark:bg-gray-900/95 border-r border-gray-200 dark:border-gray-700 z-50
        transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        w-80 lg:w-72 xl:w-80
        ${className}
      `}>
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700 bg-learning-cream/80 dark:bg-gray-900/80">
          <div className="flex items-center space-x-2">
            <MessageCircle className="w-5 h-5 text-primary-500 dark:text-primary-400" />
            <h2 className="font-semibold text-gray-800 dark:text-gray-200">Chat Sessions</h2>
          </div>
          <button
            onClick={onToggle}
            className="p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md transition-colors"
            aria-label="Close sidebar"
          >
            <ChevronLeft className="w-5 h-5 text-gray-500 dark:text-gray-400" />
          </button>
        </div>

        {/* New Chat Button */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-learning-cream/70 dark:bg-gray-900/70">
          <Button
            onClick={handleCreateSession}
            className="w-full justify-start"
            size="sm"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Chat
          </Button>
        </div>

        {/* Search */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-learning-cream/70 dark:bg-gray-900/70">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-gray-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search sessions..."
              className="w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-learning-cream/50 dark:bg-gray-800/50 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400"
            />
          </div>
        </div>

        {/* Sessions List */}
        <div className="flex-1 overflow-y-auto">
          {loading && sessions.length === 0 ? (
            <div className="p-4 text-center">
              <div className="animate-spin w-5 h-5 border-2 border-primary-500 border-t-transparent rounded-full mx-auto mb-2" />
              <Caption color="secondary">Loading sessions...</Caption>
            </div>
          ) : error ? (
            <div className="p-4 text-center">
              <div className="text-red-500 mb-2">
                <MessageCircle className="w-6 h-6 mx-auto mb-1" />
              </div>
              <Caption color="secondary" className="mb-2">{error}</Caption>
              <Button
                variant="ghost"
                size="sm"
                onClick={fetchSessions}
                className="text-primary-600"
              >
                Try again
              </Button>
            </div>
          ) : filteredSessions.length === 0 ? (
            <div className="p-4 text-center">
              <MessageCircle className="w-8 h-8 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
              <Caption color="secondary">
                {searchQuery ? 'No sessions found' : 'No chat sessions yet'}
              </Caption>
              {!searchQuery && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleCreateSession}
                  className="mt-2 text-primary-600"
                >
                  Start your first chat
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-1 p-2">
              {filteredSessions.map((session) => (
                <Link
                  key={session.id}
                  href={`/chat/${session.id}`}
                  className={`
                    block p-3 rounded-lg hover:bg-learning-cream/60 dark:hover:bg-gray-800/60 transition-colors cursor-pointer
                    ${currentSessionId === session.id ? 'bg-primary-50 dark:bg-primary-900/30 border border-primary-200 dark:border-primary-700' : ''}
                  `}
                  onClick={() => {
                    // Close sidebar on mobile after navigation
                    if (window.innerWidth < 1024) {
                      onToggle();
                    }
                  }}
                >
                  <div className="flex items-start justify-between mb-1">
                    <h3 className={`
                      text-sm font-medium truncate flex-1 pr-2
                      ${currentSessionId === session.id ? 'text-primary-700 dark:text-primary-300' : 'text-gray-800 dark:text-gray-200'}
                    `}>
                      {session.title}
                    </h3>
                    <span className={`
                      text-xs px-2 py-0.5 rounded-full flex-shrink-0
                      ${session.status === 'active'
                        ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300'
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
                      }
                    `}>
                      {session.status}
                    </span>
                  </div>

                  {session.description && (
                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate mb-1">
                      {session.description}
                    </p>
                  )}

                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-1 text-xs text-gray-400 dark:text-gray-500">
                      <Calendar className="w-3 h-3" />
                      <span>{formatDate(session.lastActivity)}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-learning-cream/70 dark:bg-gray-900/70">
          <Link
            href="/chat/sessions"
            className="flex items-center justify-center w-full p-2 text-sm text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-gray-100 hover:bg-learning-cream/60 dark:hover:bg-gray-800/60 rounded-md transition-colors"
          >
            View All Sessions
          </Link>
        </div>
      </div>

      {/* Toggle Button (when sidebar is closed) */}
      {!isOpen && (
        <button
          onClick={onToggle}
          className="fixed top-4 left-4 z-40 p-2 bg-learning-cream/95 dark:bg-gray-900/95 border border-gray-200 dark:border-gray-700 rounded-lg shadow-md hover:shadow-lg transition-all duration-200 hover:bg-learning-cream/80 dark:hover:bg-gray-900/80"
          aria-label="Open chat sessions"
        >
          <ChevronRight className="w-5 h-5 text-gray-600 dark:text-gray-300" />
        </button>
      )}
    </>
  );
}