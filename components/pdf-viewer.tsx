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
  PanelRightClose,
  Plus
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BookResponse } from '@/types/book';
import BranchTree from './navigation/BranchTree';
import { buildBranchTree, QueryBranchData } from '@/lib/utils/branch-tree';
import { Button } from '@/components/ui/button';
import { shouldSidebarBeOpenByDefault, getDeviceInfo } from '@/lib/utils/device-detection';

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
  const [sidebarVisible, setSidebarVisible] = useState<boolean>(shouldSidebarBeOpenByDefault());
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

  // Toggle sidebar visibility
  const toggleSidebar = useCallback(() => {
    setSidebarVisible(!sidebarVisible);
  }, [sidebarVisible]);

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
      if ((e.ctrlKey || e.metaKey) && e.key === 'b') {
        e.preventDefault();
        toggleSidebar();
        return;
      }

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
  }, [goToPrevPage, goToNextPage, goToPage, numPages, zoomIn, zoomOut, isEditingPage, toggleSidebar]);

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-learning-cream">
        <div className="text-center max-w-md mx-auto p-6">
          <div className="bg-red-50 text-red-700 p-4 rounded-lg mb-4 border border-red-200">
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
    <div className="min-h-screen bg-learning-cream">
      {/* Consolidated Header */}
      <div className="bg-learning-cream/95 backdrop-blur-sm border-b border-gray-200">
        <div className="grid grid-cols-4 items-center max-w-7xl mx-auto py-3 px-4 gap-4">
          {/* Section 1: Back button */}
          <div className="flex justify-start">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/books" title="Back to Library">
                <ArrowLeft className="w-4 h-4 sm:mr-2" />
                <span className="hidden sm:inline">Back</span>
              </Link>
            </Button>
          </div>

          {/* Section 2: Navigation controls */}
          <div className="flex items-center justify-center space-x-1 sm:space-x-2">
            <Button
              variant="ghost"
              size="sm"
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
              size="sm"
              onClick={goToNextPage}
              disabled={currentPage >= (numPages || 1)}
              title="Next page"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>

          {/* Section 3: Zoom controls */}
          <div className="flex items-center justify-center space-x-1 sm:space-x-2">
            <Button variant="ghost" size="sm" onClick={zoomOut} title="Zoom out">
              <ZoomOut className="w-4 h-4" />
            </Button>
            <span className="text-gray-600 min-w-[2.5rem] text-center text-xs sm:text-sm">
              {Math.round(scale * 100)}%
            </span>
            <Button variant="ghost" size="sm" onClick={zoomIn} title="Zoom in">
              <ZoomIn className="w-4 h-4" />
            </Button>
          </div>

          {/* Section 4: Actions */}
          <div className="flex justify-end space-x-2">
            <Button
              onClick={handleCreateBranch}
              size="sm"
              className="bg-primary-500 hover:bg-primary-600 text-white"
            >
              <Plus className="w-4 h-4 sm:mr-1" />
              <span className="hidden sm:inline">Branch</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={toggleSidebar}
              title={sidebarVisible ? 'Hide branches sidebar' : 'Show branches sidebar'}
            >
              {sidebarVisible ? (
                <PanelRightClose className="w-4 h-4" />
              ) : (
                <GitBranch className="w-4 h-4" />
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex flex-1 h-[calc(100vh-80px)] relative">
        {/* PDF Container */}
        <div
          ref={containerRef}
          className={`overflow-auto bg-learning-cream transition-all duration-300 ${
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
              />
            </div>
          </div>
        </div>

      {/* Branch Creation Modal */}
      {showBranchModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-medium mb-4">Create New Branch</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Branch Title
                </label>
                <input
                  type="text"
                  value={branchTitle}
                  onChange={(e) => setBranchTitle(e.target.value)}
                  placeholder="Enter a title for this branch"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Question or Text
                </label>
                <textarea
                  value={branchText}
                  onChange={(e) => setBranchText(e.target.value)}
                  placeholder="Paste copied text or enter your question here"
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
                <p className="text-xs text-gray-500 mt-1">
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

        {/* Sidebar */}
        {sidebarVisible && (
          <div className="fixed right-0 top-20 h-[calc(100vh-80px)] w-60 sm:w-60 xl:w-72 bg-learning-cream/95 border-l border-gray-200 z-40">
            <div className="h-full flex flex-col">
              <div className="p-4 border-b border-gray-200">
                <h2 className="font-medium text-gray-900 flex items-center">
                  <GitBranch className="w-4 h-4 mr-2" />
                  Knowledge Branches
                </h2>
              </div>

              <div className="flex-1 overflow-y-auto p-4">
                {branchTree.length > 0 ? (
                  <BranchTree
                    branches={branchTree}
                    onBranchSelect={handleBranchSelect}
                  />
                ) : (
                  <div className="text-center text-gray-500 mt-8">
                    <GitBranch className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">No branches yet</p>
                    <p className="text-xs mt-1">Create your first branch to start exploring!</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}