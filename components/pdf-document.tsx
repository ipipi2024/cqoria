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
  onTextSelected?: (selection: TextSelection, selectionRect?: DOMRect, cursorPosition?: { x: number; y: number }) => void;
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
  const [isSelecting, setIsSelecting] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [cursorPosition, setCursorPosition] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const pageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updatePageWidth = () => {
      if (typeof window !== 'undefined') {
        const isMobile = window.innerWidth <= 768;
        setPageWidth(isMobile ? Math.min(window.innerWidth - 32, 600) : undefined);
        // Detect if this is a touch device
        setIsTouchDevice('ontouchstart' in window || navigator.maxTouchPoints > 0);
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

  // Get selected text and position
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

  // Track cursor position during selection
  const updateCursorPosition = useCallback((event: MouseEvent | TouchEvent) => {
    const clientX = 'touches' in event ? event.touches[0]?.clientX || event.changedTouches[0]?.clientX : event.clientX;
    const clientY = 'touches' in event ? event.touches[0]?.clientY || event.changedTouches[0]?.clientY : event.clientY;

    if (clientX !== undefined && clientY !== undefined) {
      setCursorPosition({ x: clientX, y: clientY });
    }
  }, []);

  // Handle text selection
  const handleMouseUp = useCallback((event: React.MouseEvent) => {
    if (!highlightingEnabled) return;

    // Update cursor position from the mouse up event
    updateCursorPosition(event.nativeEvent);

    const selection = getSelection();
    if (selection && onTextSelected) {
      // Get the selection rectangle for icon positioning
      const windowSelection = window.getSelection();
      let selectionRect: DOMRect | undefined;

      if (windowSelection && windowSelection.rangeCount > 0) {
        selectionRect = windowSelection.getRangeAt(0).getBoundingClientRect();
      }

      onTextSelected(selection, selectionRect, cursorPosition);
    } else if (onClickOutsideSelection) {
      // If no text was selected, treat this as a click outside
      onClickOutsideSelection();
    }

    setIsSelecting(false);
  }, [highlightingEnabled, getSelection, onTextSelected, onClickOutsideSelection, cursorPosition, updateCursorPosition]);

  const handleMouseDown = useCallback(() => {
    if (!highlightingEnabled) return;

    setIsSelecting(true);
  }, [highlightingEnabled]);

  const handleMouseMove = useCallback((event: React.MouseEvent) => {
    // Update cursor position during selection
    if (isSelecting) {
      updateCursorPosition(event.nativeEvent);
    }
  }, [isSelecting, updateCursorPosition]);

  // Touch event handlers for mobile devices
  const handleTouchStart = useCallback(() => {
    if (!highlightingEnabled || !isTouchDevice) return;

    setIsSelecting(true);

    // Clear any existing selection to avoid conflicts
    window.getSelection()?.removeAllRanges();
  }, [highlightingEnabled, isTouchDevice]);

  const handleTouchMove = useCallback((event: React.TouchEvent) => {
    // Update cursor position during touch selection
    if (isSelecting && event.touches.length > 0) {
      updateCursorPosition(event.nativeEvent);
    }
  }, [isSelecting, updateCursorPosition]);

  const handleTouchEnd = useCallback((event: React.TouchEvent) => {
    if (!highlightingEnabled || !isTouchDevice) return;

    // Update cursor position from the final touch position
    updateCursorPosition(event.nativeEvent);

    // For touch devices, we need to handle text selection differently
    // since the browser's default selection behavior is different
    setTimeout(() => {
      const selection = getSelection();
      if (selection && onTextSelected) {
        // Get the selection rectangle for icon positioning
        const windowSelection = window.getSelection();
        let selectionRect: DOMRect | undefined;

        if (windowSelection && windowSelection.rangeCount > 0) {
          selectionRect = windowSelection.getRangeAt(0).getBoundingClientRect();
        }

        onTextSelected(selection, selectionRect, cursorPosition);
      } else if (onClickOutsideSelection) {
        // If no text was selected, treat this as a touch outside
        onClickOutsideSelection();
      }
    }, 100); // Small delay to let the browser complete its selection

    setIsSelecting(false);
  }, [highlightingEnabled, isTouchDevice, getSelection, onTextSelected, onClickOutsideSelection, cursorPosition, updateCursorPosition]);

  // Handle selection change event for better mobile support
  const handleSelectionChange = useCallback(() => {
    if (!highlightingEnabled || !isTouchDevice || !isSelecting) return;

    const selection = window.getSelection();
    if (selection && !selection.isCollapsed && onTextSelected) {
      const textSelection = getSelection();
      if (textSelection) {
        // Delay to avoid conflicts with touch events
        setTimeout(() => {
          let selectionRect: DOMRect | undefined;
          if (selection.rangeCount > 0) {
            selectionRect = selection.getRangeAt(0).getBoundingClientRect();
          }
          onTextSelected(textSelection, selectionRect, cursorPosition);
        }, 50);
      }
    }
  }, [highlightingEnabled, isTouchDevice, isSelecting, getSelection, onTextSelected, cursorPosition]);

  // Add selection change listener for mobile devices
  useEffect(() => {
    if (isTouchDevice && highlightingEnabled) {
      document.addEventListener('selectionchange', handleSelectionChange);
      return () => document.removeEventListener('selectionchange', handleSelectionChange);
    }
  }, [isTouchDevice, highlightingEnabled, handleSelectionChange]);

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
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            style={{
              cursor: highlightingEnabled ? 'text' : 'default',
              touchAction: highlightingEnabled ? 'manipulation' : 'auto',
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