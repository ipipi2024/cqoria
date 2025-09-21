'use client';

import { useState, useEffect } from 'react';
import { MessageSquare, X } from 'lucide-react';
import { TextSelection } from '@/types/highlight';

interface HighlightPopoverProps {
  selection: TextSelection | null;
  onPromptSubmit: (prompt: string) => void;
  onClose: () => void;
  isVisible: boolean;
}

export default function HighlightPopover({
  selection,
  onPromptSubmit,
  onClose,
  isVisible,
}: HighlightPopoverProps) {
  const [promptContent, setPromptContent] = useState('');

  // Initialize prompt with highlighted text when popover becomes visible
  useEffect(() => {
    if (isVisible && selection) {
      setPromptContent(selection.text);
    }
  }, [isVisible, selection]);

  const handlePromptSubmit = () => {
    if (promptContent.trim()) {
      onPromptSubmit(promptContent.trim());
      onClose();
      setPromptContent('');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handlePromptSubmit();
    }
  };

  if (!isVisible || !selection) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" data-highlight-ui>
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[80vh] overflow-auto touch-manipulation highlight-popover">
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <MessageSquare className="w-5 h-5 text-blue-500" />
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
          {/* Prompt input with highlighted text */}
          <div className="mb-4">
            <h4 className="text-sm font-medium text-gray-700 mb-2">
              Content for discussion:
            </h4>
            <textarea
              value={promptContent}
              onChange={(e) => setPromptContent(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="This highlighted text will be sent to the AI. You can add your own question or instruction below it..."
              className="w-full p-3 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent touch-manipulation"
              rows={6}
              style={{ fontSize: '16px' }} // Prevents zoom on iOS
            />
            <p className="text-xs text-gray-500 mt-1">
              The highlighted text is already included. Add your question or instruction, or submit as-is. Press Enter to create branch, Shift+Enter for new line.
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex space-x-2">
            <button
              onClick={handlePromptSubmit}
              disabled={!promptContent.trim()}
              className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 active:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors touch-manipulation"
              style={{ minHeight: '44px' }}
            >
              Create Branch
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 active:bg-gray-100 transition-colors touch-manipulation"
              style={{ minHeight: '44px' }}
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}