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
        return 'text-green-600 dark:text-green-400';
      case 'resolved':
        return 'text-blue-600 dark:text-blue-400';
      case 'archived':
        return 'text-gray-500 dark:text-gray-400';
      default:
        return 'text-gray-600 dark:text-gray-300';
    }
  };

  const savedMessagesCount = branch.chatHistory.filter(msg => msg.saved).length;

  return (
    <div className="select-none">
      <div
        className={`flex items-center py-2 px-2 rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-300 ${
          isSelected ? 'bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-600' : ''
        }`}
        style={{ paddingLeft: `${level * 20 + 8}px` }}
      >
        {/* Expand/collapse button */}
        <button
          onClick={toggleExpanded}
          className={`mr-1 ${hasChildren ? 'text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 transition-colors duration-300' : 'invisible'}`}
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
              <p className="text-sm font-medium text-gray-800 dark:text-gray-100 truncate transition-colors duration-300">
                {branch.title}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 truncate transition-colors duration-300">
                {branch.prompt}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 ml-2">
            {/* Saved messages indicator */}
            {savedMessagesCount > 0 ? (
              <span className="text-xs bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 px-2 py-1 rounded-full transition-colors duration-300">
                {savedMessagesCount} saved
              </span>
            ) : null}


            {/* Children count */}
            {hasChildren && (
              <span className="text-xs text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded-full transition-colors duration-300">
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
      <div className={`p-4 text-center text-gray-500 dark:text-gray-400 transition-colors duration-300 ${className}`}>
        <MessageSquare className="w-8 h-8 mx-auto mb-2 text-gray-400 dark:text-gray-500" />
        <p className="text-sm">No knowledge branches yet</p>
        <p className="text-xs mt-1 text-gray-500 dark:text-gray-400">Highlight text and ask questions to get started</p>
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