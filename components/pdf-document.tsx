'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';
import { Loader } from 'lucide-react';
import { TextSelection, HighlightPosition, Highlight } from '@/types/highlight';

// Set up PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';

interface PDFDocumentProps {
  fileUrl: string;
  currentPage: number;
  scale: number;
  onLoadSuccess: ({ numPages }: { numPages: number }) => void;
  onLoadError: (error: Error) => void;
  highlights?: Highlight[];
  onTextSelected?: (selection: TextSelection, selectionRect?: DOMRect) => void;
  highlightingEnabled?: boolean;
  onClickOutsideSelection?: () => void;
}

export default function PDFDocument({
  fileUrl,
  currentPage,
  scale,
  onLoadSuccess,
  onLoadError,
  highlights = [],
  onTextSelected,
  highlightingEnabled = false,
  onClickOutsideSelection,
}: PDFDocumentProps) {
  const [pageWidth, setPageWidth] = useState<number | undefined>(undefined);
  const pageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updatePageWidth = () => {
      if (typeof window !== 'undefined') {
        const isMobile = window.innerWidth <= 768;
        setPageWidth(isMobile ? Math.min(window.innerWidth - 32, 600) : undefined);
      }
    };

    updatePageWidth();
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', updatePageWidth);
      return () => window.removeEventListener('resize', updatePageWidth);
    }
  }, []);

  const handleLoadSuccess = ({ numPages }: { numPages: number }) => {
    onLoadSuccess({ numPages });
  };

  // Get selected text and position using native browser selection
  const getSelection = useCallback((): TextSelection | null => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || !pageRef.current) return null;

    const selectedText = selection.toString().trim();
    if (!selectedText) return null;

    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    const pageRect = pageRef.current.getBoundingClientRect();

    // Calculate position relative to PDF page
    const position: HighlightPosition = {
      x: (rect.left - pageRect.left) / scale,
      y: (rect.top - pageRect.top) / scale,
      width: rect.width / scale,
      height: rect.height / scale,
    };

    return {
      text: selectedText,
      page: currentPage,
      position,
    };
  }, [currentPage, scale]);

  // Handle selection completion using native browser events
  const handleSelectionComplete = useCallback((event: Event) => {
    if (!highlightingEnabled) return;

    // Check if the click was on our UI elements (branching icon, popover, etc.)
    const target = event.target as HTMLElement;
    if (target && (
      target.closest('.branching-icon') ||
      target.closest('[data-highlight-ui]') ||
      target.closest('.highlight-popover')
    )) {
      // Don't interfere with UI element clicks
      return;
    }

    // Small delay to ensure selection is complete
    setTimeout(() => {
      const selection = getSelection();
      if (selection && onTextSelected) {
        // Get the selection rectangle for positioning
        const windowSelection = window.getSelection();
        let selectionRect: DOMRect | undefined;

        if (windowSelection && windowSelection.rangeCount > 0) {
          selectionRect = windowSelection.getRangeAt(0).getBoundingClientRect();
        }

        onTextSelected(selection, selectionRect);
      } else if (onClickOutsideSelection) {
        // Only clear selection if clicking on PDF content area
        if (target && target.closest('[data-pdf-container]')) {
          onClickOutsideSelection();
        }
      }
    }, 100); // Small delay to ensure selection is stable
  }, [highlightingEnabled, getSelection, onTextSelected, onClickOutsideSelection]);

  // Handle clicks outside selection area
  const handleContainerClick = useCallback((event: React.MouseEvent) => {
    if (!highlightingEnabled) return;

    // Let browser handle text selection naturally
    // Only clear selection if clicking on empty area
    const target = event.target as HTMLElement;
    if (target === event.currentTarget && onClickOutsideSelection) {
      onClickOutsideSelection();
    }
  }, [highlightingEnabled, onClickOutsideSelection]);

  // Add event listeners for selection completion
  useEffect(() => {
    if (!highlightingEnabled) return;

    // Listen for selection completion on mouseup and touchend
    const handleMouseUp = (event: MouseEvent) => handleSelectionComplete(event);
    const handleTouchEnd = (event: TouchEvent) => handleSelectionComplete(event);

    document.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('touchend', handleTouchEnd);

    return () => {
      document.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('touchend', handleTouchEnd);
    };
  }, [highlightingEnabled, handleSelectionComplete]);

  // Render highlight overlays
  const renderHighlights = () => {
    if (!pageRef.current) return null;

    return highlights
      .filter(highlight => highlight.page === currentPage)
      .map((highlight, index) => (
        <div
          key={highlight._id || index}
          className="absolute pointer-events-none"
          style={{
            left: highlight.position.x * scale,
            top: highlight.position.y * scale,
            width: highlight.position.width * scale,
            height: highlight.position.height * scale,
            backgroundColor: highlight.color || '#ffff00',
            opacity: 0.3,
            borderRadius: '2px',
          }}
        />
      ));
  };

  return (
    <Document
      file={fileUrl}
      onLoadSuccess={handleLoadSuccess}
      onLoadError={onLoadError}
      loading={
        <div className="flex items-center justify-center p-8 min-h-[500px]">
          <div className="text-center">
            <Loader className="w-8 h-8 animate-spin text-blue-500 mx-auto mb-4" />
            <p className="text-gray-600">Loading PDF...</p>
          </div>
        </div>
      }
      error={
        <div className="flex items-center justify-center p-8">
          <div className="bg-red-100 text-red-700 p-4 rounded-lg">
            <p className="font-medium">Error Loading PDF</p>
            <p className="text-sm mt-1">Please check if the file exists and is accessible.</p>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        {/* Single page rendering - only render current page to prevent memory issues */}
        <div className="w-full flex justify-center">
          <div
            ref={pageRef}
            className="relative"
            onClick={handleContainerClick}
            data-pdf-container
            style={{
              cursor: highlightingEnabled ? 'text' : 'default',
              userSelect: highlightingEnabled ? 'text' : 'none',
              WebkitUserSelect: highlightingEnabled ? 'text' : 'none',
            }}
          >
            <Page
              pageNumber={currentPage}
              scale={scale}
              className="shadow-lg max-w-full h-auto"
              width={pageWidth}
              loading={
                <div className="flex items-center justify-center p-8 min-h-[400px] sm:min-h-[600px] bg-gray-100 rounded w-full max-w-full">
                  <Loader className="w-6 h-6 animate-spin text-blue-500" />
                </div>
              }
            />
            {/* Render highlight overlays */}
            {renderHighlights()}
          </div>
        </div>
      </div>
    </Document>
  );
}