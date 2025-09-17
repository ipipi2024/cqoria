'use client';

import { useState, useRef, useEffect } from 'react';
import { Send, ArrowLeft } from 'lucide-react';
import { ChatMessage } from '@/types/branch';
import ChatMessageComponent from './ChatMessage';
import SaveControls from './SaveControls';
import BranchCreationSkeleton from '@/components/ui/BranchCreationSkeleton';

interface BranchChatProps {
  branchId: string;
  branchTitle: string;
  initialMessages: ChatMessage[];
  onSendMessage: (message: string) => Promise<string>;
  onSaveMessages: (messageIndexes: number[]) => Promise<void>;
  onCreateSubBranch?: (question: string, contextResponse?: string) => Promise<void>;
  onBack?: () => void;
  isLoading?: boolean;
}

export default function BranchChat({
  // branchId,
  branchTitle,
  initialMessages,
  onSendMessage,
  onSaveMessages,
  onCreateSubBranch,
  onBack,
  // isLoading = false,
}: BranchChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [input, setInput] = useState('');
  const [selectedMessages, setSelectedMessages] = useState<Set<number>>(new Set());
  const [isSending, setIsSending] = useState(false);
  const [isCreatingBranch, setIsCreatingBranch] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    setMessages(initialMessages);
  }, [initialMessages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSend = async () => {
    if (!input.trim() || isSending) return;

    const userMessage: ChatMessage = {
      role: 'user',
      content: input.trim(),
      timestamp: new Date(),
      saved: false,
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsSending(true);

    try {
      const response = await onSendMessage(input.trim());
      const assistantMessage: ChatMessage = {
        role: 'assistant',
        content: response,
        timestamp: new Date(),
        saved: false,
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Error sending message:', error);
      const errorMessage: ChatMessage = {
        role: 'assistant',
        content: 'I apologize, but I encountered an error. Please try again.',
        timestamp: new Date(),
        saved: false,
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const toggleMessageSelection = (index: number) => {
    const newSelected = new Set(selectedMessages);
    if (newSelected.has(index)) {
      newSelected.delete(index);
    } else {
      newSelected.add(index);
    }
    setSelectedMessages(newSelected);
  };

  const handleSaveSelected = async () => {
    if (selectedMessages.size === 0) return;

    try {
      await onSaveMessages(Array.from(selectedMessages));

      // Update local state to mark messages as saved
      setMessages(prev =>
        prev.map((msg, index) =>
          selectedMessages.has(index) ? { ...msg, saved: true } : msg
        )
      );

      setSelectedMessages(new Set());
    } catch (error) {
      console.error('Error saving messages:', error);
    }
  };

  const handleSaveMessage = async (index: number) => {
    try {
      await onSaveMessages([index]);

      // Update local state to mark message as saved
      setMessages(prev =>
        prev.map((msg, i) =>
          i === index ? { ...msg, saved: true } : msg
        )
      );
    } catch (error) {
      console.error('Error saving message:', error);
      throw error;
    }
  };

  const clearSelection = () => {
    setSelectedMessages(new Set());
  };

  const handleCreateSubBranchWithLoading = async (question: string, contextResponse?: string) => {
    if (!onCreateSubBranch) return;

    setIsCreatingBranch(true);
    try {
      await onCreateSubBranch(question, contextResponse);
    } catch (error) {
      console.error('Error creating sub-branch:', error);
    } finally {
      setIsCreatingBranch(false);
    }
  };

  return (
    <>
      {/* Global branch creation loading state */}
      {isCreatingBranch && (
        <BranchCreationSkeleton message="Creating new branch..." />
      )}

      <div className="flex flex-col h-full bg-learning-cream">
        {/* Responsive Header */}
        <div className="border-b border-gray-200 px-3 sm:px-4 lg:px-6 py-3 sm:py-4 bg-learning-cream/95 backdrop-blur-sm">
          <div className="flex items-center justify-between max-w-4xl mx-auto">
            <div className="flex items-center space-x-2 sm:space-x-4 min-w-0 flex-1">
              {onBack && (
                <button
                  onClick={onBack}
                  className="p-1.5 sm:p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-50 rounded-full transition-colors flex-shrink-0"
                  title="Go back"
                >
                  <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              )}
              <div className="min-w-0 flex-1">
                <h1 className="text-base sm:text-lg font-medium text-gray-900 truncate">
                  {branchTitle}
                </h1>
                <p className="text-xs sm:text-sm text-gray-500 mt-0.5 hidden sm:block">
                  {messages.length} {messages.length === 1 ? 'message' : 'messages'}
                </p>
              </div>
            </div>

            {selectedMessages.size > 0 && (
              <div className="ml-2 flex-shrink-0">
                <SaveControls
                  selectedCount={selectedMessages.size}
                  onSave={handleSaveSelected}
                  onClear={clearSelection}
                />
              </div>
            )}
          </div>
        </div>

        {/* Responsive Messages Container */}
        <div className="flex-1 overflow-auto">
          <div className="max-w-4xl mx-auto px-3 sm:px-4 lg:px-6 py-4 sm:py-6 lg:py-8">
            <div className="space-y-4 sm:space-y-6 lg:space-y-8">
              {messages.map((message, index) => (
                <ChatMessageComponent
                  key={index}
                  message={message}
                  index={index}
                  isSelected={selectedMessages.has(index)}
                  onToggleSelect={() => toggleMessageSelection(index)}
                  onCreateSubBranch={handleCreateSubBranchWithLoading}
                  onSaveMessage={handleSaveMessage}
                  isCreatingBranch={isCreatingBranch}
                />
              ))}

              {/* Responsive Typing Indicator */}
              {isSending && (
                <div className="flex items-start space-x-2 sm:space-x-4">
                  <div className="w-6 h-6 sm:w-8 sm:h-8 bg-gradient-to-br from-primary-100 to-primary-200 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <div className="w-2 h-2 sm:w-3 sm:h-3 bg-primary-600 rounded-full animate-pulse" />
                  </div>
                  <div className="flex-1 max-w-xs sm:max-w-lg lg:max-w-3xl">
                    <div className="bg-white border border-gray-100 rounded-xl sm:rounded-2xl px-3 sm:px-4 py-2 sm:py-3 shadow-sm">
                      <div className="flex items-center space-x-2">
                        <div className="flex space-x-1">
                          <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                          <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                          <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                        </div>
                        <span className="text-xs sm:text-sm text-gray-500">Thinking...</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          </div>
        </div>

        {/* Responsive Input Area */}
        <div className="border-t border-gray-200 bg-learning-cream/95 backdrop-blur-sm">
          <div className="max-w-4xl mx-auto px-3 sm:px-4 lg:px-6 py-3 sm:py-4 lg:py-6">
            <div className="relative">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Ask a follow-up question..."
                className="w-full px-3 sm:px-4 py-2.5 sm:py-3 pr-10 sm:pr-12 bg-white border border-gray-200 rounded-lg sm:rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all duration-200 placeholder-gray-400 text-sm sm:text-base shadow-sm"
                rows={1}
                style={{ minHeight: '44px', maxHeight: '120px' }}
                disabled={isSending}
                onInput={(e) => {
                  const target = e.target as HTMLTextAreaElement;
                  target.style.height = 'auto';
                  target.style.height = Math.min(target.scrollHeight, 120) + 'px';
                }}
              />
              <button
                onClick={handleSend}
                disabled={!input.trim() || isSending}
                className="absolute right-1.5 sm:right-2 top-1/2 transform -translate-y-1/2 p-1.5 sm:p-2 bg-primary-500 text-white rounded-md sm:rounded-lg hover:bg-primary-600 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200 disabled:hover:bg-primary-500"
                title="Send message (Enter)"
              >
                <Send className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            </div>
            <p className="text-xs text-gray-400 mt-1.5 sm:mt-2 text-center hidden sm:block">
              Press Enter to send • Shift+Enter for new line
            </p>
            <p className="text-xs text-gray-400 mt-1.5 text-center sm:hidden">
              Tap to send
            </p>
          </div>
        </div>
      </div>
    </>
  );
}