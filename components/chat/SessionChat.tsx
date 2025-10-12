'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Send, Settings, SquarePen } from 'lucide-react';
import { ChatMessage } from '@/types/branch';
import ChatMessageComponent from './ChatMessage';
import BranchCreationSkeleton from '@/components/ui/BranchCreationSkeleton';
import { useSocket } from '@/lib/hooks/useSocket';
import { useSession } from 'next-auth/react';
import QueueStatus from './QueueStatus';
import { useRouter } from 'next/navigation';
import ModelSelector, { ModelType } from './ModelSelector';

interface SessionChatProps {
  sessionId: string;
  sessionTitle: string;
  initialMessages: ChatMessage[];
  onSendMessage: (message: string, onStreamingUpdate?: (partialContent: string) => void, model?: string) => Promise<string>;
  onSaveMessages: (messageIds: string[]) => Promise<void>;
  onCreateBranch?: (question: string, contextResponse?: string) => Promise<void>;
  isLoading?: boolean;
  // Sharing props
  isShared?: boolean;
  shareSettings?: {
    allowInvites: boolean;
    maxParticipants: number;
    participantPermissions: {
      canInviteOthers: boolean;
      canModifySession: boolean;
    };
  };
  userPermissions?: {
    canRead: boolean;
    canWrite: boolean;
    canInvite: boolean;
    canModify: boolean;
    canRemoveParticipants: boolean;
    role: 'owner' | 'admin' | 'member' | null;
  };
  onSharedStateChange?: (isShared: boolean, shareSettings?: unknown) => void;
  onLeaveSession?: () => void;
}

export default function SessionChat({
  sessionId,
  sessionTitle,
  initialMessages,
  onSendMessage,
  onSaveMessages,
  onCreateBranch,
  isShared = false,
  shareSettings,
  userPermissions,
  onSharedStateChange,
  onLeaveSession,
}: SessionChatProps) {
  const router = useRouter();
  const { data: session } = useSession();
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isCreatingBranch, setIsCreatingBranch] = useState(false);
  const [streamingMessage, setStreamingMessage] = useState<ChatMessage | null>(null);
  const [typingTimeout, setTypingTimeout] = useState<NodeJS.Timeout | null>(null);
  const [focusMode, setFocusMode] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const lastUserMessageRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const isInitialLoad = useRef(true);
  const [selectedModel, setSelectedModel] = useState<ModelType>('llama-3.1-8b-instant');

  // Real-time socket integration
  const { isConnected, typingUsers, emitTyping } = useSocket({
    sessionId,
    onNewMessage: useCallback((message: ChatMessage) => {
      // Only add messages from other users to avoid duplicates
      if (message.user?.email !== session?.user?.email) {
        setMessages(prev => {
          // Check if message already exists
          const exists = prev.some(m => m._id === message._id);
          if (!exists) {
            return [...prev, message];
          }
          return prev;
        });
      }
    }, [session?.user?.email]),
    onMessageSaved: useCallback((messageId: string) => {
      setMessages(prev =>
        prev.map(msg =>
          msg._id === messageId ? { ...msg, saved: true } : msg
        )
      );
    }, []),
    onParticipantJoined: useCallback((userEmail: string) => {
      console.log(`${userEmail} joined the session`);
    }, []),
    onParticipantLeft: useCallback((userEmail: string) => {
      console.log(`${userEmail} left the session`);
    }, []),
  });

  // Save scroll position before unload
  useEffect(() => {
    const saveScrollPosition = () => {
      if (messagesContainerRef.current) {
        sessionStorage.setItem(
          `scroll-${sessionId}`,
          messagesContainerRef.current.scrollTop.toString()
        );
      }
    };

    window.addEventListener('beforeunload', saveScrollPosition);
    return () => window.removeEventListener('beforeunload', saveScrollPosition);
  }, [sessionId]);

  // Restore scroll position on initial load, then auto-scroll for new messages
  useEffect(() => {
    if (isInitialLoad.current) {
      // On initial load, restore saved scroll position
      const savedScroll = sessionStorage.getItem(`scroll-${sessionId}`);
      if (savedScroll && messagesContainerRef.current) {
        messagesContainerRef.current.scrollTop = parseInt(savedScroll, 10);
        sessionStorage.removeItem(`scroll-${sessionId}`);
      }
      isInitialLoad.current = false;
    } else {
      // For subsequent updates (new messages), auto-scroll
      if (!focusMode) {
        scrollToBottom();
      }
    }
  }, [messages, streamingMessage, focusMode, sessionId]);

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

  const handleTyping = useCallback((value: string) => {
    setInput(value);

    if (isShared && emitTyping) {
      emitTyping(true);

      // Clear existing timeout
      if (typingTimeout) {
        clearTimeout(typingTimeout);
      }

      // Set new timeout to stop typing indicator
      const timeout = setTimeout(() => {
        emitTyping(false);
      }, 2000);

      setTypingTimeout(timeout);
    }
  }, [isShared, emitTyping, typingTimeout]);

  const handleSend = async () => {
    if (!input.trim() || isSending) return;

    // Stop typing indicator
    if (isShared && emitTyping) {
      emitTyping(false);
      if (typingTimeout) {
        clearTimeout(typingTimeout);
        setTypingTimeout(null);
      }
    }

    const userMessage: ChatMessage = {
      role: 'user',
      content: input.trim(),
      timestamp: new Date(),
      saved: false,
      user: session?.user ? {
        id: session.user.email || '',
        name: session.user.name || undefined,
        email: session.user.email || '',
        image: session.user.image || undefined,
      } : undefined,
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

  const handleCreateBranchWithLoading = async (question: string, contextResponse?: string) => {
    if (!onCreateBranch) return;

    setIsCreatingBranch(true);
    try {
      await onCreateBranch(question, contextResponse);
    } catch (error) {
      console.error('Error creating branch:', error);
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

      <div className="min-h-screen bg-learning-cream dark:bg-gray-900 transition-colors duration-300">
        {/* Chat Interface */}
        <div className="flex flex-col h-screen bg-learning-cream dark:bg-gray-900 transition-colors duration-300">
          {/* Responsive Messages Container */}
          <div className="flex-1 overflow-auto" ref={messagesContainerRef}>
            {/* Action Icons - Full Width Container on Desktop */}
            {!focusMode && (
              <div className="px-3 sm:px-4 lg:px-6 py-4 sm:py-6 lg:py-8 lg:pb-0">
                <div className="mb-8 flex items-center justify-end gap-2">
                  <button
                    onClick={() => router.push('/chat')}
                    className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors duration-200"
                    title="New Chat"
                  >
                    <SquarePen className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                  </button>
                  <button
                    onClick={() => router.push(`/chat/${sessionId}/settings`)}
                    className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors duration-200"
                    title="Session Settings"
                  >
                    <Settings className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                  </button>
                </div>
              </div>
            )}

            {/* Messages Container - Centered on Desktop */}
            <div className="max-w-4xl mx-auto px-3 sm:px-4 lg:px-6 lg:py-8">
              {/* Queue Status */}
              {!focusMode && (
                <QueueStatus
                  sessionId={sessionId}
                  isShared={isShared}
                  isVisible={!isSending && !streamingMessage}
                />
              )}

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
                        onCreateSubBranch={handleCreateBranchWithLoading}
                        onSaveMessage={handleSaveMessage}
                        isCreatingBranch={isCreatingBranch}
                        isSharedSession={isShared}
                      />
                    </div>
                  );
                })}

                {!focusMode && (
                  <>
                    {/* Live Typing Indicators for other participants */}
                    {isShared && typingUsers.length > 0 && (
                      <div className="flex items-start space-x-2 sm:space-x-4">
                        <div className="flex-1 max-w-xs sm:max-w-lg lg:max-w-3xl">
                          <div className="bg-blue-50 dark:bg-gray-800 rounded-xl sm:rounded-2xl px-3 sm:px-4 py-2 sm:py-3 transition-colors duration-300">
                            <div className="flex items-center space-x-2">
                              <div className="flex space-x-1">
                                <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-blue-400 dark:bg-blue-500 rounded-full animate-bounce transition-colors duration-300" style={{ animationDelay: '0ms' }} />
                                <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-blue-400 dark:bg-blue-500 rounded-full animate-bounce transition-colors duration-300" style={{ animationDelay: '150ms' }} />
                                <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-blue-400 dark:bg-blue-500 rounded-full animate-bounce transition-colors duration-300" style={{ animationDelay: '300ms' }} />
                              </div>
                              <span className="text-xs sm:text-sm text-blue-600 dark:text-blue-400">
                                {typingUsers.length === 1
                                  ? `${typingUsers[0]} is typing...`
                                  : `${typingUsers.length} people are typing...`
                                }
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* AI Thinking Indicator - only show when not streaming */}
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
                              <span className="text-xs sm:text-sm text-gray-500">AI is thinking...</span>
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
                      onCreateSubBranch={handleCreateBranchWithLoading}
                      onSaveMessage={handleSaveMessage}
                      isCreatingBranch={isCreatingBranch}
                      isSharedSession={isShared}
                    />
                  </div>

                  {/* Active Streaming Response */}
                  {streamingMessage && (
                    <ChatMessageComponent
                      key="streaming"
                      message={streamingMessage}
                      index={messages.length}
                      onCreateSubBranch={handleCreateBranchWithLoading}
                      onSaveMessage={handleSaveMessage}
                      isCreatingBranch={isCreatingBranch}
                      isStreaming={true}
                      isSharedSession={isShared}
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
                            <span className="text-xs sm:text-sm text-gray-500">AI is thinking...</span>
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
                  onChange={(e) => handleTyping(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Continue the conversation..."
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
      </div>
    </>
  );
}