'use client';

import { useState, useRef, useEffect } from 'react';
import { Send } from 'lucide-react';
import { ChatMessage } from '@/types/branch';
import ChatMessageComponent from './ChatMessage';
import BranchCreationSkeleton from '@/components/ui/BranchCreationSkeleton';
import SharingToolbar from './SharingToolbar';

interface SessionChatProps {
  sessionId: string;
  sessionTitle: string;
  initialMessages: ChatMessage[];
  onSendMessage: (message: string, onStreamingUpdate?: (partialContent: string) => void) => Promise<string>;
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
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isCreatingBranch, setIsCreatingBranch] = useState(false);
  const [streamingMessage, setStreamingMessage] = useState<ChatMessage | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    scrollToBottom();
  }, [messages, streamingMessage]);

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
        }
      );

      // Final assistant message will be updated by the parent component
      // Clear streaming state
      setStreamingMessage(null);
    } catch (error) {
      console.error('Error sending message:', error);
      setStreamingMessage(null);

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
          <div className="flex-1 overflow-auto">
            <div className="max-w-4xl mx-auto px-3 sm:px-4 lg:px-6 py-4 sm:py-6 lg:py-8">
              {/* Sharing Toolbar */}
              {userPermissions && (
                <SharingToolbar
                  sessionId={sessionId}
                  sessionTitle={sessionTitle}
                  isShared={isShared}
                  shareSettings={shareSettings}
                  userPermissions={userPermissions}
                  onSharedStateChange={onSharedStateChange}
                  onLeaveSession={onLeaveSession}
                />
              )}

              <div className="space-y-4 sm:space-y-6 lg:space-y-8">
                {messages.map((message, index) => (
                  <ChatMessageComponent
                    key={index}
                    message={message}
                    index={index}
                    onCreateSubBranch={handleCreateBranchWithLoading}
                    onSaveMessage={handleSaveMessage}
                    isCreatingBranch={isCreatingBranch}
                  />
                ))}

                {/* Streaming Message */}
                {streamingMessage && (
                  <ChatMessageComponent
                    key="streaming"
                    message={streamingMessage}
                    index={messages.length}
                    onCreateSubBranch={handleCreateBranchWithLoading}
                    onSaveMessage={handleSaveMessage}
                    isCreatingBranch={isCreatingBranch}
                    isStreaming={true}
                  />
                )}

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

                <div ref={messagesEndRef} />
              </div>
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
                  placeholder="Continue the conversation..."
                  className="w-full px-3 sm:px-4 py-2.5 sm:py-3 pr-10 sm:pr-12 bg-learning-cream/50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-600 rounded-lg sm:rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all duration-200 placeholder-gray-400 dark:placeholder-gray-500 text-sm sm:text-base shadow-sm text-gray-900 dark:text-gray-100"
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
            </div>
          </div>
        </div>
      </div>
    </>
  );
}