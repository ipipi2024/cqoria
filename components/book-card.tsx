'use client';

import { useState } from 'react';
import { BookOpen, User, Calendar, FileText, Trash2, Eye } from 'lucide-react';
import { BookResponse } from '@/types/book';
import Link from 'next/link';
import Image from 'next/image';

interface BookCardProps {
  book: BookResponse;
  onDelete?: (bookId: string) => void;
}

export default function BookCard({ book, onDelete }: BookCardProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleDelete = async () => {
    if (!onDelete) return;

    setIsDeleting(true);
    try {
      await onDelete(book.id);
    } catch (error) {
      console.error('Error deleting book:', error);
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '';
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(1)} MB`;
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200">
      {/* Book Cover/Thumbnail */}
      <div className="aspect-[3/4] bg-gradient-to-br from-blue-50 to-indigo-100 rounded-t-lg flex items-center justify-center relative overflow-hidden">
        {book.thumbnail ? (
          <Image
            src={book.thumbnail}
            alt={`${book.title} cover`}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover"
          />
        ) : (
          <div className="text-center">
            <BookOpen className="w-16 h-16 text-blue-400 mx-auto mb-2" />
            <div className="text-xs text-gray-500 px-2">
              <FileText className="w-4 h-4 mx-auto mb-1" />
              <span>{book.totalPages} pages</span>
            </div>
          </div>
        )}
        
        {/* Reading Progress Indicator */}
        {book.currentPage > 1 && (
          <div className="absolute top-2 right-2 bg-black bg-opacity-75 text-white text-xs px-2 py-1 rounded">
            {Math.round((book.currentPage / book.totalPages) * 100)}%
          </div>
        )}
      </div>

      {/* Book Information */}
      <div className="p-4">
        {/* Title */}
        <h3 className="font-semibold text-gray-800 text-sm line-clamp-2 mb-1" title={book.title}>
          {book.title}
        </h3>

        {/* Author */}
        <div className="flex items-center text-gray-600 text-xs mb-2">
          <User className="w-3 h-3 mr-1" />
          <span className="truncate" title={book.author}>
            {book.author}
          </span>
        </div>

        {/* Metadata */}
        <div className="space-y-1 text-xs text-gray-500 mb-3">
          <div className="flex items-center">
            <FileText className="w-3 h-3 mr-1" />
            <span>{book.totalPages} pages</span>
            {book.fileSize && (
              <>
                <span className="mx-1">•</span>
                <span>{formatFileSize(book.fileSize)}</span>
              </>
            )}
          </div>
          <div className="flex items-center">
            <Calendar className="w-3 h-3 mr-1" />
            <span>Added {formatDate(book.createdAt)}</span>
          </div>
          {book.currentPage > 1 && (
            <div className="text-blue-600">
              <span>Page {book.currentPage} of {book.totalPages}</span>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center space-x-2">
          <Link
            href={`/books/${book.id}`}
            className="flex-1 flex items-center justify-center px-3 py-2 bg-blue-500 text-white text-xs rounded-md hover:bg-blue-600 transition-colors"
          >
            <Eye className="w-3 h-3 mr-1" />
            {book.currentPage > 1 ? 'Continue' : 'Read'}
          </Link>
          
          <button
            onClick={() => setShowDeleteConfirm(true)}
            className="flex items-center justify-center px-3 py-2 text-gray-400 hover:text-red-500 text-xs border border-gray-200 rounded-md hover:border-red-200 transition-colors"
            disabled={isDeleting}
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>

        {/* Delete Confirmation Modal */}
        {showDeleteConfirm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white p-6 rounded-lg shadow-lg max-w-sm mx-4">
              <h4 className="text-lg font-semibold text-gray-800 mb-2">Delete Book</h4>
              <p className="text-gray-600 text-sm mb-4">
                Are you sure you want to delete &quot;{book.title}&quot;? This action cannot be undone.
              </p>
              <div className="flex space-x-2">
                <button
                  onClick={handleDelete}
                  disabled={isDeleting}
                  className="flex-1 px-4 py-2 bg-red-500 text-white text-sm rounded-md hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {isDeleting ? 'Deleting...' : 'Delete'}
                </button>
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  disabled={isDeleting}
                  className="flex-1 px-4 py-2 bg-gray-200 text-gray-800 text-sm rounded-md hover:bg-gray-300 disabled:opacity-50 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}