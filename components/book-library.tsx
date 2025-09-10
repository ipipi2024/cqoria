'use client';

import { useState, useEffect, useCallback } from 'react';
import { Plus, Search, BookOpen, RefreshCw } from 'lucide-react';
import { BookResponse, BooksListResponse } from '@/types/book';
import BookCard from './book-card';
import BookUpload from './book-upload';

export default function BookLibrary() {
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
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <RefreshCw className="w-8 h-8 animate-spin text-blue-500 mx-auto mb-2" />
          <p className="text-gray-600">Loading your library...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center">
            <BookOpen className="w-7 h-7 mr-2 text-blue-500" />
            My Library
          </h1>
          <p className="text-gray-600 text-sm mt-1">
            {pagination.total} {pagination.total === 1 ? 'book' : 'books'} in your collection
          </p>
        </div>
        
        <button
          onClick={() => setShowUpload(true)}
          className="flex items-center px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Book
        </button>
      </div>

      {/* Search Bar */}
      {books.length > 0 && (
        <div className="relative mb-6 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search books by title or author..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
          <p>{error}</p>
          <button
            onClick={() => fetchBooks()}
            className="mt-2 text-sm underline hover:no-underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Empty State */}
      {!loading && books.length === 0 && !error && (
        <div className="text-center py-12">
          <BookOpen className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-800 mb-2">No books in your library</h3>
          <p className="text-gray-600 mb-4">Start building your digital library by uploading your first PDF.</p>
          <button
            onClick={() => setShowUpload(true)}
            className="inline-flex items-center px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
          >
            <Plus className="w-4 h-4 mr-2" />
            Upload Your First Book
          </button>
        </div>
      )}

      {/* No Search Results */}
      {!loading && books.length > 0 && filteredBooks.length === 0 && searchQuery && (
        <div className="text-center py-8">
          <Search className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <h3 className="text-lg font-medium text-gray-800 mb-2">No books found</h3>
          <p className="text-gray-600">
            No books match &quot;{searchQuery}&quot;. Try a different search term.
          </p>
        </div>
      )}

      {/* Books Grid */}
      {filteredBooks.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4 mb-8">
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
          <button
            onClick={() => fetchBooks(pagination.page - 1)}
            disabled={pagination.page === 1 || loading}
            className="px-3 py-2 text-sm border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Previous
          </button>
          
          <span className="px-3 py-2 text-sm text-gray-700">
            Page {pagination.page} of {totalPages}
          </span>
          
          <button
            onClick={() => fetchBooks(pagination.page + 1)}
            disabled={pagination.page === totalPages || loading}
            className="px-3 py-2 text-sm border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
      )}

      {/* Upload Modal */}
      {showUpload && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-800">Upload New Book</h2>
              <button
                onClick={() => setShowUpload(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <Plus className="w-5 h-5 rotate-45" />
              </button>
            </div>
            <div className="p-4">
              <BookUpload onUploadSuccess={handleUploadSuccess} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}