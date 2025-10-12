'use client';

import { useState, useRef, useEffect } from 'react';
import { Send } from 'lucide-react';
import { ChatMessage } from '@/types/branch';
import ChatMessageComponent from './ChatMessage';
import BranchCreationSkeleton from '@/components/ui/BranchCreationSkeleton';
import ModelSelector, { ModelType } from './ModelSelector';

interface BranchChatProps {
  branchId: string;
  branchTitle: string;
  initialMessages: ChatMessage[];
  onSendMessage: (message: string, onStreamingUpdate?: (partialContent: string) => void, model?: string) => Promise<string>;
  onSaveMessages: (messageIds: string[]) => Promise<void>;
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
  const [isSending, setIsSending] = useState(false);
  const [isCreatingBranch, setIsCreatingBranch] = useState(false);
  const [streamingMessage, setStreamingMessage] = useState<ChatMessage | null>(null);
  const [focusMode, setFocusMode] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const lastUserMessageRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const [selectedModel, setSelectedModel] = useState<ModelType>('llama-3.1-8b-instant');

  useEffect(() => {
    if (!focusMode) {
      scrollToBottom();
    }
  }, [messages, streamingMessage, focusMode]);

  useEffect(() => {
    setMessages(initialMessages);
  }, [initialMessages]);

  const scrollToBottom = () => {
    if (!messagesContainerRef.current || !lastUserMessageRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    const container = messagesContainerRef.current;
    const userMessage = lastUserMessageRef.current;
    const containerRect = container.getBoundingClientRect();
    const userMessageRect = userMessage.getBoundingClientRect();

    // Get the top boundary of the visible area (accounting for any fixed headers)
    const viewportTop = containerRect.top;

    // Check if the user message would be pushed above the viewport top if we scroll to bottom
    const userMessageTop = userMessageRect.top;

    // If user message is already above viewport or would be pushed above, scroll to keep it visible
    if (userMessageTop <= viewportTop) {
      // Scroll to position where user message is at the top
      userMessage.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      // Normal scroll to bottom
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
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
    setFocusMode(true); // Enter focus mode

    // Initialize streaming message
    const initialStreamingMessage: ChatMessage = {
      role: 'assistant',
      content: '',
      timestamp: new Date(),
      saved: false,
    };
    setStreamingMessage(initialStreamingMessage);

    try {
      const response = await onSendMessage(
        input.trim(),
        (partialContent: string) => {
          // Update streaming message with partial content
          setStreamingMessage(prev => prev ? {
            ...prev,
            content: partialContent
          } : null);
        },
        selectedModel
      );

      // Final assistant message will be updated by the parent component
      // Clear streaming state and exit focus mode
      setStreamingMessage(null);
      setFocusMode(false);
    } catch (error) {
      console.error('Error sending message:', error);
      setStreamingMessage(null);
      setFocusMode(false); // Exit focus mode on error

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


  const handleSaveMessage = async (messageId: string) => {
    try {
      await onSaveMessages([messageId]);

      // Update local state to mark message as saved
      setMessages(prev =>
        prev.map(msg =>
          msg._id === messageId ? { ...msg, saved: true } : msg
        )
      );
    } catch (error) {
      console.error('Error saving message:', error);
      throw error;
    }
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

  // Split messages into history and current prompt for focus mode
  const historyMessages = focusMode ? messages.slice(0, -1) : messages;
  const currentPrompt = focusMode && messages.length > 0 ? messages[messages.length - 1] : null;

  return (
    <>
      {/* Global branch creation loading state */}
      {isCreatingBranch && (
        <BranchCreationSkeleton message="Creating new branch..." />
      )}

      <div className="flex flex-col h-full bg-learning-cream dark:bg-gray-900 transition-colors duration-300">

        {/* Responsive Messages Container */}
        <div className="flex-1 overflow-auto" ref={messagesContainerRef}>
          <div className="max-w-4xl mx-auto px-3 sm:px-4 lg:px-6 py-4 sm:py-6 lg:py-8">
            {/* History Messages - Hidden in focus mode */}
            <div
              className={`space-y-4 sm:space-y-6 lg:space-y-8 transition-all duration-300 ${
                focusMode ? 'opacity-0 h-0 overflow-hidden' : 'opacity-100'
              }`}
            >
              {historyMessages.map((message, index) => {
                const isLastUserMessage = !focusMode && message.role === 'user' &&
                  index === messages.length - 1 ||
                  (index === messages.length - 2 && messages[messages.length - 1]?.role === 'assistant');

                return (
                  <div
                    key={index}
                    ref={isLastUserMessage ? lastUserMessageRef : null}
                  >
                    <ChatMessageComponent
                      message={message}
                      index={index}
                      onCreateSubBranch={handleCreateSubBranchWithLoading}
                      onSaveMessage={handleSaveMessage}
                      isCreatingBranch={isCreatingBranch}
                    />
                  </div>
                );
              })}

              {!focusMode && (
                <>
                  {/* Responsive Typing Indicator - only show when not streaming */}
                  {isSending && !streamingMessage && (
                    <div className="flex items-start space-x-2 sm:space-x-4">
                      <div className="flex-1 max-w-xs sm:max-w-lg lg:max-w-3xl">
                        <div className="bg-learning-cream dark:bg-gray-800 rounded-xl sm:rounded-2xl px-3 sm:px-4 py-2 sm:py-3 transition-colors duration-300">
                          <div className="flex items-center space-x-2">
                            <div className="flex space-x-1">
                              <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-gray-400 dark:bg-gray-500 rounded-full animate-bounce transition-colors duration-300" style={{ animationDelay: '0ms' }} />
                              <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-gray-400 dark:bg-gray-500 rounded-full animate-bounce transition-colors duration-300" style={{ animationDelay: '150ms' }} />
                              <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-gray-400 dark:bg-gray-500 rounded-full animate-bounce transition-colors duration-300" style={{ animationDelay: '300ms' }} />
                            </div>
                            <span className="text-xs sm:text-sm text-gray-500">Thinking...</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Focus Mode: Pinned Prompt and Active Response */}
            {focusMode && currentPrompt && (
              <div className="space-y-4 sm:space-y-6 lg:space-y-8 animate-in fade-in duration-300">
                {/* User Prompt */}
                <div>
                  <ChatMessageComponent
                    message={currentPrompt}
                    index={messages.length - 1}
                    onCreateSubBranch={handleCreateSubBranchWithLoading}
                    onSaveMessage={handleSaveMessage}
                    isCreatingBranch={isCreatingBranch}
                  />
                </div>

                {/* Active Streaming Response */}
                {streamingMessage && (
                  <ChatMessageComponent
                    key="streaming"
                    message={streamingMessage}
                    index={messages.length}
                    onCreateSubBranch={handleCreateSubBranchWithLoading}
                    onSaveMessage={handleSaveMessage}
                    isCreatingBranch={isCreatingBranch}
                    isStreaming={true}
                  />
                )}

                {/* AI Thinking Indicator in focus mode */}
                {isSending && !streamingMessage && (
                  <div className="flex items-start space-x-2 sm:space-x-4">
                    <div className="flex-1 max-w-xs sm:max-w-lg lg:max-w-3xl">
                      <div className="bg-learning-cream dark:bg-gray-800 rounded-xl sm:rounded-2xl px-3 sm:px-4 py-2 sm:py-3 transition-colors duration-300">
                        <div className="flex items-center space-x-2">
                          <div className="flex space-x-1">
                            <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-gray-400 dark:bg-gray-500 rounded-full animate-bounce transition-colors duration-300" style={{ animationDelay: '0ms' }} />
                            <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-gray-400 dark:bg-gray-500 rounded-full animate-bounce transition-colors duration-300" style={{ animationDelay: '150ms' }} />
                            <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-gray-400 dark:bg-gray-500 rounded-full animate-bounce transition-colors duration-300" style={{ animationDelay: '300ms' }} />
                          </div>
                          <span className="text-xs sm:text-sm text-gray-500">Thinking...</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Responsive Input Area */}
        <div className="bg-learning-cream/95 dark:bg-gray-900/95 backdrop-blur-sm transition-colors duration-300">
          <div className="max-w-4xl mx-auto px-3 sm:px-4 lg:px-6 pt-4 sm:pt-6 pb-2 sm:pb-3">
            <div className="relative">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Ask a follow-up question..."
                className="w-full px-3 sm:px-4 pt-2.5 sm:pt-3 pb-11 sm:pb-12 bg-learning-cream/50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-600 rounded-lg sm:rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all duration-200 placeholder-gray-400 dark:placeholder-gray-500 text-sm sm:text-base shadow-sm text-gray-900 dark:text-gray-100"
                rows={1}
                style={{ minHeight: '44px', maxHeight: '120px' }}
                disabled={isSending}
                onInput={(e) => {
                  const target = e.target as HTMLTextAreaElement;
                  target.style.height = 'auto';
                  target.style.height = Math.min(target.scrollHeight, 120) + 'px';
                }}
              />
              {/* Bottom Bar with Model Selector and Send Button */}
              <div className="absolute bottom-1.5 sm:bottom-2 left-2 sm:left-3 right-2 sm:right-3 flex items-center justify-between gap-2">
                {/* Model Selector - Left Side */}
                <ModelSelector
                  selectedModel={selectedModel}
                  onModelChange={setSelectedModel}
                  disabled={isSending}
                  variant="inline"
                />
                {/* Send Button - Right Side */}
                <button
                  onClick={handleSend}
                  disabled={!input.trim() || isSending}
                  className="p-1.5 sm:p-2 bg-primary-500 text-white rounded-md sm:rounded-lg hover:bg-primary-600 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200 disabled:hover:bg-primary-500 flex-shrink-0"
                  title="Send message (Enter)"
                >
                  <Send className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}