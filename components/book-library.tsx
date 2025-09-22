'use client';

import { useState, useEffect, useCallback } from 'react';
import { Plus, Search, BookOpen, RefreshCw } from 'lucide-react';
import { useSession, signOut } from 'next-auth/react';
import Link from 'next/link';
import { BookResponse, BooksListResponse } from '@/types/book';
import BookCard from './book-card';
import BookUpload from './book-upload';
import TreeLoading from './tree-loading';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { H1, H3, BodyText, Caption } from '@/components/ui/typography';

export default function BookLibrary() {
  const { data: session } = useSession();
  const [books, setBooks] = useState<BookResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showUpload, setShowUpload] = useState(false);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 12,
    total: 0,
  });

  const fetchBooks = useCallback(async (page = 1) => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams({
        page: page.toString(),
        limit: pagination.limit.toString(),
      });

      const response = await fetch(`/api/books?${params}`);
      
      if (!response.ok) {
        if (response.status === 401) {
          throw new Error('Please sign in to view your books');
        }
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch books');
      }

      const data: { success: boolean; data: BooksListResponse } = await response.json();
      
      if (data.success) {
        setBooks(data.data.books);
        setPagination({
          page: data.data.page,
          limit: data.data.limit,
          total: data.data.total,
        });
      }
    } catch (error) {
      console.error('Error fetching books:', error);
      setError(error instanceof Error ? error.message : 'Failed to load books');
    } finally {
      setLoading(false);
    }
  }, [pagination.limit]);

  const handleDeleteBook = async (bookId: string) => {
    try {
      const response = await fetch(`/api/books/${bookId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to delete book');
      }

      // Remove book from local state
      setBooks(prevBooks => prevBooks.filter(book => book.id !== bookId));
      
      // Update pagination total
      setPagination(prev => ({ ...prev, total: prev.total - 1 }));
      
    } catch (error) {
      console.error('Error deleting book:', error);
      throw error; // Re-throw to let BookCard handle the error display
    }
  };

  const handleUploadSuccess = (bookData: { data: BookResponse }) => {
    setBooks(prevBooks => [bookData.data, ...prevBooks]);
    setPagination(prev => ({ ...prev, total: prev.total + 1 }));
    setShowUpload(false);
  };

  const filteredBooks = books.filter(book =>
    book.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    book.author.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalPages = Math.ceil(pagination.total / pagination.limit);

  useEffect(() => {
    fetchBooks();
  }, [fetchBooks]);

  if (loading && books.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[500px]">
        <TreeLoading />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-learning-cream">
      {/* Header */}
      <header className="bg-learning-cream/95 backdrop-blur-sm shadow-learning border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div>
              <Link href="/" className="text-xl font-bold text-primary-600 hover:text-primary-700 transition-colors">
                CQORIA
              </Link>
            </div>

            <nav className="flex items-center space-x-4">
              <Link
                href="/books"
                className="text-sm text-primary-600 font-medium transition-colors"
              >
                Books
              </Link>
              <Link
                href="/chat"
                className="text-sm text-gray-600 hover:text-gray-900 transition-colors"
              >
                Chat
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
                    className="border-red-300 text-red-700 hover:bg-red-50 hover:border-red-400"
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
          {/* Library Header */}
          <div className="flex items-center justify-between mb-component">
        <div>
          <H1 className="flex items-center">
            <BookOpen className="w-7 h-7 mr-2 text-primary-500" />
            My Library
          </H1>
          <Caption color="secondary" className="mt-1">
            {pagination.total} {pagination.total === 1 ? 'book' : 'books'} in your collection
          </Caption>
        </div>

        <Button onClick={() => setShowUpload(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Add Book
        </Button>
      </div>

      {/* Search Bar */}
      {books.length > 0 && (
        <div className="relative mb-component max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-text-muted" />
          <input
            type="text"
            placeholder="Search books by title or author..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-learning focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all duration-200"
          />
        </div>
      )}

      {/* Error Message */}
      {error && (
        <Card variant="learning" className="bg-red-50 border-red-200 text-red-700 mb-component">
          <BodyText>{error}</BodyText>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => fetchBooks()}
            className="mt-2 text-red-600 hover:text-red-700"
          >
            Try again
          </Button>
        </Card>
      )}

      {/* Empty State */}
      {!loading && books.length === 0 && !error && (
        <div className="text-center py-section">
          <BookOpen className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <H3 className="mb-2">No books in your library</H3>
          <BodyText color="secondary" className="mb-4">Start building your digital library by uploading your first PDF.</BodyText>
          <Button onClick={() => setShowUpload(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Upload Your First Book
          </Button>
        </div>
      )}

      {/* No Search Results */}
      {!loading && books.length > 0 && filteredBooks.length === 0 && searchQuery && (
        <div className="text-center py-component">
          <Search className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <H3 className="mb-2">No books found</H3>
          <BodyText color="secondary">
            No books match &quot;{searchQuery}&quot;. Try a different search term.
          </BodyText>
        </div>
      )}

      {/* Books Grid */}
      {filteredBooks.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-component mb-component">
          {filteredBooks.map((book) => (
            <BookCard
              key={book.id}
              book={book}
              onDelete={handleDeleteBook}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && !searchQuery && (
        <div className="flex items-center justify-center space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchBooks(pagination.page - 1)}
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
            onClick={() => fetchBooks(pagination.page + 1)}
            disabled={pagination.page === totalPages || loading}
          >
            Next
          </Button>
        </div>
      )}

      {/* Upload Modal */}
      {showUpload && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <Card className="max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <H3>Upload New Book</H3>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setShowUpload(false)}
                className="text-text-muted hover:text-text-primary"
              >
                <Plus className="w-5 h-5 rotate-45" />
              </Button>
            </div>
            <div className="p-4">
              <BookUpload onUploadSuccess={handleUploadSuccess} />
            </div>
          </Card>
        </div>
      )}
        </div>
      </div>
    );
  }