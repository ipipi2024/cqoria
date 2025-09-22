'use client';

import { useState } from 'react';
import { ChevronRight, ChevronDown, MessageSquare, Eye } from 'lucide-react';
import { BranchWithChildren } from '@/lib/utils/branch-tree';
import { ChatBranchWithChildren } from '@/lib/utils/chat-branch-tree';

type GenericBranchWithChildren = BranchWithChildren | ChatBranchWithChildren;

interface BranchTreeProps {
  branches: GenericBranchWithChildren[];
  onBranchSelect: (branchId: string) => void;
  onViewHighlight?: (branchId: string) => void;
  selectedBranchId?: string;
  className?: string;
  showHighlightButton?: boolean;
}

interface BranchNodeProps {
  branch: GenericBranchWithChildren;
  level: number;
  onBranchSelect: (branchId: string) => void;
  onViewHighlight?: (branchId: string) => void;
  selectedBranchId?: string;
  showHighlightButton?: boolean;
}

function BranchNode({
  branch,
  level,
  onBranchSelect,
  onViewHighlight,
  selectedBranchId,
  showHighlightButton = true,
}: BranchNodeProps) {
  const [isExpanded, setIsExpanded] = useState(level === 0 || branch._id === selectedBranchId);
  const hasChildren = branch.children.length > 0;
  const isSelected = branch._id === selectedBranchId;

  const toggleExpanded = () => {
    if (hasChildren) {
      setIsExpanded(!isExpanded);
    }
  };

  const handleBranchClick = () => {
    onBranchSelect(branch._id);
  };

  const handleViewHighlight = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onViewHighlight) {
      onViewHighlight(branch._id);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'text-green-600';
      case 'resolved':
        return 'text-blue-600';
      case 'archived':
        return 'text-gray-500';
      default:
        return 'text-gray-600';
    }
  };

  const savedMessagesCount = branch.chatHistory.filter(msg => msg.saved).length;

  return (
    <div className="select-none">
      <div
        className={`flex items-center py-2 px-2 rounded-lg cursor-pointer hover:bg-gray-50 ${
          isSelected ? 'bg-blue-50 border border-blue-200' : ''
        }`}
        style={{ paddingLeft: `${level * 20 + 8}px` }}
      >
        {/* Expand/collapse button */}
        <button
          onClick={toggleExpanded}
          className={`mr-1 ${hasChildren ? 'text-gray-400 hover:text-gray-600' : 'invisible'}`}
        >
          {hasChildren && (
            isExpanded ? (
              <ChevronDown className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )
          )}
        </button>

        {/* Branch content */}
        <div
          className="flex-1 flex items-center justify-between min-w-0"
          onClick={handleBranchClick}
        >
          <div className="flex items-center space-x-2 min-w-0">
            <MessageSquare className={`w-4 h-4 ${getStatusColor(branch.status)}`} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-gray-800 truncate">
                {branch.title}
              </p>
              <p className="text-xs text-gray-500 truncate">
                {branch.prompt}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 ml-2">
            {/* Saved messages indicator */}
            {savedMessagesCount > 0 && (
              <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">
                {savedMessagesCount} saved
              </span>
            )}

            {/* View highlight button */}
            {'highlightId' in branch && branch.highlightId && onViewHighlight && showHighlightButton && (
              <button
                onClick={handleViewHighlight}
                className="p-1 text-gray-400 hover:text-gray-600 rounded"
                title="View highlight in document"
              >
                <Eye className="w-3 h-3" />
              </button>
            )}

            {/* Children count */}
            {hasChildren && (
              <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                {branch.children.length}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Children */}
      {hasChildren && isExpanded && (
        <div>
          {branch.children.map((child) => (
            <BranchNode
              key={child._id}
              branch={child}
              level={level + 1}
              onBranchSelect={onBranchSelect}
              onViewHighlight={onViewHighlight}
              selectedBranchId={selectedBranchId}
              showHighlightButton={showHighlightButton}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function BranchTree({
  branches,
  onBranchSelect,
  onViewHighlight,
  selectedBranchId,
  className = '',
  showHighlightButton = true,
}: BranchTreeProps) {
  if (branches.length === 0) {
    return (
      <div className={`p-4 text-center text-gray-500 ${className}`}>
        <MessageSquare className="w-8 h-8 mx-auto mb-2 text-gray-400" />
        <p className="text-sm">No knowledge branches yet</p>
        <p className="text-xs mt-1">Highlight text and ask questions to get started</p>
      </div>
    );
  }

  return (
    <div className={`space-y-1 ${className}`}>
      {branches.map((branch) => (
        <BranchNode
          key={branch._id}
          branch={branch}
          level={0}
          onBranchSelect={onBranchSelect}
          onViewHighlight={onViewHighlight}
          selectedBranchId={selectedBranchId}
          showHighlightButton={showHighlightButton}
        />
      ))}
    </div>
  );
}