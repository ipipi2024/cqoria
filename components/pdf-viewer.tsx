'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import dynamic from 'next/dynamic';
import { 
  ArrowLeft,
  Loader,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut 
} from 'lucide-react';
import Link from 'next/link';
import { BookResponse } from '@/types/book';

// Dynamically import the entire PDF viewer component to avoid SSR issues
const PDFDocument = dynamic(
  () => import('./pdf-document').then(mod => ({ default: mod.default })),
  { 
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center p-8 min-h-[500px]">
        <div className="text-center">
          <Loader className="w-8 h-8 animate-spin text-blue-500 mx-auto mb-4" />
          <p className="text-gray-600">Loading PDF...</p>
        </div>
      </div>
    )
  }
);

interface PDFViewerProps {
  book: BookResponse;
  onPageChange?: (page: number) => void;
}

export default function PDFViewer({ book, onPageChange }: PDFViewerProps) {
  const [currentPage, setCurrentPage] = useState<number>(book.currentPage || 1);
  const [numPages, setNumPages] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [scale, setScale] = useState<number>(1.0);

  // Refs for touch/swipe handling
  const touchStartX = useRef<number>(0);
  const touchStartY = useRef<number>(0);
  const containerRef = useRef<HTMLDivElement>(null);

  // Debug component initialization
  useEffect(() => {
    console.log('PDFViewer initialized with:', { 
      bookId: book.id,
      fileUrl: book.fileUrl,
      fileType: book.fileType,
      currentPage: book.currentPage
    });
  }, [book.id, book.fileUrl, book.fileType, book.currentPage]);

  // Save reading progress
  const saveProgress = useCallback(async (page: number) => {
    try {
      await fetch(`/api/books/${book.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          currentPage: page,
          lastReadPosition: {
            page,
            scrollTop: 0,
            timestamp: new Date(),
          },
        }),
      });
    } catch (error) {
      console.error('Error saving progress:', error);
    }
  }, [book.id]);

  // Handle document load success
  const onDocumentLoadSuccess = ({ numPages }: { numPages: number }) => {
    console.log('PDF loaded successfully:', { numPages, fileUrl: book.fileUrl });
    setNumPages(numPages);
    setError(null);
  };

  // Handle document load error
  const onDocumentLoadError = (error: Error) => {
    console.error('PDF loading error:', error, 'File URL:', book.fileUrl);
    setError(`Failed to load PDF: ${error.message}. Please check if the file exists and is accessible.`);
  };

  // Handle page change
  const goToPage = useCallback((page: number) => {
    if (page >= 1 && page <= (numPages || 1)) {
      setCurrentPage(page);
      onPageChange?.(page);
      saveProgress(page);
    }
  }, [numPages, onPageChange, saveProgress]);

  // Navigation functions
  const goToPrevPage = useCallback(() => goToPage(currentPage - 1), [goToPage, currentPage]);
  const goToNextPage = useCallback(() => goToPage(currentPage + 1), [goToPage, currentPage]);

  // Zoom functions
  const zoomIn = useCallback(() => setScale(prev => Math.min(prev + 0.25, 3.0)), []);
  const zoomOut = useCallback(() => setScale(prev => Math.max(prev - 0.25, 0.5)), []);

  // Touch/Swipe handlers
  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    touchStartX.current = touch.clientX;
    touchStartY.current = touch.clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const touch = e.changedTouches[0];
    const touchEndX = touch.clientX;
    const touchEndY = touch.clientY;

    const deltaX = touchStartX.current - touchEndX;
    const deltaY = touchStartY.current - touchEndY;

    // Only trigger swipe if horizontal movement is greater than vertical
    if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 50) {
      if (deltaX > 0) {
        // Swipe left - next page
        goToNextPage();
      } else {
        // Swipe right - previous page
        goToPrevPage();
      }
    }
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Only handle navigation if no input element is focused
      if (document.activeElement?.tagName === 'INPUT' ||
          document.activeElement?.tagName === 'TEXTAREA') {
        return;
      }

      switch (e.key) {
        case 'ArrowLeft':
        case 'PageUp':
          e.preventDefault();
          goToPrevPage();
          break;
        case 'ArrowRight':
        case 'PageDown':
        case ' ': // Spacebar
          e.preventDefault();
          goToNextPage();
          break;
        case 'Home':
          e.preventDefault();
          goToPage(1);
          break;
        case 'End':
          e.preventDefault();
          if (numPages) goToPage(numPages);
          break;
        case '=':
        case '+':
          e.preventDefault();
          zoomIn();
          break;
        case '-':
        case '_':
          e.preventDefault();
          zoomOut();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [goToPrevPage, goToNextPage, goToPage, numPages, zoomIn, zoomOut]);

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center max-w-md mx-auto p-6">
          <div className="bg-red-100 text-red-700 p-4 rounded-lg mb-4">
            <p className="font-medium">Error Loading PDF</p>
            <p className="text-sm mt-1">{error}</p>
          </div>
          <Link
            href="/books"
            className="inline-flex items-center px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Library
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-4 py-3">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          <div className="flex items-center space-x-2 sm:space-x-4">
            <Link
              href="/books"
              className="flex items-center text-gray-600 hover:text-gray-800"
            >
              <ArrowLeft className="w-4 h-4 mr-1" />
              <span className="hidden sm:inline">Library</span>
            </Link>
            <div className="border-l border-gray-300 pl-2 sm:pl-4">
              <h1 className="font-semibold text-gray-800 truncate max-w-[150px] sm:max-w-md" title={book.title}>
                {book.title}
              </h1>
              <p className="text-xs sm:text-sm text-gray-600 truncate max-w-[150px] sm:max-w-md">{book.author}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="bg-white border-b border-gray-200 px-2 sm:px-4 py-2">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          <div className="flex items-center space-x-2 sm:space-x-4">
            <button
              onClick={goToPrevPage}
              disabled={currentPage <= 1}
              className="flex items-center px-2 sm:px-3 py-1 text-xs sm:text-sm bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed rounded"
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              <span className="hidden sm:inline">Previous</span>
            </button>
            <span className="text-xs sm:text-sm text-gray-600 whitespace-nowrap">
              {currentPage}/{numPages || '?'}
            </span>
            <button
              onClick={goToNextPage}
              disabled={currentPage >= (numPages || 1)}
              className="flex items-center px-2 sm:px-3 py-1 text-xs sm:text-sm bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed rounded"
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="w-4 h-4 ml-1" />
            </button>
          </div>

          <div className="flex items-center space-x-1 sm:space-x-2">
            <button
              onClick={zoomOut}
              className="p-1 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-xs sm:text-sm text-gray-600 min-w-[3rem] text-center">{Math.round(scale * 100)}%</span>
            <button
              onClick={zoomIn}
              className="p-1 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="mt-2 text-center">
          <p className="text-xs text-gray-500 sm:hidden">
            Swipe left/right to navigate • Pinch to zoom
          </p>
          <p className="text-xs text-gray-500 hidden sm:block">
            Use arrow keys, Page Up/Down, or spacebar to navigate • +/- keys to zoom
          </p>
        </div>
      </div>

      {/* PDF Container */}
      <div
        ref={containerRef}
        className="pdf-container h-[calc(100vh-200px)] sm:h-[calc(100vh-180px)] overflow-auto bg-gray-100"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        style={{ touchAction: 'pan-y' }}
      >
        <div className="flex justify-center p-2 sm:p-4 min-h-full">
          <div className="w-full max-w-4xl">
            <PDFDocument
              fileUrl={`/api/pdf/${book.id}`}
              currentPage={currentPage}
              scale={scale}
              onLoadSuccess={onDocumentLoadSuccess}
              onLoadError={onDocumentLoadError}
            />
          </div>
        </div>
      </div>
    </div>
  );
}