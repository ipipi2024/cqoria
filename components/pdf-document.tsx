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
  const [isIpadDevice, setIsIpadDevice] = useState(false);
  const [cursorPosition, setCursorPosition] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [currentSelection, setCurrentSelection] = useState<TextSelection | null>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const selectionUpdateRef = useRef<number | null>(null);

  useEffect(() => {
    const updatePageWidth = () => {
      if (typeof window !== 'undefined') {
        const isMobile = window.innerWidth <= 768;
        setPageWidth(isMobile ? Math.min(window.innerWidth - 32, 600) : undefined);
        // Detect if this is a touch device - specifically check for iPad
        const isIpad = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
        setIsIpadDevice(isIpad);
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

  // Track cursor position during selection with smooth updates
  const updateCursorPosition = useCallback((event: MouseEvent | TouchEvent) => {
    const clientX = 'touches' in event ? event.touches[0]?.clientX || event.changedTouches[0]?.clientX : event.clientX;
    const clientY = 'touches' in event ? event.touches[0]?.clientY || event.changedTouches[0]?.clientY : event.clientY;

    if (clientX !== undefined && clientY !== undefined) {
      // Cancel any pending updates
      if (selectionUpdateRef.current) {
        cancelAnimationFrame(selectionUpdateRef.current);
      }

      // Schedule smooth cursor position update
      selectionUpdateRef.current = requestAnimationFrame(() => {
        setCursorPosition({ x: clientX, y: clientY });
      });
    }
  }, []);

  // Real-time selection tracking
  const updateCurrentSelection = useCallback(() => {
    if (!highlightingEnabled || !pageRef.current) return;

    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) {
      setCurrentSelection(null);
      return;
    }

    const selectedText = selection.toString().trim();
    if (!selectedText) {
      setCurrentSelection(null);
      return;
    }

    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    const pageRect = pageRef.current.getBoundingClientRect();

    // Calculate position relative to PDF page with improved precision
    const position: HighlightPosition = {
      x: Math.round((rect.left - pageRect.left) / scale * 100) / 100,
      y: Math.round((rect.top - pageRect.top) / scale * 100) / 100,
      width: Math.round(rect.width / scale * 100) / 100,
      height: Math.round(rect.height / scale * 100) / 100,
    };

    const textSelection: TextSelection = {
      text: selectedText,
      page: currentPage,
      position,
    };

    setCurrentSelection(textSelection);
  }, [highlightingEnabled, currentPage, scale]);

  // Handle text selection completion
  const handleMouseUp = useCallback((event: React.MouseEvent) => {
    if (!highlightingEnabled) return;

    // Update cursor position from the mouse up event
    updateCursorPosition(event.nativeEvent);

    // Use current selection state for immediate response
    const selection = currentSelection || getSelection();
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
  }, [highlightingEnabled, currentSelection, getSelection, onTextSelected, onClickOutsideSelection, cursorPosition, updateCursorPosition]);

  const handleMouseDown = useCallback(() => {
    if (!highlightingEnabled) return;

    setIsSelecting(true);
  }, [highlightingEnabled]);

  const handleMouseMove = useCallback((event: React.MouseEvent) => {
    // Always update cursor position during movement for smooth tracking
    updateCursorPosition(event.nativeEvent);
  }, [updateCursorPosition]);

  // Touch event handlers for mobile devices
  const handleTouchStart = useCallback(() => {
    if (!highlightingEnabled || !isTouchDevice) return;

    setIsSelecting(true);

    // For iPad, don't clear selection as it interferes with native text selection
    if (!isIpadDevice) {
      window.getSelection()?.removeAllRanges();
    }
  }, [highlightingEnabled, isTouchDevice, isIpadDevice]);

  const handleTouchMove = useCallback((event: React.TouchEvent) => {
    // Always update cursor position during touch movement for smooth tracking
    if (event.touches.length > 0) {
      updateCursorPosition(event.nativeEvent);
    }
  }, [updateCursorPosition]);

  const handleTouchEnd = useCallback((event: React.TouchEvent) => {
    if (!highlightingEnabled || !isTouchDevice) return;

    // Update cursor position from the final touch position
    updateCursorPosition(event.nativeEvent);

    // For iPad, use a longer delay to allow native text selection to complete
    const delay = isIpadDevice ? 300 : 100;

    // For touch devices, use current selection state for immediate response
    setTimeout(() => {
      const selection = currentSelection || getSelection();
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
    }, delay);

    setIsSelecting(false);
  }, [highlightingEnabled, isTouchDevice, isIpadDevice, currentSelection, getSelection, onTextSelected, onClickOutsideSelection, cursorPosition, updateCursorPosition]);

  // Universal selection change handler for real-time tracking
  const handleSelectionChange = useCallback(() => {
    if (!highlightingEnabled) return;

    // Update current selection in real-time
    updateCurrentSelection();

    // For touch devices during active selection, also trigger the callback
    if (isTouchDevice && isSelecting) {
      const selection = window.getSelection();
      if (selection && !selection.isCollapsed && onTextSelected && currentSelection) {
        // Delay to avoid conflicts with touch events
        setTimeout(() => {
          let selectionRect: DOMRect | undefined;
          if (selection.rangeCount > 0) {
            selectionRect = selection.getRangeAt(0).getBoundingClientRect();
          }
          onTextSelected(currentSelection, selectionRect, cursorPosition);
        }, 50);
      }
    }
  }, [highlightingEnabled, isTouchDevice, isSelecting, updateCurrentSelection, onTextSelected, currentSelection, cursorPosition]);

  // Add universal selection change listener for real-time tracking
  useEffect(() => {
    if (highlightingEnabled) {
      document.addEventListener('selectionchange', handleSelectionChange);
      return () => document.removeEventListener('selectionchange', handleSelectionChange);
    }
  }, [highlightingEnabled, handleSelectionChange]);

  // Cleanup animation frames on unmount
  useEffect(() => {
    return () => {
      if (selectionUpdateRef.current) {
        cancelAnimationFrame(selectionUpdateRef.current);
      }
    };
  }, []);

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
              touchAction: highlightingEnabled && !isIpadDevice ? 'manipulation' : 'auto',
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