'use client';

import { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight, Menu, ChevronDown, ChevronUp, BookOpen } from 'lucide-react';
import { useSession, signOut } from 'next-auth/react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { BodyText } from '@/components/ui/typography';

interface CollapsibleSidebarWithBooksProps {
  children: React.ReactNode;
}

interface Book {
  id: string;
  title: string;
  author: string;
}

interface ApiBook {
  id: string;
  title: string;
  author: string;
  userId?: string;
  description?: string;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
}

export default function CollapsibleSidebarWithBooks({ children }: CollapsibleSidebarWithBooksProps) {
  const { data: session } = useSession();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [booksListExpanded, setBooksListExpanded] = useState(false);
  const [books, setBooks] = useState<Book[]>([]);
  const [loadingBooks, setLoadingBooks] = useState(false);

  const fetchBooks = useCallback(async () => {
    if (!session?.user?.email || loadingBooks) return;

    setLoadingBooks(true);
    try {
      const response = await fetch('/api/books?limit=5');
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setBooks(data.data.books.map((book: ApiBook) => ({
            id: book.id,
            title: book.title,
            author: book.author
          })));
        }
      }
    } catch (error) {
      console.error('Error fetching books:', error);
    } finally {
      setLoadingBooks(false);
    }
  }, [session?.user?.email, loadingBooks]);

  useEffect(() => {
    if (booksListExpanded && books.length === 0) {
      fetchBooks();
    }
  }, [booksListExpanded, books.length, fetchBooks]);

  return (
    <div className="flex min-h-screen bg-learning-cream">
      {/* Collapsible Sidebar */}
      <div
        className={`fixed left-0 top-0 h-full bg-learning-cream/95 backdrop-blur-sm border-r border-gray-200 transition-all duration-300 z-50 ${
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
          className="absolute right-0 top-1/2 transform -translate-y-1/2 translate-x-1/2 bg-white border border-gray-200 rounded-full p-2 shadow-sm hover:shadow-md transition-all duration-200 z-10 hidden lg:block"
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCollapsed ? (
            <ChevronRight className="w-4 h-4 text-gray-600" />
          ) : (
            <ChevronLeft className="w-4 h-4 text-gray-600" />
          )}
        </button>

        {/* Mobile Close Button */}
        <button
          onClick={() => setIsMobileOpen(false)}
          className="absolute right-4 top-4 lg:hidden bg-white border border-gray-200 rounded-full p-2 shadow-sm hover:shadow-md transition-all duration-200"
          title="Close menu"
        >
          <ChevronLeft className="w-4 h-4 text-gray-600" />
        </button>

        {/* Sidebar Content */}
        <div className={`h-full overflow-hidden transition-opacity duration-300 ${isCollapsed && !isMobileOpen ? 'lg:opacity-0' : 'opacity-100'}`}>
          <div className="p-6 h-full flex flex-col pt-16 lg:pt-6">
            {/* Logo */}
            <div className="mb-8">
              <Link
                href="/"
                className="text-xl font-bold text-primary-600 hover:text-primary-700 transition-colors"
              >
                CQORIA
              </Link>
            </div>

            {/* Navigation Links */}
            <nav className="flex flex-col space-y-4 mb-8">
              <Link
                href="/books"
                className="text-sm text-primary-600 font-medium transition-colors py-2 px-3 rounded-lg bg-primary-50"
              >
                Upload Books
              </Link>
              <Link
                href="/chat"
                className="text-sm text-gray-600 hover:text-gray-900 transition-colors py-2 px-3 rounded-lg hover:bg-gray-100"
              >
                Chat
              </Link>
              <div>
                <button
                  onClick={() => setBooksListExpanded(!booksListExpanded)}
                  className="w-full text-left text-sm text-gray-600 hover:text-gray-900 transition-colors py-2 px-3 rounded-lg hover:bg-gray-100 flex items-center justify-between"
                >
                  <span>Recent Books</span>
                  {booksListExpanded ? (
                    <ChevronUp className="w-3 h-3" />
                  ) : (
                    <ChevronDown className="w-3 h-3" />
                  )}
                </button>
                {booksListExpanded && (
                  <div className="ml-3 mt-2 space-y-1 max-h-48 overflow-y-auto">
                    {loadingBooks ? (
                      <div className="text-xs text-gray-500 px-3 py-1">Loading...</div>
                    ) : books.length > 0 ? (
                      <>
                        {books.map((book) => (
                          <Link
                            key={book.id}
                            href={`/books/${book.id}`}
                            className="block text-xs text-gray-600 hover:text-gray-900 transition-colors py-1 px-3 rounded hover:bg-gray-50 truncate"
                            title={`${book.title} by ${book.author}`}
                          >
                            <div className="flex items-center">
                              <BookOpen className="w-3 h-3 mr-2 flex-shrink-0" />
                              <span className="truncate">{book.title}</span>
                            </div>
                          </Link>
                        ))}
                        <Link
                          href="/books"
                          className="block text-xs text-primary-600 hover:text-primary-700 transition-colors py-1 px-3 rounded hover:bg-primary-50 font-medium"
                        >
                          View all books →
                        </Link>
                      </>
                    ) : (
                      <div className="text-xs text-gray-500 px-3 py-1">No books uploaded yet</div>
                    )}
                  </div>
                )}
              </div>
            </nav>

            {/* User Section */}
            {session && (
              <div className="mt-auto border-t border-gray-200 pt-4">
                <div className="mb-4">
                  <BodyText color="secondary" className="text-sm break-all">
                    {session.user?.email}
                  </BodyText>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => signOut({ callbackUrl: '/' })}
                  className="w-full border-red-300 text-red-700 hover:bg-red-50 hover:border-red-400"
                >
                  Sign Out
                </Button>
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
          className="fixed top-4 left-4 lg:hidden bg-white border border-gray-200 rounded-full p-2 shadow-sm hover:shadow-md transition-all duration-200 z-40"
          title="Open menu"
        >
          <Menu className="w-4 h-4 text-gray-600" />
        </button>

        {children}
      </div>
    </div>
  );
}