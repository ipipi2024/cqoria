'use client';

import { useState } from 'react';
import { BookOpen, User, Calendar, FileText, Trash2, Eye } from 'lucide-react';
import { BookResponse } from '@/types/book';
import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { H3, Caption } from '@/components/ui/typography';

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
    <Card variant="learning" padding="none" className="overflow-hidden hover:shadow-branch transition-all duration-200 hover:scale-[1.02]">
      {/* Book Cover/Thumbnail */}
      <div className="aspect-[3/4] bg-gradient-to-br from-primary-50 to-primary-100 dark:from-primary-900/30 dark:to-primary-800/30 rounded-t-learning flex items-center justify-center relative overflow-hidden">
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
            <BookOpen className="w-16 h-16 text-primary-400 dark:text-primary-300 mx-auto mb-2" />
            <div className="text-xs text-text-muted dark:text-gray-400 px-2">
              <FileText className="w-4 h-4 mx-auto mb-1" />
              <span>{book.totalPages} pages</span>
            </div>
          </div>
        )}
        
        {/* Reading Progress Indicator */}
        {book.currentPage > 1 && (
          <div className="absolute top-2 right-2 bg-primary-600 bg-opacity-90 text-white text-xs px-2 py-1 rounded-subtle">
            {Math.round((book.currentPage / book.totalPages) * 100)}%
          </div>
        )}
      </div>

      {/* Book Information */}
      <div className="p-4">
        {/* Title */}
        <H3 className="text-ui-sm line-clamp-2 mb-1" title={book.title}>
          {book.title}
        </H3>

        {/* Author */}
        <div className="flex items-center mb-2">
          <User className="w-3 h-3 mr-1 text-text-muted dark:text-gray-400" />
          <Caption className="truncate" title={book.author} color="secondary">
            {book.author}
          </Caption>
        </div>

        {/* Metadata */}
        <div className="space-y-1 mb-3">
          <div className="flex items-center">
            <FileText className="w-3 h-3 mr-1 text-text-muted dark:text-gray-400" />
            <Caption color="muted">{book.totalPages} pages</Caption>
            {book.fileSize && (
              <>
                <Caption color="muted" className="mx-1">•</Caption>
                <Caption color="muted">{formatFileSize(book.fileSize)}</Caption>
              </>
            )}
          </div>
          <div className="flex items-center">
            <Calendar className="w-3 h-3 mr-1 text-text-muted dark:text-gray-400" />
            <Caption color="muted">Added {formatDate(book.createdAt)}</Caption>
          </div>
          {book.currentPage > 1 && (
            <Caption color="primary">
              Page {book.currentPage} of {book.totalPages}
            </Caption>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center space-x-2">
          <Button size="sm" className="flex-1" asChild>
            <Link href={`/books/${book.id}`}>
              <Eye className="w-3 h-3 mr-1" />
              {book.currentPage > 1 ? 'Continue' : 'Read'}
            </Link>
          </Button>

          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => setShowDeleteConfirm(true)}
            disabled={isDeleting}
            className="text-gray-500 dark:text-gray-400 hover:text-red-500 hover:border-red-200 dark:hover:border-red-700"
          >
            <Trash2 className="w-3 h-3" />
          </Button>
        </div>

        {/* Delete Confirmation Modal */}
        {showDeleteConfirm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <Card className="max-w-sm mx-4">
              <H3 className="mb-2">Delete Book</H3>
              <Caption color="secondary" className="mb-4">
                Are you sure you want to delete &quot;{book.title}&quot;? This action cannot be undone.
              </Caption>
              <div className="flex space-x-2">
                <Button
                  variant="destructive"
                  size="sm"
                  className="flex-1"
                  onClick={handleDelete}
                  disabled={isDeleting}
                >
                  {isDeleting ? 'Deleting...' : 'Delete'}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  className="flex-1"
                  onClick={() => setShowDeleteConfirm(false)}
                  disabled={isDeleting}
                >
                  Cancel
                </Button>
              </div>
            </Card>
          </div>
        )}
      </div>
    </Card>
  );
}