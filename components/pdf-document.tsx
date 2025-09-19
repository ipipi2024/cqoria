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
  onClickOutsideSelection,
}: PDFDocumentProps) {
  const [pageWidth, setPageWidth] = useState<number | undefined>(undefined);
  const [adjustedHighlights, setAdjustedHighlights] = useState<Highlight[]>(highlights);
  const pageRef = useRef<HTMLDivElement>(null);
  const previousScale = useRef<number>(scale);
  const previousPageWidth = useRef<number | undefined>(pageWidth);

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
      // Add orientation change listener for mobile devices
      window.addEventListener('orientationchange', () => {
        // Delay to allow viewport to settle after orientation change
        setTimeout(updatePageWidth, 150);
      });
      return () => {
        window.removeEventListener('resize', updatePageWidth);
        window.removeEventListener('orientationchange', updatePageWidth);
      };
    }
  }, []);

  // Recalculate highlight positions when page layout changes
  useEffect(() => {
    if (highlights.length === 0) {
      setAdjustedHighlights([]);
      return;
    }

    // Force recalculation if page width changed (orientation change)
    const pageWidthChanged = previousPageWidth.current !== pageWidth;

    if (pageWidthChanged && pageRef.current) {
      // Wait for page to stabilize after orientation change
      const timer = setTimeout(() => {
        const pageElement = pageRef.current?.querySelector('.react-pdf__Page');
        if (pageElement) {

          // Recalculate highlights based on new page dimensions
          const recalculatedHighlights = highlights.map(highlight => {
            // If we stored relative positions, we could recalculate here
            // For now, just mark for re-render
            return {
              ...highlight,
              // Force re-render by creating new object reference
              position: { ...highlight.position }
            };
          });

          setAdjustedHighlights(recalculatedHighlights);
        }
      }, 300);

      return () => clearTimeout(timer);
    } else {
      setAdjustedHighlights(highlights);
    }

    previousScale.current = scale;
    previousPageWidth.current = pageWidth;
  }, [highlights, scale, pageWidth]);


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

    // Find the actual PDF page element
    const pageElement = pageRef.current.querySelector('.react-pdf__Page');
    if (!pageElement) return null;

    const pageRect = pageElement.getBoundingClientRect();

    // Calculate position relative to the actual PDF page dimensions, not the container
    // Store as percentages of page dimensions to maintain position across scale changes
    const position: HighlightPosition = {
      x: (rect.left - pageRect.left) / pageRect.width * 100, // Store as percentage
      y: (rect.top - pageRect.top) / pageRect.height * 100, // Store as percentage
      width: rect.width / pageRect.width * 100, // Store as percentage
      height: rect.height / pageRect.height * 100, // Store as percentage
    };

    return {
      text: selectedText,
      page: currentPage,
      position,
    };
  }, [currentPage]);

  // Handle selection completion using native browser events
  const handleSelectionComplete = useCallback((event: Event) => {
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
  }, [getSelection, onTextSelected, onClickOutsideSelection]);

  // Handle clicks outside selection area
  const handleContainerClick = useCallback((event: React.MouseEvent) => {
    // Let browser handle text selection naturally
    // Only clear selection if clicking on empty area
    const target = event.target as HTMLElement;
    if (target === event.currentTarget && onClickOutsideSelection) {
      onClickOutsideSelection();
    }
  }, [onClickOutsideSelection]);

  // Add event listeners for selection completion
  useEffect(() => {
    // Listen for selection completion on mouseup only (touchend handled by PDFViewer)
    const handleMouseUp = (event: MouseEvent) => handleSelectionComplete(event);

    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [handleSelectionComplete]);

  // Render highlight overlays
  const renderHighlights = () => {
    if (!pageRef.current) return null;

    const pageElement = pageRef.current.querySelector('.react-pdf__Page');
    if (!pageElement) return null;

    const pageRect = pageElement.getBoundingClientRect();
    const containerRect = pageRef.current.getBoundingClientRect();

    return adjustedHighlights
      .filter(highlight => highlight.page === currentPage)
      .map((highlight, index) => {
        // Check if positions are stored as percentages (new format) or pixels (old format)
        // Percentage-based positions will be between 0-100, pixel positions are usually much larger
        const isPercentageBased = highlight.position.x <= 100 && highlight.position.y <= 100 &&
                                  highlight.position.width <= 100 && highlight.position.height <= 100;

        let left, top, width, height;

        if (isPercentageBased) {
          // Convert percentage-based positions to current pixel coordinates
          left = (highlight.position.x / 100) * pageRect.width;
          top = (highlight.position.y / 100) * pageRect.height;
          width = (highlight.position.width / 100) * pageRect.width;
          height = (highlight.position.height / 100) * pageRect.height;
        } else {
          // Legacy pixel-based positions (scaled by current scale)
          left = highlight.position.x * scale;
          top = highlight.position.y * scale;
          width = highlight.position.width * scale;
          height = highlight.position.height * scale;
        }

        return (
          <div
            key={highlight._id || index}
            className="absolute pointer-events-none transition-all duration-300 ease-in-out"
            style={{
              left: left + (pageRect.left - containerRect.left),
              top: top + (pageRect.top - containerRect.top),
              width,
              height,
              backgroundColor: highlight.color || '#ffff00',
              opacity: 0.3,
              borderRadius: '2px',
            }}
          />
        );
      });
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
              cursor: 'text',
              userSelect: 'text',
              WebkitUserSelect: 'text',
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