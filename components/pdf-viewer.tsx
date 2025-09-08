'use client';

import { useState, useEffect } from 'react';
import { Viewer, Worker } from '@react-pdf-viewer/core';
import { defaultLayoutPlugin } from '@react-pdf-viewer/default-layout';
import '@react-pdf-viewer/core/lib/styles/index.css';
import '@react-pdf-viewer/default-layout/lib/styles/index.css';
import { 
  ArrowLeft,
  Loader 
} from 'lucide-react';
import Link from 'next/link';
import { BookResponse } from '@/types/book';

interface PDFViewerProps {
  book: BookResponse;
  onPageChange?: (page: number) => void;
}

export default function PDFViewer({ book, onPageChange }: PDFViewerProps) {
  const [currentPage, setCurrentPage] = useState<number>(book.currentPage || 1);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Create default layout plugin with custom toolbar
  const defaultLayoutPluginInstance = defaultLayoutPlugin({
    sidebarTabs: (defaultTabs) => [
      defaultTabs[0], // Thumbnail tab
      defaultTabs[1], // Bookmark tab
    ],
  });

  // Debug component initialization
  useEffect(() => {
    console.log('PDFViewer initialized with:', { 
      bookId: book.id,
      fileUrl: book.fileUrl,
      fileType: book.fileType,
      currentPage: book.currentPage
    });
  }, []);

  // Save reading progress
  const saveProgress = async (page: number) => {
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
  };

  // Handle page change
  const handlePageChange = (e: any) => {
    const newPage = e.currentPage + 1; // react-pdf-viewer uses 0-based indexing
    setCurrentPage(newPage);
    onPageChange?.(newPage);
    saveProgress(newPage);
  };

  // Handle document load success
  const handleDocumentLoad = (e: any) => {
    console.log('PDF loaded successfully:', { numPages: e.doc.numPages, fileUrl: book.fileUrl });
    setIsLoading(false);
    setError(null);
  };

  // Handle document load error
  const handleDocumentLoadError = (error: any) => {
    console.error('PDF loading error:', error, 'File URL:', book.fileUrl);
    setError(`Failed to load PDF: ${error.message}. Please check if the file exists and is accessible.`);
    setIsLoading(false);
  };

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
          <div className="flex items-center space-x-4">
            <Link
              href="/books"
              className="flex items-center text-gray-600 hover:text-gray-800"
            >
              <ArrowLeft className="w-4 h-4 mr-1" />
              Library
            </Link>
            <div className="border-l border-gray-300 pl-4">
              <h1 className="font-semibold text-gray-800 truncate max-w-md" title={book.title}>
                {book.title}
              </h1>
              <p className="text-sm text-gray-600">{book.author}</p>
            </div>
          </div>
        </div>
      </div>

      {/* PDF Container */}
      <div className="pdf-container h-[calc(100vh-80px)]">
        <Worker workerUrl={`https://unpkg.com/pdfjs-dist@3.0.279/build/pdf.worker.min.js`}>
          <Viewer
            fileUrl={`/api/pdf/${book.id}`}
            plugins={[defaultLayoutPluginInstance]}
            onDocumentLoad={handleDocumentLoad}
            onPageChange={handlePageChange}
            defaultScale={1.0}
            initialPage={currentPage - 1} // Convert to 0-based indexing
            onDocumentLoadError={handleDocumentLoadError}
            renderError={(error) => (
              <div className="flex items-center justify-center p-8">
                <div className="bg-red-100 text-red-700 p-4 rounded-lg">
                  <p className="font-medium">Error Loading PDF</p>
                  <p className="text-sm mt-1">{error.message}</p>
                </div>
              </div>
            )}
            renderLoader={(percentages) => (
              <div className="flex items-center justify-center p-8 min-h-[500px]">
                <div className="text-center">
                  <Loader className="w-8 h-8 animate-spin text-blue-500 mx-auto mb-4" />
                  <p className="text-gray-600">
                    Loading PDF... {Math.round(percentages * 100)}%
                  </p>
                </div>
              </div>
            )}
          />
        </Worker>
      </div>

      {/* Progress Indicator */}
      <div className="fixed bottom-4 right-4 bg-black bg-opacity-75 text-white text-xs px-3 py-2 rounded-lg">
        Page {currentPage}
      </div>
    </div>
  );
}