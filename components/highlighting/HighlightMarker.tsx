'use client';

import { useState } from 'react';
import { MessageSquare, Trash2, Loader2 } from 'lucide-react';
import { Highlight } from '@/types/highlight';
import BranchCreationSkeleton from '@/components/ui/BranchCreationSkeleton';

interface HighlightMarkerProps {
  highlight: Highlight;
  scale: number;
  onCreateBranch?: (highlightId: string) => Promise<void>;
  onDelete?: (highlightId: string) => void;
  branchCount?: number;
  isCreatingBranch?: boolean;
}

export default function HighlightMarker({
  highlight,
  scale,
  onCreateBranch,
  onDelete,
  branchCount = 0,
  isCreatingBranch = false,
}: HighlightMarkerProps) {
  const [showTooltip, setShowTooltip] = useState(false);
  const [showActions, setShowActions] = useState(false);

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowActions(!showActions);
  };

  const handleCreateBranch = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (highlight._id && onCreateBranch) {
      await onCreateBranch(highlight._id);
    }
    setShowActions(false);
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (highlight._id && onDelete) {
      onDelete(highlight._id);
    }
    setShowActions(false);
  };

  // Show skeleton loader when creating branch
  if (isCreatingBranch) {
    return <BranchCreationSkeleton message="Creating branch from highlight..." />;
  }

  return (
    <div
      className="absolute group cursor-pointer touch-manipulation"
      style={{
        left: highlight.position.x * scale,
        top: highlight.position.y * scale,
        width: highlight.position.width * scale,
        height: highlight.position.height * scale,
        minWidth: '44px', // Ensure minimum touch target size
        minHeight: '44px',
      }}
      onClick={handleClick}
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
      onTouchStart={() => setShowTooltip(true)}
      onTouchEnd={() => setTimeout(() => setShowTooltip(false), 2000)} // Show tooltip for 2s on touch
    >
      {/* Highlight background */}
      <div
        className="absolute inset-0 rounded-sm"
        style={{
          backgroundColor: highlight.color || '#ffff00',
          opacity: 0.3,
        }}
      />

      {/* Branch indicator */}
      {branchCount > 0 && (
        <div className="absolute -top-2 -right-2 bg-blue-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
          {branchCount}
        </div>
      )}

      {/* Tooltip with highlighted text */}
      {showTooltip && (
        <div className="absolute bottom-full left-0 mb-2 z-10">
          <div className="bg-gray-800 text-white text-xs rounded py-1 px-2 max-w-xs">
            <p className="truncate">
              {highlight.text.length > 50
                ? highlight.text.slice(0, 50) + '...'
                : highlight.text}
            </p>
            {highlight.note && (
              <p className="text-gray-300 mt-1 italic">
                Note: {highlight.note.slice(0, 30)}...
              </p>
            )}
          </div>
        </div>
      )}

      {/* Action menu */}
      {showActions && (
        <div className="absolute top-full left-0 mt-1 bg-white rounded-lg shadow-lg border border-gray-200 z-20 min-w-[150px]">
          <div className="py-1">
            <button
              onClick={handleCreateBranch}
              disabled={isCreatingBranch}
              className="flex items-center w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 active:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed touch-manipulation"
              style={{ minHeight: '44px' }}
            >
              {isCreatingBranch ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <MessageSquare className="w-4 h-4 mr-2" />
              )}
              {isCreatingBranch ? 'Creating...' : (branchCount > 0 ? 'Add Branch' : 'Ask Question')}
            </button>
            {onDelete && (
              <button
                onClick={handleDelete}
                className="flex items-center w-full px-3 py-2 text-sm text-red-600 hover:bg-red-50 active:bg-red-100 touch-manipulation"
                style={{ minHeight: '44px' }}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete Highlight
              </button>
            )}
          </div>
        </div>
      )}

      {/* Click outside to close actions */}
      {showActions && (
        <div
          className="fixed inset-0 z-10"
          onClick={() => setShowActions(false)}
        />
      )}
    </div>
  );
}