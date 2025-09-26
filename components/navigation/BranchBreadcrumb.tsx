'use client';

import { ChevronRight, Home, Check, X } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { QueryBranchData } from '@/lib/utils/branch-tree';

interface BranchBreadcrumbProps {
  branchPath: QueryBranchData[];
  onNavigate: (branchId: string) => void;
  onHome?: () => void;
  onTitleUpdate?: (branchId: string, newTitle: string) => Promise<boolean>;
  className?: string;
}

export default function BranchBreadcrumb({
  branchPath,
  onNavigate,
  onHome,
  onTitleUpdate,
  className = '',
}: BranchBreadcrumbProps) {
  const [editingBranchId, setEditingBranchId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const lastTapTime = useRef<number>(0);
  const tapCount = useRef<number>(0);

  useEffect(() => {
    if (editingBranchId && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editingBranchId]);

  if (branchPath.length === 0) return null;

  const truncateTitle = (title: string | undefined, maxLength: number = 25) => {
    if (!title) return 'Untitled Branch';
    return title.length > maxLength ? title.slice(0, maxLength) + '...' : title;
  };

  const handleTitleEdit = (branch: QueryBranchData) => {
    if (!onTitleUpdate) return;
    setEditingBranchId(branch._id);
    setEditingTitle(branch.title || '');
  };

  const handleSaveTitle = async () => {
    if (!editingBranchId || !onTitleUpdate || !editingTitle.trim()) {
      cancelEdit();
      return;
    }

    setIsUpdating(true);
    try {
      const success = await onTitleUpdate(editingBranchId, editingTitle.trim());
      if (success) {
        setEditingBranchId(null);
        setEditingTitle('');
      }
    } catch (error) {
      console.error('Failed to update title:', error);
    } finally {
      setIsUpdating(false);
    }
  };

  const cancelEdit = () => {
    setEditingBranchId(null);
    setEditingTitle('');
    setIsUpdating(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSaveTitle();
    } else if (e.key === 'Escape') {
      cancelEdit();
    }
  };

  const handleDoubleClick = (branch: QueryBranchData) => {
    handleTitleEdit(branch);
  };

  const handleTouchEnd = (branch: QueryBranchData) => {
    const now = Date.now();
    const timeDiff = now - lastTapTime.current;

    if (timeDiff < 300) {
      tapCount.current++;
      if (tapCount.current === 2) {
        handleTitleEdit(branch);
        tapCount.current = 0;
      }
    } else {
      tapCount.current = 1;
    }

    lastTapTime.current = now;

    setTimeout(() => {
      if (tapCount.current === 1) {
        tapCount.current = 0;
      }
    }, 300);
  };

  // For very long paths, show only the last few levels on mobile
  const getDisplayPath = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 640 && branchPath.length > 2) {
      // On mobile, show only last 2 levels if path is long
      return branchPath.slice(-2);
    }
    return branchPath;
  };

  return (
    <nav className={`flex items-center space-x-1 text-sm text-gray-600 dark:text-gray-300 transition-colors duration-300 ${className}`}>
      {/* Home button */}
      {onHome && (
        <>
          <button
            onClick={onHome}
            className="flex items-center space-x-1 hover:text-gray-800 dark:hover:text-gray-100 px-2 py-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-300"
          >
            <Home className="w-4 h-4" />
            <span>Document</span>
          </button>
          <ChevronRight className="w-4 h-4 text-gray-400 dark:text-gray-500" />
        </>
      )}

      {/* Branch path */}
      {getDisplayPath().map((branch, index, displayArray) => {
        const isLast = index === displayArray.length - 1;
        const showEllipsis = displayArray !== branchPath && index === 0 && branchPath.length > 2;

        return (
          <div key={branch._id} className="flex items-center space-x-1">
            {showEllipsis && (
              <>
                <span className="text-gray-400 dark:text-gray-500 px-2">...</span>
                <ChevronRight className="w-4 h-4 text-gray-400 dark:text-gray-500" />
              </>
            )}
            {editingBranchId === branch._id ? (
              <div className="flex items-center space-x-1">
                <input
                  ref={inputRef}
                  type="text"
                  value={editingTitle}
                  onChange={(e) => setEditingTitle(e.target.value)}
                  onKeyDown={handleKeyDown}
                  onBlur={handleSaveTitle}
                  className="px-2 py-1 text-sm border border-blue-300 dark:border-blue-600 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 min-w-0 max-w-48 transition-colors duration-300"
                  disabled={isUpdating}
                />
                <button
                  onClick={handleSaveTitle}
                  disabled={isUpdating}
                  className="p-1 text-green-600 dark:text-green-400 hover:text-green-800 dark:hover:text-green-300 hover:bg-green-50 dark:hover:bg-green-900/30 rounded transition-colors duration-300"
                  title="Save"
                >
                  <Check className="w-3 h-3" />
                </button>
                <button
                  onClick={cancelEdit}
                  disabled={isUpdating}
                  className="p-1 text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/30 rounded transition-colors duration-300"
                  title="Cancel"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => onNavigate(branch._id)}
                onDoubleClick={() => handleDoubleClick(branch)}
                onTouchEnd={() => handleTouchEnd(branch)}
                className={`px-2 py-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-300 ${
                  isLast
                    ? 'text-gray-800 dark:text-gray-100 font-medium bg-gray-100 dark:bg-gray-700'
                    : 'hover:text-gray-800 dark:hover:text-gray-100'
                } ${onTitleUpdate ? 'cursor-pointer select-none' : ''}`}
                title={onTitleUpdate ? `${branch.title} (double-click to edit)` : branch.title}
              >
                {truncateTitle(branch.title, window?.innerWidth < 640 ? 15 : 25)}
              </button>
            )}
            {!isLast && (
              <ChevronRight className="w-4 h-4 text-gray-400 dark:text-gray-500" />
            )}
          </div>
        );
      })}
    </nav>
  );
}