'use client';

import { useState, useEffect } from 'react';
import { MessageSquare, Loader2, X } from 'lucide-react';
import { TextSelection } from '@/types/highlight';

interface HighlightPopoverProps {
  selection: TextSelection | null;
  onQuestionSelect: (question: string) => void;
  onClose: () => void;
  isVisible: boolean;
}

export default function HighlightPopover({
  selection,
  onQuestionSelect,
  onClose,
  isVisible,
}: HighlightPopoverProps) {
  const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([]);
  const [customQuestion, setCustomQuestion] = useState('');
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(false);

  useEffect(() => {
    if (selection?.text && isVisible) {
      generateSuggestedQuestions(selection.text);
    }
  }, [selection?.text, isVisible]);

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
        'What is the main concept being discussed here?',
        'How does this relate to broader themes in the text?',
        'Can you provide an example to illustrate this point?'
      ]);
    } finally {
      setIsLoadingQuestions(false);
    }
  };

  const handleQuestionClick = (question: string) => {
    onQuestionSelect(question);
    onClose();
    setCustomQuestion('');
  };

  const handleCustomQuestionSubmit = () => {
    if (customQuestion.trim()) {
      onQuestionSelect(customQuestion.trim());
      onClose();
      setCustomQuestion('');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleCustomQuestionSubmit();
    }
  };

  if (!isVisible || !selection) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" data-highlight-ui>
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[80vh] overflow-auto touch-manipulation highlight-popover">
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <MessageSquare className="w-5 h-5 text-blue-500" />
            <h3 className="font-semibold text-gray-800">Ask a Question</h3>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4">
          {/* Selected text preview */}
          <div className="mb-4 p-3 bg-yellow-50 border-l-4 border-yellow-400 rounded">
            <p className="text-sm text-gray-700 italic">
              &quot;{selection.text.length > 150 ? `${selection.text.slice(0, 150)}...` : selection.text}&quot;
            </p>
          </div>

          {/* AI suggested questions */}
          <div className="mb-4">
            <h4 className="text-sm font-medium text-gray-700 mb-2">
              Suggested Questions:
            </h4>
            {isLoadingQuestions ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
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
                    className="w-full text-left p-3 bg-gray-50 hover:bg-gray-100 active:bg-gray-200 rounded-lg border border-gray-200 transition-colors touch-manipulation"
                    style={{ minHeight: '44px' }} // Minimum touch target size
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
              Or ask your own question:
            </h4>
            <textarea
              value={customQuestion}
              onChange={(e) => setCustomQuestion(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Enter your question about this text..."
              className="w-full p-3 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent touch-manipulation"
              rows={3}
              style={{ fontSize: '16px' }} // Prevents zoom on iOS
            />
            <p className="text-xs text-gray-500 mt-1">
              Press Enter to ask question, Shift+Enter for new line
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex space-x-2">
            <button
              onClick={handleCustomQuestionSubmit}
              disabled={!customQuestion.trim()}
              className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 active:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors touch-manipulation"
              style={{ minHeight: '44px' }}
            >
              Ask Question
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