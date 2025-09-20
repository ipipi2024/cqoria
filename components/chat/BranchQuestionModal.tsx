'use client';

import { useState } from 'react';
import { GitBranch, X } from 'lucide-react';
import BranchCreationSkeleton from '@/components/ui/BranchCreationSkeleton';

interface BranchQuestionModalProps {
  responseText: string | null;
  onQuestionSelect: (question: string) => void;
  onClose: () => void;
  isVisible: boolean;
  isCreatingBranch?: boolean;
}

export default function BranchQuestionModal({
  responseText,
  onQuestionSelect,
  onClose,
  isVisible,
  isCreatingBranch = false,
}: BranchQuestionModalProps) {
  const [customQuestion, setCustomQuestion] = useState('');

  const handleQuestionClick = (question: string) => {
    onQuestionSelect(question);
    setCustomQuestion('');
    // Don't close modal immediately - let parent handle closing after branch creation starts
  };

  const handleCustomQuestionSubmit = () => {
    if (customQuestion.trim()) {
      onQuestionSelect(customQuestion.trim());
      setCustomQuestion('');
      // Don't close modal immediately - let parent handle closing after branch creation starts
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleCustomQuestionSubmit();
    }
  };

  if (!isVisible || !responseText) return null;

  // Show skeleton loader while creating branch
  if (isCreatingBranch) {
    return <BranchCreationSkeleton message="Creating branch..." />;
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[80vh] overflow-auto">
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <GitBranch className="w-5 h-5 text-green-500" />
            <h3 className="font-semibold text-gray-800">Create Branch</h3>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4">
          {/* Response text preview */}
          <div className="mb-4 p-3 bg-blue-50 border-l-4 border-blue-400 rounded">
            <p className="text-sm text-gray-700 italic">
              Response: &quot;{responseText.length > 150 ? `${responseText.slice(0, 150)}...` : responseText}&quot;
            </p>
          </div>


          {/* Custom question input */}
          <div className="mb-4">
            <h4 className="text-sm font-medium text-gray-700 mb-2">
              Ask a follow-up question:
            </h4>
            <textarea
              value={customQuestion}
              onChange={(e) => setCustomQuestion(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Enter your follow-up question about this response..."
              className="w-full p-3 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
              rows={3}
            />
            <p className="text-xs text-gray-500 mt-1">
              Press Enter to create branch, Shift+Enter for new line
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex space-x-2">
            <button
              onClick={handleCustomQuestionSubmit}
              disabled={!customQuestion.trim()}
              className="flex-1 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Create Branch
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}