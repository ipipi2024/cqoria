'use client';

import { ChevronRight, Home, Check, X, MessageCircle } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';

interface ChatBranch {
  _id: string;
  title: string;
  prompt: string;
}

interface ChatSession {
  id: string;
  title: string;
}

interface SessionBranchBreadcrumbProps {
  session: ChatSession;
  branchPath: ChatBranch[];
  onNavigate: (branchId: string) => void;
  onHome?: () => void;
  onTitleUpdate?: (branchId: string, newTitle: string) => Promise<boolean>;
  className?: string;
}

export default function SessionBranchBreadcrumb({
  session,
  branchPath,
  onNavigate,
  onHome,
  onTitleUpdate,
  className = '',
}: SessionBranchBreadcrumbProps) {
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

  const handleTitleEdit = (branch: ChatBranch) => {
    if (!onTitleUpdate) return;
    setEditingBranchId(branch._id);
    setEditingTitle(branch.title || '');
  };

  const handleSaveTitle = async () => {
    if (!editingBranchId || !onTitleUpdate || !editingTitle.trim()) {
      setEditingBranchId(null);
      return;
    }

    setIsUpdating(true);
    try {
      const success = await onTitleUpdate(editingBranchId, editingTitle.trim());
      if (success) {
        setEditingBranchId(null);
      }
    } catch (error) {
      console.error('Error updating title:', error);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleCancelEdit = () => {
    setEditingBranchId(null);
    setEditingTitle('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSaveTitle();
    } else if (e.key === 'Escape') {
      handleCancelEdit();
    }
  };

  const handleDoubleTap = (branch: ChatBranch) => {
    const now = Date.now();
    const timeSinceLastTap = now - lastTapTime.current;

    if (timeSinceLastTap < 300) {
      tapCount.current++;
      if (tapCount.current >= 2) {
        handleTitleEdit(branch);
        tapCount.current = 0;
      }
    } else {
      tapCount.current = 1;
    }

    lastTapTime.current = now;
  };

  return (
    <nav className={`flex items-center space-x-1 text-sm text-gray-600 dark:text-gray-300 ${className}`} aria-label="Breadcrumb">
      {/* Session Home */}
      <button
        onClick={onHome}
        className="flex items-center px-2 py-1 text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
        title={`Back to ${session.title}`}
      >
        <MessageCircle className="w-4 h-4 mr-1" />
        <span className="hidden sm:inline">{truncateTitle(session.title, 20)}</span>
        <span className="sm:hidden">Session</span>
      </button>

      {/* Branch Path */}
      {branchPath.map((branch, index) => (
        <div key={branch._id} className="flex items-center">
          <ChevronRight className="w-4 h-4 text-gray-400 dark:text-gray-500 mx-1" />

          <div className="flex items-center">
            {editingBranchId === branch._id ? (
              <div className="flex items-center space-x-1">
                <input
                  ref={inputRef}
                  type="text"
                  value={editingTitle}
                  onChange={(e) => setEditingTitle(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent min-w-[150px] max-w-[250px] bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                  disabled={isUpdating}
                />
                <button
                  onClick={handleSaveTitle}
                  disabled={isUpdating || !editingTitle.trim()}
                  className="p-1 text-green-600 dark:text-green-400 hover:text-green-700 dark:hover:text-green-300 disabled:text-gray-400 dark:disabled:text-gray-500"
                  title="Save"
                >
                  <Check className="w-4 h-4" />
                </button>
                <button
                  onClick={handleCancelEdit}
                  disabled={isUpdating}
                  className="p-1 text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 disabled:text-gray-400 dark:disabled:text-gray-500"
                  title="Cancel"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => index < branchPath.length - 1 ? onNavigate(branch._id) : undefined}
                onDoubleClick={() => handleTitleEdit(branch)}
                onTouchEnd={() => handleDoubleTap(branch)}
                className={`px-2 py-1 rounded transition-colors ${
                  index === branchPath.length - 1
                    ? 'text-gray-800 dark:text-gray-100 font-medium bg-gray-100 dark:bg-gray-700 cursor-default'
                    : 'text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer'
                }`}
                title={
                  index === branchPath.length - 1
                    ? `Current branch: ${branch.title}${onTitleUpdate ? ' (double-click to edit)' : ''}`
                    : `Go to: ${branch.title}`
                }
              >
                {truncateTitle(branch.title)}
              </button>
            )}
          </div>
        </div>
      ))}
    </nav>
  );
}