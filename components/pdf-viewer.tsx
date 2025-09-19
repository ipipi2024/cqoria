'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import dynamic from 'next/dynamic';
import {
  ArrowLeft,
  Loader,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  GitBranch,
  PanelRightOpen,
  PanelRightClose
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BookResponse } from '@/types/book';
import { TextSelection, Highlight } from '@/types/highlight';
import HighlightPopover from './highlighting/HighlightPopover';
import BranchingIcon from './highlighting/BranchingIcon';
import QuickBranchAccess from './navigation/QuickBranchAccess';
import BranchTree from './navigation/BranchTree';
import { buildBranchTree, QueryBranchData } from '@/lib/utils/branch-tree';
import { Button } from '@/components/ui/button';
import { H1, BodyText, Caption } from '@/components/ui/typography';
import BranchCreationSkeleton from '@/components/ui/BranchCreationSkeleton';

// Dynamically import the entire PDF viewer component to avoid SSR issues
const PDFDocument = dynamic(
  () => import('./pdf-document').then(mod => ({ default: mod.default })),
  { 
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center p-8 min-h-[500px]">
        <div className="text-center">
          <Loader className="w-8 h-8 animate-spin text-primary-500 mx-auto mb-4" />
          <BodyText color="secondary">Loading PDF...</BodyText>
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
  const router = useRouter();

  // Helper function to get stored view state
  const getStoredViewState = () => {
    if (typeof window === 'undefined') return { scale: 1.0, scrollTop: 0 };

    try {
      const stored = sessionStorage.getItem(`book-view-${book.id}`);
      if (stored) {
        const parsed = JSON.parse(stored);
        return {
          scale: parsed.scale || 1.0,
          scrollTop: parsed.scrollTop || 0
        };
      }
    } catch (error) {
      console.warn('Error reading stored view state:', error);
    }
    return { scale: 1.0, scrollTop: 0 };
  };

  // Initialize state with stored values
  const initialViewState = getStoredViewState();
  const [currentPage, setCurrentPage] = useState<number>(book.currentPage || 1);
  const [numPages, setNumPages] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [scale, setScale] = useState<number>(initialViewState.scale);
  const [highlights, setHighlights] = useState<Highlight[]>(
    (book.highlights || []).map(h => ({
      ...h,
      _id: h.id,
      color: h.color || '#ffff00'
    }))
  );
  const [branches, setBranches] = useState<QueryBranchData[]>([]);
  const [selectedText, setSelectedText] = useState<TextSelection | null>(null);
  const [showHighlightPopover, setShowHighlightPopover] = useState<boolean>(false);
  const [showBranchingIcon, setShowBranchingIcon] = useState<boolean>(false);
  const [iconPosition, setIconPosition] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isCreatingBranch, setIsCreatingBranch] = useState<boolean>(false);
  const [sidebarVisible, setSidebarVisible] = useState<boolean>(true);
  const [pageInputValue, setPageInputValue] = useState<string>(currentPage.toString());
  const [isEditingPage, setIsEditingPage] = useState<boolean>(false);
  const pageInputRef = useRef<HTMLInputElement>(null);

  // Refs for touch/swipe handling and pinch zoom
  const touchStartX = useRef<number>(0);
  const touchStartY = useRef<number>(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const initialDistance = useRef<number>(0);
  const initialScale = useRef<number>(1);
  const isPinching = useRef<boolean>(false);
  const isTextSelecting = useRef<boolean>(false);
  const longPressTimer = useRef<NodeJS.Timeout | null>(null);
  const hasActiveSelection = useRef<boolean>(false);
  const hasRestoredState = useRef<boolean>(false);

  // Helper function to save view state
  const saveViewState = useCallback(() => {
    if (typeof window === 'undefined' || !containerRef.current) return;

    try {
      const viewState = {
        scale,
        scrollTop: containerRef.current.scrollTop,
        timestamp: Date.now()
      };
      sessionStorage.setItem(`book-view-${book.id}`, JSON.stringify(viewState));
    } catch (error) {
      console.warn('Error saving view state:', error);
    }
  }, [book.id, scale]);

  // Throttled version for scroll events
  const scrollSaveTimeout = useRef<NodeJS.Timeout | null>(null);
  const saveViewStateThrottled = useCallback(() => {
    // Use a timeout to throttle saves during scrolling
    if (!containerRef.current) return;

    if (scrollSaveTimeout.current) {
      clearTimeout(scrollSaveTimeout.current);
    }
    scrollSaveTimeout.current = setTimeout(saveViewState, 200);
  }, [saveViewState]);

  // Helper function to restore scroll position
  const restoreScrollPosition = useCallback(() => {
    if (typeof window === 'undefined' || !containerRef.current) return;

    const stored = getStoredViewState();
    // Only restore scroll position if we're on the same page
    const currentPageFromUrl = book.currentPage || 1;

    if (stored.scrollTop > 0 && currentPage === currentPageFromUrl) {
      // Wait for PDF to be fully rendered at the correct scale
      // Use multiple checks to ensure proper restoration
      let attempts = 0;
      const maxAttempts = 15; // Increased for mobile
      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

      const tryRestore = () => {
        attempts++;
        if (containerRef.current && attempts <= maxAttempts) {
          // Check if content is actually rendered by looking for PDF elements
          const pdfContent = containerRef.current.querySelector('[data-pdf-container]');
          if (pdfContent) {
            // For mobile, use requestAnimationFrame to ensure DOM is ready
            if (isMobile) {
              requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                  if (containerRef.current) {
                    containerRef.current.scrollTop = stored.scrollTop;
                  }
                });
              });
            } else {
              containerRef.current.scrollTop = stored.scrollTop;
            }
          } else if (attempts < maxAttempts) {
            // Content not ready yet, try again with longer delay on mobile
            setTimeout(tryRestore, isMobile ? 150 : 100);
          }
        }
      };

      // Start restoration attempts with longer initial delay on mobile
      setTimeout(tryRestore, isMobile ? 400 : 200);
    } else {
      // If we're on a different page or coming from navigation, start from top
      if (containerRef.current) {
        containerRef.current.scrollTop = 0;
      }
    }
  }, [currentPage, book.currentPage]);

  // Debug component initialization
  // Load branches for the book
  const loadBranches = useCallback(async () => {
    try {
      const response = await fetch(`/api/books/${book.id}/branches`);
      if (response.ok) {
        const data = await response.json();
        const branchData: QueryBranchData[] = data.branches.map((branch: { id: string; title: string; status: string; createdAt: string; updatedAt: string; chatHistory: Array<{ role: string; content: string; timestamp: string; savedToBook?: boolean }> }) => ({
          ...branch,
          createdAt: new Date(branch.createdAt),
          updatedAt: new Date(branch.updatedAt),
          chatHistory: branch.chatHistory.map((msg: { role: string; content: string; timestamp: string; savedToBook?: boolean }) => ({
            ...msg,
            timestamp: new Date(msg.timestamp),
          })),
        }));
        setBranches(branchData);
      }
    } catch (error) {
      console.error('Error loading branches:', error);
    }
  }, [book.id]);

  useEffect(() => {
    console.log('PDFViewer initialized with:', {
      bookId: book.id,
      fileUrl: book.fileUrl,
      fileType: book.fileType,
      currentPage: book.currentPage
    });
    loadBranches();

    // Handle orientation changes on mobile - optimized for speed
    const handleOrientationChange = () => {
      // Immediately clear active selections without delay
      handleClearSelection();

      // Clear browser text selection immediately
      if (window.getSelection) {
        const selection = window.getSelection();
        if (selection) {
          selection.removeAllRanges();
        }
      }

      // No need to force re-render - percentage-based positioning handles it automatically
    };

    // Save view state before leaving page
    const handleBeforeUnload = () => {
      saveViewState();
    };

    window.addEventListener('orientationchange', handleOrientationChange);
    window.addEventListener('beforeunload', handleBeforeUnload);

    // Clean up timers on unmount
    return () => {
      if (longPressTimer.current) {
        clearTimeout(longPressTimer.current);
        longPressTimer.current = null;
      }
      if (scrollSaveTimeout.current) {
        clearTimeout(scrollSaveTimeout.current);
        scrollSaveTimeout.current = null;
      }
      // Save state when component unmounts (e.g., navigating to branch)
      saveViewState();
      window.removeEventListener('orientationchange', handleOrientationChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [book.id, book.fileUrl, book.fileType, book.currentPage, loadBranches, saveViewState]);

  // Restore scroll position after PDF loads and scale is applied (only once)
  useEffect(() => {
    if (numPages && scale > 0 && !hasRestoredState.current) {
      hasRestoredState.current = true;
      // Add extra delay to ensure scale is fully applied to DOM
      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      setTimeout(() => {
        restoreScrollPosition();
      }, isMobile ? 800 : 500); // Longer delay for mobile
    }
  }, [numPages, scale, restoreScrollPosition]);

  // Handle text selection
  const handleTextSelected = (selection: TextSelection, selectionRect?: DOMRect) => {
    setSelectedText(selection);

    if (selectionRect) {
      // Position the icon near the selection rectangle
      setIconPosition({
        x: selectionRect.right + 8,
        y: selectionRect.top - 16
      });
    } else {
      // Fallback to center of page if no selection rect
      setIconPosition({
        x: window.innerWidth / 2,
        y: window.innerHeight / 2
      });
    }

    setShowBranchingIcon(true);
    setShowHighlightPopover(false); // Ensure popover is hidden
  };

  // Handle question selection from popover
  const handleQuestionSelect = async (question: string) => {
    if (!selectedText) return;

    setIsCreatingBranch(true);
    setShowHighlightPopover(false); // Close popover immediately

    try {
      // Create highlight
      const highlightResponse = await fetch(`/api/books/${book.id}/highlights`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          page: selectedText.page,
          text: selectedText.text,
          position: selectedText.position,
          color: '#ffff00',
        }),
      });

      if (!highlightResponse.ok) {
        throw new Error('Failed to create highlight');
      }

      const highlightData = await highlightResponse.json();

      // Create branch
      const branchResponse = await fetch(`/api/books/${book.id}/branches`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          bookId: book.id,
          highlightId: highlightData.highlight._id,
          question,
          title: question.slice(0, 50) + (question.length > 50 ? '...' : ''),
        }),
      });

      if (!branchResponse.ok) {
        throw new Error('Failed to create branch');
      }

      const branchData = await branchResponse.json();

      // Update local state
      setHighlights(prev => [...prev, {
        ...highlightData.highlight,
        createdAt: new Date(highlightData.highlight.createdAt),
      }]);

      // Navigate to the new branch
      router.push(`/books/${book.id}/branch/${branchData.branch._id}`);
    } catch (error) {
      console.error('Error creating highlight and branch:', error);
    } finally {
      setIsCreatingBranch(false);
      setSelectedText(null);
    }
  };

  // Handle branching icon click
  const handleBranchingIconClick = () => {
    setShowBranchingIcon(false);
    setShowHighlightPopover(true);
  };

  // Handle clicking outside the icon or making new selection
  const handleClearSelection = () => {
    setShowBranchingIcon(false);
    setShowHighlightPopover(false);
    setSelectedText(null);
    hasActiveSelection.current = false;
  };


  // Toggle sidebar visibility
  const toggleSidebar = () => {
    setSidebarVisible(!sidebarVisible);
  };

  // Handle branch selection
  const handleBranchSelect = (branchId: string) => {
    router.push(`/books/${book.id}/branch/${branchId}`);
  };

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
      setPageInputValue(page.toString());
      onPageChange?.(page);
      saveProgress(page);

      // Scroll to top when changing pages
      if (containerRef.current) {
        containerRef.current.scrollTop = 0;
      }
    }
  }, [numPages, onPageChange, saveProgress]);

  // Navigation functions
  const goToPrevPage = useCallback(() => goToPage(currentPage - 1), [goToPage, currentPage]);
  const goToNextPage = useCallback(() => goToPage(currentPage + 1), [goToPage, currentPage]);

  // Page input functions
  const handlePageInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPageInputValue(e.target.value);
  };

  const handlePageInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handlePageInputSubmit();
    } else if (e.key === 'Escape') {
      setIsEditingPage(false);
      setPageInputValue(currentPage.toString());
    }
  };

  const handlePageInputSubmit = () => {
    const pageNum = parseInt(pageInputValue);
    if (!isNaN(pageNum) && pageNum >= 1 && pageNum <= (numPages || 1)) {
      goToPage(pageNum);
    } else {
      setPageInputValue(currentPage.toString());
    }
    setIsEditingPage(false);
  };

  const handlePageInputBlur = () => {
    handlePageInputSubmit();
  };

  const handlePageDisplayClick = () => {
    setIsEditingPage(true);
    setTimeout(() => {
      if (pageInputRef.current) {
        pageInputRef.current.focus();
        pageInputRef.current.select();
      }
    }, 0);
  };

  // Zoom functions with state saving
  const zoomIn = useCallback(() => {
    setScale(prev => {
      const newScale = Math.min(prev + 0.25, 3.0);
      // Save state after zoom change
      setTimeout(saveViewState, 50);
      return newScale;
    });
  }, [saveViewState]);

  const zoomOut = useCallback(() => {
    setScale(prev => {
      const newScale = Math.max(prev - 0.25, 0.5);
      // Save state after zoom change
      setTimeout(saveViewState, 50);
      return newScale;
    });
  }, [saveViewState]);

  const setZoomScale = useCallback((newScale: number) => {
    const finalScale = Math.min(Math.max(newScale, 0.5), 3.0);
    setScale(finalScale);
    // Save state after zoom change
    setTimeout(saveViewState, 50);
  }, [saveViewState]);

  // Helper function to calculate distance between two touch points
  const getDistance = (touch1: React.Touch, touch2: React.Touch) => {
    const dx = touch1.clientX - touch2.clientX;
    const dy = touch1.clientY - touch2.clientY;
    return Math.sqrt(dx * dx + dy * dy);
  };

  // Touch/Swipe handlers with pinch zoom support
  const handleTouchStart = (e: React.TouchEvent) => {
    // Clear any existing long press timer
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }

    if (e.touches.length === 2) {
      // Two finger touch - prepare for pinch zoom
      const touch1 = e.touches[0];
      const touch2 = e.touches[1];
      initialDistance.current = getDistance(touch1, touch2);
      initialScale.current = scale;
      isPinching.current = true;
      isTextSelecting.current = false;

      // Prevent default zoom behavior
      e.preventDefault();
    } else if (e.touches.length === 1) {
      // Single finger touch - only store coordinates, don't assume intent
      const touch = e.touches[0];
      touchStartX.current = touch.clientX;
      touchStartY.current = touch.clientY;
      isPinching.current = false;

      // Don't immediately assume text selection - let browser handle it
      // Only set up long press detection for potential text selection
      const target = e.target as HTMLElement;
      const isOnTextLayer = target.closest('.react-pdf__Page__textContent') ||
                           target.closest('[data-pdf-container]');

      if (isOnTextLayer && !hasActiveSelection.current) {
        // Start long press timer - genuine text selection usually involves long press
        longPressTimer.current = setTimeout(() => {
          isTextSelecting.current = true;
        }, 300); // 300ms for long press detection
      }
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    // Clear long press timer on any movement - user is not long pressing
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }

    if (e.touches.length === 2 && isPinching.current) {
      // Handle pinch zoom
      const touch1 = e.touches[0];
      const touch2 = e.touches[1];
      const currentDistance = getDistance(touch1, touch2);

      if (initialDistance.current > 0) {
        const scaleChange = currentDistance / initialDistance.current;
        const newScale = initialScale.current * scaleChange;
        setZoomScale(newScale);
      }

      // Prevent default zoom behavior
      e.preventDefault();
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    // Clear long press timer
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }

    if (isPinching.current) {
      // End of pinch gesture
      isPinching.current = false;
      initialDistance.current = 0;
      return;
    }

    // Handle single touch swipe for page navigation
    if (e.changedTouches.length === 1) {
      const touch = e.changedTouches[0];
      const touchEndX = touch.clientX;
      const touchEndY = touch.clientY;

      const deltaX = touchStartX.current - touchEndX;
      const deltaY = touchStartY.current - touchEndY;

      // Check if text selection is active - if so, completely ignore swipe gestures
      const selection = window.getSelection();
      const hasTextSelection = selection && !selection.isCollapsed;

      // Only trigger swipe if:
      // 1. NO active text selection (most important check)
      // 2. NOT in text selecting mode
      // 3. Horizontal movement is greater than vertical
      // 4. Movement is significant (> 50px)
      if (!hasTextSelection &&
          !isTextSelecting.current &&
          Math.abs(deltaX) > Math.abs(deltaY) &&
          Math.abs(deltaX) > 50) {
        if (deltaX > 0) {
          // Swipe left - next page
          goToNextPage();
        } else {
          // Swipe right - previous page
          goToPrevPage();
        }
      }
    }

    // Handle text selection detection after touch ends
    // Single timeout that handles both selection detection and state cleanup
    setTimeout(() => {
      // Check if we have a valid text selection
      const selection = window.getSelection();
      if (selection && !selection.isCollapsed && selection.rangeCount > 0) {
        const selectedText = selection.toString().trim();
        if (selectedText) {
          // Set active selection state
          hasActiveSelection.current = true;

          // Get selection rectangle for positioning
          const range = selection.getRangeAt(0);
          const selectionRect = range.getBoundingClientRect();

          // Use containerRef instead of querySelector for more reliable element access
          const pdfPageElement = containerRef.current?.querySelector('[data-pdf-container]');
          if (pdfPageElement) {
            const pageRect = pdfPageElement.getBoundingClientRect();

            // Calculate position relative to PDF page as percentages for orientation independence
            const position = {
              x: (selectionRect.left - pageRect.left) / pageRect.width * 100,
              y: (selectionRect.top - pageRect.top) / pageRect.height * 100,
              width: selectionRect.width / pageRect.width * 100,
              height: selectionRect.height / pageRect.height * 100,
            };

            // Create selection data
            const textSelection = {
              text: selectedText,
              page: currentPage,
              position,
            };

            // Call handleTextSelected directly
            handleTextSelected(textSelection, selectionRect);
          }
        }
      } else {
        // No selection found - clear selection state
        hasActiveSelection.current = false;
      }

      // Always reset text selecting state after processing
      isTextSelecting.current = false;
    }, 300); // Increased delay to ensure all processing is complete
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Only handle navigation if no input element is focused
      if (document.activeElement?.tagName === 'INPUT' ||
          document.activeElement?.tagName === 'TEXTAREA' ||
          isEditingPage) {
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
  }, [goToPrevPage, goToNextPage, goToPage, numPages, zoomIn, zoomOut, isEditingPage]);

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-learning-cream">
        <div className="text-center max-w-md mx-auto p-6">
          <div className="bg-red-50 text-red-700 p-4 rounded-learning mb-4 border border-red-200">
            <BodyText className="font-medium">Error Loading PDF</BodyText>
            <Caption className="mt-1">{error}</Caption>
          </div>
          <Button asChild>
            <Link href="/books">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Library
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Global branch creation loading state */}
      {isCreatingBranch && (
        <BranchCreationSkeleton message="Creating branch from highlight..." />
      )}

      <div className="min-h-screen bg-learning-cream">
      {/* Consolidated Header */}
      <div className="reading-header">
        <div className="flex items-center justify-between max-w-7xl mx-auto py-3">
          {/* Left section: Back + Book info */}
          <div className="flex items-center space-x-2 min-w-0 flex-1">
            <Button variant="ghost" size="icon-sm" asChild>
              <Link href="/books" title="Back to Library">
                <ArrowLeft className="w-4 h-4" />
              </Link>
            </Button>

            <div className="border-l border-gray-300 pl-2 md:pl-4 min-w-0 flex-1">
              <H1 className="portrait:hidden landscape:block sm:block font-semibold text-gray-800 truncate max-w-[120px] sm:max-w-[200px] lg:max-w-md text-base lg:text-lg" title={book.title}>
                {book.title}
              </H1>
              <Caption color="secondary" className="portrait:hidden landscape:block sm:block truncate max-w-[120px] sm:max-w-[200px] lg:max-w-md">{book.author}</Caption>
            </div>
          </div>

          {/* Right section: Navigation + Tools + Zoom */}
          <div className="flex items-center space-x-1 sm:space-x-2">
            {/* Navigation controls */}
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={goToPrevPage}
              disabled={currentPage <= 1}
              title="Previous page"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <div className="text-gray-600 text-xs sm:text-sm min-w-[2.5rem] sm:min-w-[3rem] text-center">
              {isEditingPage ? (
                <input
                  ref={pageInputRef}
                  type="text"
                  value={pageInputValue}
                  onChange={handlePageInputChange}
                  onKeyDown={handlePageInputKeyDown}
                  onBlur={handlePageInputBlur}
                  className="bg-transparent border-b border-gray-400 text-center w-8 text-xs sm:text-sm focus:outline-none focus:border-blue-500"
                  style={{ fontSize: 'inherit' }}
                />
              ) : (
                <span
                  onClick={handlePageDisplayClick}
                  className="cursor-pointer hover:text-blue-600 hover:underline"
                  title="Click to edit page number"
                >
                  {currentPage}
                </span>
              )}
              <span className="text-gray-400">/{numPages || '?'}</span>
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={goToNextPage}
              disabled={currentPage >= (numPages || 1)}
              title="Next page"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>

            {/* Zoom controls */}
            <div className="flex items-center space-x-1">
              <Button variant="ghost" size="icon-sm" onClick={zoomOut} title="Zoom out">
                <ZoomOut className="w-4 h-4" />
              </Button>
              <Caption className="text-gray-600 min-w-[2.5rem] text-center text-xs sm:text-sm">
                {Math.round(scale * 100)}%
              </Caption>
              <Button variant="ghost" size="icon-sm" onClick={zoomIn} title="Zoom in">
                <ZoomIn className="w-4 h-4" />
              </Button>
            </div>


            {/* Sidebar toggle - show on all screen sizes */}
            <Button
              variant="outline"
              size="icon-sm"
              onClick={toggleSidebar}
              title={sidebarVisible ? 'Hide branches sidebar' : 'Show branches sidebar'}
            >
              <GitBranch className="w-4 h-4" />
            </Button>
          </div>
        </div>

      </div>

      {/* Main Content Area */}
      <div className="flex flex-1 h-[calc(100vh-100px)] relative">
        {/* PDF Container */}
        <div
          ref={containerRef}
          className={`pdf-container overflow-auto bg-learning-cream transition-all duration-300 ${
            sidebarVisible
              ? 'sm:w-[calc(100%-240px)] xl:w-[calc(100%-288px)]'
              : 'w-full'
          }`}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onScroll={saveViewStateThrottled}
          style={{ touchAction: 'pan-y pinch-zoom' }}
        >
          <div className="flex justify-center p-2 sm:p-4 min-h-full">
            <div className={`w-full ${
              sidebarVisible
                ? 'sm:max-w-2xl xl:max-w-3xl'
                : 'max-w-4xl'
            }`}>
              <PDFDocument
                fileUrl={`/api/pdf/${book.id}`}
                currentPage={currentPage}
                scale={scale}
                onLoadSuccess={onDocumentLoadSuccess}
                onLoadError={onDocumentLoadError}
                highlights={highlights}
                onTextSelected={handleTextSelected}
                onClickOutsideSelection={handleClearSelection}
              />
            </div>
          </div>
        </div>

        {/* Mobile Overlay Sidebar */}
        {sidebarVisible && (
          <div className="sm:hidden fixed inset-0 z-50 flex">
            {/* Backdrop */}
            <div
              className="flex-1 bg-black bg-opacity-50"
              onClick={toggleSidebar}
            />

            {/* Sidebar Content */}
            <div className="w-80 bg-white shadow-xl flex flex-col">
              {/* Sidebar Header */}
              <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gray-50">
                <div className="flex items-center space-x-2">
                  <GitBranch className="w-5 h-5 text-gray-600" />
                  <h3 className="font-medium text-gray-800">Knowledge Branches</h3>
                </div>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={toggleSidebar}
                  title="Hide branches sidebar"
                >
                  <PanelRightClose className="w-4 h-4" />
                </Button>
              </div>

              {/* Sidebar Content */}
              <div className="flex-1 overflow-hidden">
                <div className="h-full overflow-y-auto p-4">
                  <BranchTree
                    branches={buildBranchTree(branches)}
                    onBranchSelect={handleBranchSelect}
                    className="h-full"
                  />
                </div>
              </div>

              {/* Sidebar Footer */}
              <div className="p-4 border-t border-gray-200 bg-gray-50">
                <Button
                  size="sm"
                  className="w-full"
                  asChild
                >
                  <Link href={`/books/${book.id}/branches`}>
                    View All Branches
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Tablet/Desktop Sidebar */}
        <div
          className={`hidden sm:flex flex-col bg-white border-l border-gray-200 transition-all duration-300 ${
            sidebarVisible
              ? 'w-60 xl:w-72'
              : 'w-0 overflow-hidden'
          }`}
        >
          {sidebarVisible && (
            <>
              {/* Sidebar Header */}
              <div className="flex items-center justify-between p-3 xl:p-4 border-b border-gray-200 bg-gray-50">
                <div className="flex items-center space-x-2">
                  <GitBranch className="w-4 xl:w-5 h-4 xl:h-5 text-gray-600" />
                  <h3 className="font-medium text-gray-800 text-sm xl:text-base">Branches</h3>
                </div>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={toggleSidebar}
                  title="Hide branches sidebar"
                >
                  <PanelRightClose className="w-4 h-4" />
                </Button>
              </div>

              {/* Sidebar Content */}
              <div className="flex-1 overflow-hidden">
                <div className="h-full overflow-y-auto p-3 xl:p-4">
                  <BranchTree
                    branches={buildBranchTree(branches)}
                    onBranchSelect={handleBranchSelect}
                    className="h-full"
                  />
                </div>
              </div>

              {/* Sidebar Footer */}
              <div className="p-3 xl:p-4 border-t border-gray-200 bg-gray-50">
                <Button
                  size="sm"
                  className="w-full text-xs xl:text-sm"
                  asChild
                >
                  <Link href={`/books/${book.id}/branches`}>
                    <span className="hidden xl:inline">View All Branches</span>
                    <span className="xl:hidden">All Branches</span>
                  </Link>
                </Button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Branching Icon */}
      {showBranchingIcon && selectedText && (
        <BranchingIcon
          position={iconPosition}
          onClick={handleBranchingIconClick}
          onClickOutside={handleClearSelection}
        />
      )}

      {/* Highlight Popover */}
      <HighlightPopover
        selection={selectedText}
        onQuestionSelect={handleQuestionSelect}
        onClose={handleClearSelection}
        isVisible={showHighlightPopover}
      />
      </div>
    </>
  );
}