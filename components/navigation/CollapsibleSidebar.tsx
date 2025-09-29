'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { ChevronLeft, ChevronRight, Menu, ChevronDown, ChevronUp, MessageCircle, Trash2, Monitor, Sun, Moon, Users } from 'lucide-react';
import { useSession, signOut } from 'next-auth/react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { BodyText } from '@/components/ui/typography';
import DeleteAccountModal from '@/components/ui/DeleteAccountModal';
import { useTheme } from '@/contexts/ThemeContext';

interface CollapsibleSidebarProps {
  children: React.ReactNode;
}

interface ChatSession {
  id: string;
  title: string;
  lastActivity: string;
  isShared?: boolean;
  isParticipant?: boolean;
  isOwner?: boolean;
}

interface ApiChatSession {
  id: string;
  title: string;
  lastActivity: string;
  userId?: string;
  description?: string;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
  isShared?: boolean;
  isParticipant?: boolean;
  isOwner?: boolean;
}

export default function CollapsibleSidebar({ children }: CollapsibleSidebarProps) {
  const { data: session } = useSession();
  const { theme, setTheme } = useTheme();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [chatHistoryExpanded, setChatHistoryExpanded] = useState(true);
  const [sharedChatsExpanded, setSharedChatsExpanded] = useState(true);
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);
  const [sharedChatSessions, setSharedChatSessions] = useState<ChatSession[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [loadingSharedSessions, setLoadingSharedSessions] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const hasFetchedSessions = useRef(false);
  const hasFetchedSharedSessions = useRef(false);

  const fetchChatSessions = useCallback(async () => {
    if (!session?.user?.email || loadingSessions || hasFetchedSessions.current) return;

    hasFetchedSessions.current = true;
    setLoadingSessions(true);
    try {
      const response = await fetch('/api/sessions?limit=10');
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setChatSessions(data.data.sessions.filter((s: ApiChatSession) => !s.isParticipant).map((s: ApiChatSession) => ({
            id: s.id,
            title: s.title,
            lastActivity: s.lastActivity,
            isShared: s.isShared,
            isOwner: s.isOwner
          })));
        }
      }
    } catch (error) {
      console.error('Error fetching chat sessions:', error);
    } finally {
      setLoadingSessions(false);
    }
  }, [session?.user?.email, loadingSessions]);

  const fetchSharedChatSessions = useCallback(async () => {
    if (!session?.user?.email || loadingSharedSessions || hasFetchedSharedSessions.current) return;

    hasFetchedSharedSessions.current = true;
    setLoadingSharedSessions(true);
    try {
      const response = await fetch('/api/sessions?limit=10&includeShared=true');
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setSharedChatSessions(data.data.sessions.filter((s: ApiChatSession) => s.isParticipant).map((s: ApiChatSession) => ({
            id: s.id,
            title: s.title,
            lastActivity: s.lastActivity,
            isShared: s.isShared,
            isParticipant: s.isParticipant,
            isOwner: s.isOwner
          })));
        }
      }
    } catch (error) {
      console.error('Error fetching shared chat sessions:', error);
    } finally {
      setLoadingSharedSessions(false);
    }
  }, [session?.user?.email, loadingSharedSessions]);

  useEffect(() => {
    if (chatHistoryExpanded && chatSessions.length === 0) {
      fetchChatSessions();
    }
  }, [chatHistoryExpanded, chatSessions.length, fetchChatSessions]);

  useEffect(() => {
    if (sharedChatsExpanded && sharedChatSessions.length === 0) {
      fetchSharedChatSessions();
    }
  }, [sharedChatsExpanded, sharedChatSessions.length, fetchSharedChatSessions]);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setUserDropdownOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleDeleteAccount = () => {
    setDeleteModalOpen(true);
    setUserDropdownOpen(false);
  };

  const confirmDeleteAccount = async () => {
    try {
      const response = await fetch('/api/auth/delete-account', {
        method: 'DELETE',
      });

      if (response.ok) {
        signOut({ callbackUrl: '/' });
      } else {
        alert('Failed to delete account. Please try again.');
      }
    } catch (error) {
      console.error('Error deleting account:', error);
      alert('Failed to delete account. Please try again.');
    }
    setDeleteModalOpen(false);
  };

  return (
    <div className="flex min-h-screen bg-learning-cream dark:bg-gray-900 transition-colors duration-300">
      {/* Collapsible Sidebar */}
      <div
        className={`fixed left-0 top-0 h-full bg-learning-cream/95 dark:bg-gray-900/95 backdrop-blur-sm border-r border-gray-200 dark:border-gray-700 transition-all duration-300 z-50 ${
          // Mobile behavior - show/hide based on isMobileOpen
          isMobileOpen ? 'block w-80' : 'hidden'
        } ${
          // Desktop behavior - always show, width based on isCollapsed
          isCollapsed ? 'lg:block lg:w-12' : 'lg:block lg:w-80'
        }`}
      >
        {/* Collapse/Expand Button - Desktop only */}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="absolute right-0 top-1/2 transform -translate-y-1/2 translate-x-1/2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-full p-2 shadow-sm hover:shadow-md transition-all duration-200 z-10 hidden lg:block"
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCollapsed ? (
            <ChevronRight className="w-4 h-4 text-gray-600 dark:text-gray-300" />
          ) : (
            <ChevronLeft className="w-4 h-4 text-gray-600 dark:text-gray-300" />
          )}
        </button>

        {/* Mobile Close Button */}
        <button
          onClick={() => setIsMobileOpen(false)}
          className="absolute right-4 top-4 lg:hidden bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-full p-2 shadow-sm hover:shadow-md transition-all duration-200"
          title="Close menu"
        >
          <ChevronLeft className="w-4 h-4 text-gray-600 dark:text-gray-300" />
        </button>

        {/* Sidebar Content */}
        <div className={`h-full overflow-hidden transition-opacity duration-300 ${isCollapsed && !isMobileOpen ? 'lg:opacity-0' : 'opacity-100'}`}>
          <div className="p-6 h-full flex flex-col pt-16 lg:pt-6">
            {/* Logo */}
            <div className="mb-8">
              <Link
                href="/"
                className="text-xl font-bold text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 transition-colors"
              >
                CQORIA
              </Link>
            </div>

            {/* Navigation Links */}
            <nav className="flex flex-col space-y-4 mb-8">
              <Link
                href="/books"
                className="text-sm text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 transition-colors py-2 px-3 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                Books
              </Link>
              <Link
                href="/chat"
                className="text-sm text-primary-600 dark:text-primary-400 font-medium transition-colors py-2 px-3 rounded-lg bg-primary-50 dark:bg-primary-900/30"
              >
                New Chat
              </Link>
              <div>
                <button
                  onClick={() => setChatHistoryExpanded(!chatHistoryExpanded)}
                  className="w-full text-left text-sm text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 transition-colors py-2 px-3 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 flex items-center justify-between"
                >
                  <span>Chat History</span>
                  {chatHistoryExpanded ? (
                    <ChevronUp className="w-3 h-3" />
                  ) : (
                    <ChevronDown className="w-3 h-3" />
                  )}
                </button>
                {chatHistoryExpanded && (
                  <div className="ml-3 mt-2 space-y-1 max-h-48 overflow-y-auto">
                    {loadingSessions ? (
                      <div className="text-xs text-gray-500 dark:text-gray-400 px-3 py-1">Loading...</div>
                    ) : chatSessions.length > 0 ? (
                      <>
                        {chatSessions.map((chatSession) => (
                          <Link
                            key={chatSession.id}
                            href={`/chat/${chatSession.id}`}
                            className="block text-xs text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 transition-colors py-1 px-3 rounded hover:bg-gray-50 dark:hover:bg-gray-800 truncate"
                            title={chatSession.title}
                          >
                            <div className="flex items-center">
                              <MessageCircle className="w-3 h-3 mr-2 flex-shrink-0" />
                              <span className="truncate">{chatSession.title}</span>
                            </div>
                          </Link>
                        ))}
                        <Link
                          href="/chat/sessions"
                          className="block text-xs text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 transition-colors py-1 px-3 rounded hover:bg-primary-50 dark:hover:bg-primary-900/30 font-medium"
                        >
                          View all sessions →
                        </Link>
                      </>
                    ) : (
                      <div className="text-xs text-gray-500 dark:text-gray-400 px-3 py-1">No chat sessions yet</div>
                    )}
                  </div>
                )}
              </div>
              <div>
                <button
                  onClick={() => setSharedChatsExpanded(!sharedChatsExpanded)}
                  className="w-full text-left text-sm text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 transition-colors py-2 px-3 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 flex items-center justify-between"
                >
                  <span className="flex items-center">
                    <Users className="w-3 h-3 mr-2" />
                    Shared Chats
                  </span>
                  {sharedChatsExpanded ? (
                    <ChevronUp className="w-3 h-3" />
                  ) : (
                    <ChevronDown className="w-3 h-3" />
                  )}
                </button>
                {sharedChatsExpanded && (
                  <div className="ml-3 mt-2 space-y-1 max-h-48 overflow-y-auto">
                    {loadingSharedSessions ? (
                      <div className="text-xs text-gray-500 dark:text-gray-400 px-3 py-1">Loading...</div>
                    ) : sharedChatSessions.length > 0 ? (
                      <>
                        {sharedChatSessions.map((sharedSession) => (
                          <Link
                            key={sharedSession.id}
                            href={`/chat/${sharedSession.id}`}
                            className="block text-xs text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 transition-colors py-1 px-3 rounded hover:bg-gray-50 dark:hover:bg-gray-800 truncate"
                            title={sharedSession.title}
                          >
                            <div className="flex items-center">
                              <Users className="w-3 h-3 mr-2 flex-shrink-0 text-blue-500 dark:text-blue-400" />
                              <span className="truncate">{sharedSession.title}</span>
                            </div>
                          </Link>
                        ))}
                        <Link
                          href="/chat/sessions?filter=shared"
                          className="block text-xs text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 transition-colors py-1 px-3 rounded hover:bg-primary-50 dark:hover:bg-primary-900/30 font-medium"
                        >
                          View all shared chats →
                        </Link>
                      </>
                    ) : (
                      <div className="text-xs text-gray-500 dark:text-gray-400 px-3 py-1">No shared chats yet</div>
                    )}
                  </div>
                )}
              </div>
            </nav>

            {/* User Section */}
            {session ? (
              <div className="mt-auto border-t border-gray-200 dark:border-gray-700 pt-4 relative" ref={dropdownRef}>
                <div className="mb-4">
                  <button
                    onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                    className="w-full flex items-center justify-between p-2 text-left hover:bg-gray-50 dark:hover:bg-gray-800 rounded-lg transition-colors"
                  >
                    <BodyText color="secondary" className="text-sm break-all flex-1">
                      {session.user?.email}
                    </BodyText>
                    <ChevronDown className={`w-4 h-4 text-gray-400 dark:text-gray-500 transition-transform ${userDropdownOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {userDropdownOpen && (
                    <div className="absolute bottom-full left-0 right-0 mb-2 bg-learning-cream/90 dark:bg-gray-800/90 border border-gray-200 dark:border-gray-600 rounded-lg shadow-lg z-50 backdrop-blur-sm">
                      {/* Theme Section */}
                      <div className="px-4 py-2 border-b border-gray-200 dark:border-gray-600">
                        <div className="text-xs text-gray-500 dark:text-gray-400 mb-2 font-medium">Theme</div>
                        <div className="space-y-1">
                          <button
                            onClick={() => setTheme('system')}
                            className={`w-full px-2 py-1.5 text-left text-sm rounded flex items-center transition-colors ${
                              theme === 'system'
                                ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                                : 'hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300'
                            }`}
                          >
                            <Monitor className="w-3 h-3 mr-2" />
                            System
                          </button>
                          <button
                            onClick={() => setTheme('light')}
                            className={`w-full px-2 py-1.5 text-left text-sm rounded flex items-center transition-colors ${
                              theme === 'light'
                                ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                                : 'hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300'
                            }`}
                          >
                            <Sun className="w-3 h-3 mr-2" />
                            Light
                          </button>
                          <button
                            onClick={() => setTheme('dark')}
                            className={`w-full px-2 py-1.5 text-left text-sm rounded flex items-center transition-colors ${
                              theme === 'dark'
                                ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                                : 'hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300'
                            }`}
                          >
                            <Moon className="w-3 h-3 mr-2" />
                            Dark
                          </button>
                        </div>
                      </div>
                      {/* Delete Account */}
                      <button
                        onClick={handleDeleteAccount}
                        className="w-full px-4 py-2 text-left text-sm text-red-600 dark:text-red-400 hover:bg-red-50/50 dark:hover:bg-red-900/20 rounded-b-lg flex items-center"
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        Delete Account
                      </button>
                    </div>
                  )}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => signOut({ callbackUrl: '/' })}
                  className="w-full border-red-300 dark:border-red-600 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 hover:border-red-400 dark:hover:border-red-500"
                >
                  Sign Out
                </Button>
              </div>
            ) : (
              <div className="mt-auto border-t border-gray-200 dark:border-gray-700 pt-4">
                <Link href="/auth/signin">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full border-primary-300 dark:border-primary-600 text-primary-700 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/20 hover:border-primary-400 dark:hover:border-primary-500"
                  >
                    Sign In
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Overlay */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Main Content Area */}
      <div className={`flex-1 transition-all duration-300 ${isCollapsed ? 'lg:ml-12' : 'lg:ml-80'}`}>
        {/* Mobile Menu Button */}
        <button
          onClick={() => setIsMobileOpen(!isMobileOpen)}
          className="fixed top-4 left-4 lg:hidden bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-full p-2 shadow-sm hover:shadow-md transition-all duration-200 z-40"
          title="Open menu"
        >
          <Menu className="w-4 h-4 text-gray-600 dark:text-gray-300" />
        </button>

        {children}
      </div>

      {/* Delete Account Modal */}
      <DeleteAccountModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDeleteAccount}
        userEmail={session?.user?.email || ''}
      />
    </div>
  );
}