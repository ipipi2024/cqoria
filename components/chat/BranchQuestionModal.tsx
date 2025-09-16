'use client';

import { useState, useEffect } from 'react';
import { GitBranch, Loader2, X } from 'lucide-react';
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
  const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([]);
  const [customQuestion, setCustomQuestion] = useState('');
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(false);

  useEffect(() => {
    if (responseText && isVisible) {
      generateSuggestedQuestions(responseText);
    }
  }, [responseText, isVisible]);

  const generateSuggestedQuestions = async (text: string) => {
    setIsLoadingQuestions(true);
    try {
      const response = await fetch('/api/llm/suggest-questions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text }),
      });

      if (!response.ok) {
        throw new Error('Failed to generate questions');
      }

      const data = await response.json();
      setSuggestedQuestions(data.questions);
    } catch (error) {
      console.error('Error generating questions:', error);
      setSuggestedQuestions([
        'Can you explain this concept in more detail?',
        'What are some practical applications of this?',
        'How does this relate to other concepts in this field?'
      ]);
    } finally {
      setIsLoadingQuestions(false);
    }
  };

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

          {/* AI suggested questions */}
          <div className="mb-4">
            <h4 className="text-sm font-medium text-gray-700 mb-2">
              Suggested Follow-up Questions:
            </h4>
            {isLoadingQuestions ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="w-5 h-5 animate-spin text-green-500" />
                <span className="ml-2 text-sm text-gray-600">
                  Generating questions...
                </span>
              </div>
            ) : (
              <div className="space-y-2">
                {suggestedQuestions.map((question, index) => (
                  <button
                    key={index}
                    onClick={() => handleQuestionClick(question)}
                    className="w-full text-left p-3 bg-gray-50 hover:bg-gray-100 rounded-lg border border-gray-200 transition-colors"
                  >
                    <p className="text-sm text-gray-700">{question}</p>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Custom question input */}
          <div className="mb-4">
            <h4 className="text-sm font-medium text-gray-700 mb-2">
              Or ask your own follow-up question:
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