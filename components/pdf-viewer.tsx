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
  Plus,
  Home
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BookResponse } from '@/types/book';
import BranchTree from './navigation/BranchTree';
import { buildBranchTree, QueryBranchData } from '@/lib/utils/branch-tree';
import { Button } from '@/components/ui/button';
import { getDeviceInfo } from '@/lib/utils/device-detection';
import CollapsibleSidebarWithBookBranches from './navigation/CollapsibleSidebarWithBookBranches';

// Dynamically import the PDF document component to avoid SSR issues
const PDFDocument = dynamic(
  () => import('./pdf-document').then(mod => ({ default: mod.default })),
  {
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center p-8 min-h-[500px]">
        <div className="text-center">
          <Loader className="w-8 h-8 animate-spin text-primary-500 mx-auto mb-4" />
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
  const router = useRouter();

  // Helper function to get stored view state
  const getStoredViewState = useCallback(() => {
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
  }, [book.id]);

  // Initialize state with stored values
  const initialViewState = getStoredViewState();
  const [currentPage, setCurrentPage] = useState<number>(book.currentPage || 1);
  const [numPages, setNumPages] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [scale, setScale] = useState<number>(initialViewState.scale);
  const [branches, setBranches] = useState<QueryBranchData[]>([]);
  const [isCreatingBranch, setIsCreatingBranch] = useState<boolean>(false);
  const [showBranchModal, setShowBranchModal] = useState<boolean>(false);
  const [branchText, setBranchText] = useState<string>('');
  const [branchTitle, setBranchTitle] = useState<string>('');
  const [pageInputValue, setPageInputValue] = useState<string>(currentPage.toString());
  const [isEditingPage, setIsEditingPage] = useState<boolean>(false);
  const pageInputRef = useRef<HTMLInputElement>(null);

  // Device detection for hybrid rendering
  const deviceInfo = getDeviceInfo();
  const shouldUseNativeViewer = deviceInfo.isDesktop;

  // Refs for touch/swipe handling and view state
  const touchStartX = useRef<number>(0);
  const touchStartY = useRef<number>(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const initialDistance = useRef<number>(0);
  const initialScale = useRef<number>(1);
  const isPinching = useRef<boolean>(false);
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
    const currentPageFromUrl = book.currentPage || 1;

    if (stored.scrollTop > 0 && currentPage === currentPageFromUrl) {
      let attempts = 0;
      const maxAttempts = 15;
      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

      const tryRestore = () => {
        attempts++;
        if (containerRef.current && attempts <= maxAttempts) {
          const pdfContent = containerRef.current.querySelector('[data-pdf-container]');
          if (pdfContent) {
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
            setTimeout(tryRestore, isMobile ? 150 : 100);
          }
        }
      };

      setTimeout(tryRestore, isMobile ? 400 : 200);
    } else {
      if (containerRef.current) {
        containerRef.current.scrollTop = 0;
      }
    }
  }, [currentPage, book.currentPage, getStoredViewState]);

  // Load branches for the book
  const loadBranches = useCallback(async () => {
    try {
      const response = await fetch(`/api/books/${book.id}/branches`);
      if (response.ok) {
        const data = await response.json();
        const branchData: QueryBranchData[] = data.branches.map((branch: {
          _id: string;
          userId: string;
          bookId: string;
          parentBranchId?: string | null;
          title: string;
          prompt: string;
          status: string;
          messageCount?: number;
          lastMessageAt?: string;
          createdAt: string;
          updatedAt: string;
          chatHistory: Array<{
            _id: string;
            role: string;
            content: string;
            timestamp: Date;
            saved: boolean;
          }>;
        }) => ({
          _id: branch._id,
          userId: branch.userId,
          bookId: branch.bookId,
          parentBranchId: branch.parentBranchId,
          title: branch.title,
          prompt: branch.prompt,
          status: branch.status as 'active' | 'resolved' | 'archived',
          createdAt: new Date(branch.createdAt),
          updatedAt: new Date(branch.updatedAt),
          chatHistory: branch.chatHistory.map((msg) => ({
            _id: msg._id,
            role: msg.role as 'user' | 'assistant',
            content: msg.content,
            timestamp: new Date(msg.timestamp),
            saved: msg.saved,
          })),
        }));
        setBranches(branchData);
      }
    } catch (error) {
      console.error('Error loading branches:', error);
    }
  }, [book.id]);

  useEffect(() => {
    loadBranches();

    // Save view state before leaving page
    const handleBeforeUnload = () => {
      saveViewState();
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      if (scrollSaveTimeout.current) {
        clearTimeout(scrollSaveTimeout.current);
      }
      saveViewState();
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [book.id, loadBranches, saveViewState]);

  // Restore scroll position after PDF loads and scale is applied
  useEffect(() => {
    if (numPages && scale > 0 && !hasRestoredState.current) {
      hasRestoredState.current = true;
      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      setTimeout(() => {
        restoreScrollPosition();
      }, isMobile ? 800 : 500);
    }
  }, [numPages, scale, restoreScrollPosition]);

  const handleCreateBranch = () => {
    setShowBranchModal(true);
    // Try to get clipboard text if possible
    if (navigator.clipboard && navigator.clipboard.readText) {
      navigator.clipboard.readText()
        .then(text => {
          if (text.trim()) {
            setBranchText(text.trim());
          }
        })
        .catch(() => {
          // Clipboard access denied, that's fine
        });
    }
  };

  const handleSubmitBranch = async () => {
    if (!branchText.trim() || !branchTitle.trim()) return;

    setIsCreatingBranch(true);
    try {
      const response = await fetch(`/api/books/${book.id}/branches`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: branchTitle.trim(),
          prompt: branchText.trim()
        })
      });

      if (response.ok) {
        const data = await response.json();
        router.push(`/books/${book.id}/branch/${data.branch._id}`);
      }
    } catch (error) {
      console.error('Error creating branch:', error);
    } finally {
      setIsCreatingBranch(false);
      setShowBranchModal(false);
      setBranchText('');
      setBranchTitle('');
    }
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
      setTimeout(saveViewState, 50);
      return newScale;
    });
  }, [saveViewState]);

  const zoomOut = useCallback(() => {
    setScale(prev => {
      const newScale = Math.max(prev - 0.25, 0.5);
      setTimeout(saveViewState, 50);
      return newScale;
    });
  }, [saveViewState]);

  const setZoomScale = useCallback((newScale: number) => {
    const finalScale = Math.min(Math.max(newScale, 0.5), 3.0);
    setScale(finalScale);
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
    if (e.touches.length === 2) {
      const touch1 = e.touches[0];
      const touch2 = e.touches[1];
      initialDistance.current = getDistance(touch1, touch2);
      initialScale.current = scale;
      isPinching.current = true;
      e.preventDefault();
    } else if (e.touches.length === 1) {
      const touch = e.touches[0];
      touchStartX.current = touch.clientX;
      touchStartY.current = touch.clientY;
      isPinching.current = false;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && isPinching.current) {
      const touch1 = e.touches[0];
      const touch2 = e.touches[1];
      const currentDistance = getDistance(touch1, touch2);

      if (initialDistance.current > 0) {
        const scaleChange = currentDistance / initialDistance.current;
        const newScale = initialScale.current * scaleChange;
        setZoomScale(newScale);
      }
      e.preventDefault();
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (isPinching.current) {
      isPinching.current = false;
      initialDistance.current = 0;
      return;
    }

    if (e.changedTouches.length === 1) {
      const touch = e.changedTouches[0];
      const touchEndX = touch.clientX;
      const touchEndY = touch.clientY;

      const deltaX = touchStartX.current - touchEndX;
      const deltaY = touchStartY.current - touchEndY;

      const selection = window.getSelection();
      const hasTextSelection = selection && !selection.isCollapsed;

      if (!hasTextSelection &&
          Math.abs(deltaX) > Math.abs(deltaY) &&
          Math.abs(deltaX) > 50) {
        if (deltaX > 0) {
          goToNextPage();
        } else {
          goToPrevPage();
        }
      }
    }
  };


  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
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
        case ' ':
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
      <div className="flex items-center justify-center min-h-screen bg-learning-cream dark:bg-gray-900 transition-colors duration-300">
        <div className="text-center max-w-md mx-auto p-6">
          <div className="bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 p-4 rounded-lg mb-4 border border-red-200 dark:border-red-800 transition-colors duration-300">
            <p className="font-medium">Error Loading PDF</p>
            <p className="mt-1 text-sm">{error}</p>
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

  const branchTree = buildBranchTree(branches);

  return (
    <CollapsibleSidebarWithBookBranches
      bookId={book.id}
      bookTitle={book.title}
      branches={branches.map(branch => ({
        _id: branch._id,
        userId: branch.userId,
        bookId: branch.bookId,
        parentBranchId: branch.parentBranchId,
        title: branch.title,
        prompt: branch.prompt,
        status: branch.status,
        chatHistory: branch.chatHistory,
        createdAt: branch.createdAt,
        updatedAt: branch.updatedAt,
      }))}
    >
      <div className="min-h-screen bg-learning-cream dark:bg-gray-900 transition-colors duration-300">
        {/* PDF Navigation Header */}
        <div className="bg-learning-cream/95 dark:bg-gray-900/95 backdrop-blur-sm border-b border-gray-200 dark:border-gray-700 px-3 sm:px-4 py-2 sm:py-3 transition-colors duration-300">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            {/* Left: Home navigation */}
            <div className="flex items-center space-x-2">
              <Button variant="ghost" size="sm" asChild>
                <Link href="/books" title="Back to Library">
                  <Home className="w-4 h-4 sm:mr-2" />
                  <span className="hidden sm:inline">Library</span>
                </Link>
              </Button>
              <span className="text-gray-400 dark:text-gray-500">/</span>
              <span className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate max-w-[200px]">
                {book.title}
              </span>
            </div>

            {/* Center: PDF Navigation controls */}
            <div className="flex items-center space-x-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={goToPrevPage}
                disabled={currentPage <= 1}
                title="Previous page"
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <div className="text-gray-600 dark:text-gray-300 text-xs sm:text-sm min-w-[3rem] text-center">
                {isEditingPage ? (
                  <input
                    ref={pageInputRef}
                    type="text"
                    value={pageInputValue}
                    onChange={handlePageInputChange}
                    onKeyDown={handlePageInputKeyDown}
                    onBlur={handlePageInputBlur}
                    className="bg-transparent border-b border-gray-400 dark:border-gray-500 text-center w-10 text-xs sm:text-sm focus:outline-none focus:border-blue-500 dark:focus:border-blue-400 text-gray-600 dark:text-gray-300"
                    style={{ fontSize: 'inherit' }}
                  />
                ) : (
                  <span
                    onClick={handlePageDisplayClick}
                    className="cursor-pointer hover:text-blue-600 dark:hover:text-blue-400 hover:underline"
                    title="Click to edit page number"
                  >
                    {currentPage}
                  </span>
                )}
                <span className="text-gray-400 dark:text-gray-500">/{numPages || '?'}</span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={goToNextPage}
                disabled={currentPage >= (numPages || 1)}
                title="Next page"
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>

            {/* Right: Zoom and Branch controls */}
            <div className="flex items-center space-x-2">
              <Button variant="ghost" size="sm" onClick={zoomOut} title="Zoom out">
                <ZoomOut className="w-4 h-4" />
              </Button>
              <span className="text-gray-600 dark:text-gray-300 min-w-[2.5rem] text-center text-xs sm:text-sm">
                {Math.round(scale * 100)}%
              </span>
              <Button variant="ghost" size="sm" onClick={zoomIn} title="Zoom in">
                <ZoomIn className="w-4 h-4" />
              </Button>
              <Button
                onClick={handleCreateBranch}
                size="sm"
                className="bg-primary-500 hover:bg-primary-600 text-white ml-2"
              >
                <Plus className="w-4 h-4 sm:mr-1" />
                <span className="hidden sm:inline">Branch</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Main PDF Content Area */}
        <div className="max-w-7xl mx-auto h-[calc(100vh-60px)] sm:h-[calc(100vh-80px)]">
          <div
            ref={containerRef}
            className="overflow-auto bg-learning-cream dark:bg-gray-900 h-full transition-colors duration-300"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onScroll={saveViewStateThrottled}
            style={{ touchAction: 'pan-y pinch-zoom' }}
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
      </div>

        {/* Branch Creation Modal */}
        {showBranchModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-md mx-4 transition-colors duration-300">
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">Create New Branch</h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Branch Title
                  </label>
                  <input
                    type="text"
                    value={branchTitle}
                    onChange={(e) => setBranchTitle(e.target.value)}
                    placeholder="Enter a title for this branch"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Question or Text
                  </label>
                  <textarea
                    value={branchText}
                    onChange={(e) => setBranchText(e.target.value)}
                    placeholder="Paste copied text or enter your question here"
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                  />
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    💡 Tip: Copy text from the PDF and paste it here, or type your own question
                  </p>
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowBranchModal(false);
                    setBranchText('');
                    setBranchTitle('');
                  }}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSubmitBranch}
                  disabled={!branchText.trim() || !branchTitle.trim() || isCreatingBranch}
                  className="bg-primary-500 hover:bg-primary-600 text-white"
                >
                  {isCreatingBranch ? 'Creating...' : 'Create Branch'}
                </Button>
              </div>
            </div>
          </div>
        )}
    </CollapsibleSidebarWithBookBranches>
  );
}