'use client';

import { useState } from 'react';
import { Bot, Check, GitBranch, Copy, Save, User } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { ChatMessage } from '@/types/branch';
import BranchQuestionModal from './BranchQuestionModal';
import { Button } from '@/components/ui/button';
import { Caption } from '@/components/ui/typography';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { Components } from 'react-markdown';
import CodeBlock from './CodeBlock';

interface ChatMessageProps {
  message: ChatMessage;
  index: number;
  onCreateSubBranch?: (question: string, contextResponse?: string) => Promise<void>;
  onSaveMessage?: (messageId: string) => Promise<void>;
  isCreatingBranch?: boolean;
  isStreaming?: boolean;
  isSharedSession?: boolean;
}

export default function ChatMessageComponent({
  message,
  index,
  onCreateSubBranch,
  onSaveMessage,
  isCreatingBranch = false,
  isStreaming = false,
  isSharedSession = false,
}: ChatMessageProps) {
  const { data: session } = useSession();
  const [showActions, setShowActions] = useState(false);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showBranchModal, setShowBranchModal] = useState(false);

  const formatTimestamp = (timestamp: Date) => {
    return new Date(timestamp).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy text:', error);
    }
  };

  const handleCreateSubBranch = () => {
    setShowBranchModal(true);
  };

  const handleBranchQuestionSelect = (question: string) => {
    if (onCreateSubBranch) {
      setShowBranchModal(false); // Close modal before starting branch creation
      onCreateSubBranch(question, message.content);
    }
  };

  const handleSaveMessage = async () => {
    if (onSaveMessage && !message.saved && message._id) {
      setSaving(true);
      try {
        await onSaveMessage(message._id);
      } catch (error) {
        console.error('Failed to save message:', error);
      } finally {
        setSaving(false);
      }
    }
  };

  const isUser = message.role === 'user';
  const isCurrentUser = session?.user?.email === message.user?.email;

  const getDisplayName = () => {
    if (!isUser) return null;
    if (!isSharedSession) return session?.user?.name;
    if (isCurrentUser) return 'You';
    return message.user?.name || message.user?.email?.split('@')[0] || 'Anonymous';
  };

  const getUserAvatar = () => {
    if (!isUser || !isSharedSession) return null;

    if (message.user?.image) {
      return (
        <img
          src={message.user.image}
          alt={message.user.name || message.user.email}
          className="w-6 h-6 rounded-full object-cover"
        />
      );
    }

    return (
      <div className="w-6 h-6 rounded-full bg-primary-500 flex items-center justify-center text-white text-xs font-medium">
        {(message.user?.name?.[0] || message.user?.email?.[0] || '?').toUpperCase()}
      </div>
    );
  };

  return (
    <div
      className="group relative"
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
      onTouchStart={() => setShowActions(true)}
    >
      <style jsx>{`
        @keyframes blink {
          0%, 50% { opacity: 1; }
          51%, 100% { opacity: 0; }
        }
      `}</style>
      <div className={`flex items-start space-x-2 ${isUser ? 'flex-row-reverse space-x-reverse' : ''}`}>
        {/* Avatar for shared sessions */}
        {isSharedSession && isUser && (
          <div className="flex-shrink-0 mt-1">
            {getUserAvatar()}
          </div>
        )}

        {/* AI Bot Avatar */}
        {!isUser && (
          <div className="flex-shrink-0 mt-1">
            <div className="w-6 h-6 rounded-full bg-blue-500 flex items-center justify-center">
              <Bot className="w-4 h-4 text-white" />
            </div>
          </div>
        )}
        {/* Responsive Message Content */}
        <div className={`flex-1 min-w-0 max-w-[85%] sm:max-w-3xl ${isUser ? 'flex flex-col items-end' : 'flex flex-col items-start'}`}>
          {/* User name label - enhanced for shared sessions */}
          {isUser && getDisplayName() && (
            <div className={`mb-1 text-xs font-medium flex items-center space-x-1 ${
              isUser ? 'flex-row-reverse space-x-reverse' : ''
            }`}>
              <span className={`${
                isCurrentUser
                  ? 'text-primary-600 dark:text-primary-400'
                  : 'text-gray-600 dark:text-gray-400'
              }`}>
                {getDisplayName()}
              </span>
              {isSharedSession && !isCurrentUser && (
                <User className="w-3 h-3 text-gray-400" />
              )}
            </div>
          )}

          {/* AI assistant label */}
          {!isUser && (
            <div className="mb-1 text-xs text-blue-600 dark:text-blue-400 font-medium">
              AI Assistant
            </div>
          )}
          <div
            className={`group/message inline-block max-w-full overflow-hidden ${
              isUser
                ? 'bg-amber-50 dark:bg-gray-900 text-gray-900 dark:text-white rounded-xl sm:rounded-2xl rounded-tr-sm sm:rounded-tr-md'
                : 'bg-learning-cream dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-xl sm:rounded-2xl rounded-tl-sm sm:rounded-tl-md transition-colors duration-300'
            } px-3 sm:px-4 py-2.5 sm:py-3`}
          >
            <div className={`text-sm sm:text-base leading-relaxed break-words overflow-hidden ${
              isUser ? 'text-gray-900 dark:text-white' : 'text-gray-900 dark:text-gray-100'
            }`}>
              {isUser ? (
                <div className="whitespace-pre-wrap">{message.content}</div>
              ) : (
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    code: ({ inline, className, children, ...props }: any) => {
                      const match = /language-(\w+)/.exec(className || '');
                      const language = match ? match[1] : '';

                      return !inline && language ? (
                        <CodeBlock language={language}>
                          {String(children).replace(/\n$/, '')}
                        </CodeBlock>
                      ) : (
                        <code
                          className="bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 px-1.5 py-0.5 rounded text-xs sm:text-sm font-mono transition-colors duration-300 break-all"
                          {...props}
                        >
                          {children}
                        </code>
                      );
                    },
                    pre: ({ children }) => <div>{children}</div>,
                    p: ({ children }) => <p className="mb-3 last:mb-0 break-words">{children}</p>,
                    h1: ({ children }) => <h1 className="text-lg sm:text-xl font-bold mb-3 mt-4 first:mt-0 break-words">{children}</h1>,
                    h2: ({ children }) => <h2 className="text-base sm:text-lg font-bold mb-2 mt-3 first:mt-0 break-words">{children}</h2>,
                    h3: ({ children }) => <h3 className="text-sm sm:text-base font-bold mb-2 mt-3 first:mt-0 break-words">{children}</h3>,
                    ul: ({ children }) => <ul className="list-disc pl-4 sm:pl-5 mb-3 space-y-1">{children}</ul>,
                    ol: ({ children }) => <ol className="list-decimal pl-4 sm:pl-5 mb-3 space-y-1">{children}</ol>,
                    li: ({ children }) => <li className="leading-relaxed break-words">{children}</li>,
                    blockquote: ({ children }) => (
                      <blockquote className="border-l-4 border-gray-300 dark:border-gray-600 pl-3 sm:pl-4 my-3 italic text-gray-700 dark:text-gray-300 transition-colors duration-300 break-words">
                        {children}
                      </blockquote>
                    ),
                    table: ({ children }) => (
                      <div className="overflow-x-auto my-3 w-full" style={{ maxWidth: '100%' }}>
                        <table className="border border-gray-200 dark:border-gray-700 rounded-lg" style={{ minWidth: 'max-content' }}>
                          {children}
                        </table>
                      </div>
                    ),
                    thead: ({ children }) => (
                      <thead className="bg-gray-50 dark:bg-gray-800 transition-colors duration-300">{children}</thead>
                    ),
                    th: ({ children }) => (
                      <th className="px-3 sm:px-4 py-2 text-left text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300 border-b border-gray-200 dark:border-gray-600 transition-colors duration-300 whitespace-nowrap">
                        {children}
                      </th>
                    ),
                    td: ({ children }) => (
                      <td className="px-3 sm:px-4 py-2 text-xs sm:text-sm text-gray-900 dark:text-gray-100 border-b border-gray-100 dark:border-gray-700 transition-colors duration-300 whitespace-nowrap">
                        {children}
                      </td>
                    ),
                    strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
                    em: ({ children }) => <em className="italic">{children}</em>,
                    a: ({ children, href }) => (
                      <a
                        href={href}
                        className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 underline break-all"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {children}
                      </a>
                    ),
                  }}
                >
                  {message.content}
                </ReactMarkdown>
              )}
              {isStreaming && !isUser && (
                <span className="inline-block w-2 h-4 bg-gray-400 dark:bg-gray-500 animate-pulse ml-1 transition-colors duration-300" style={{
                  animation: 'blink 1s infinite'
                }} />
              )}
            </div>

            {/* Message metadata - only show if saved */}
            {message.saved && (
              <div className={`flex items-center justify-end mt-2 pt-2 ${
                isUser
                  ? ''
                  : 'border-t border-gray-200'
              }`}>
                <div className={`flex items-center space-x-1 text-xs ${
                  isUser ? 'text-gray-600 dark:text-gray-300' : 'text-gray-500 dark:text-gray-400'
                }`}>
                  <Check className="w-3 h-3" />
                  <span className="hidden sm:inline">Saved</span>
                </div>
              </div>
            )}
          </div>

          {/* Responsive Action buttons */}
          {showActions && !isStreaming && (
            <div className="flex items-center flex-wrap gap-1 sm:gap-1 mt-2 opacity-0 group-hover:opacity-100 group-active:opacity-100 transition-opacity duration-200">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleCopy}
                title="Copy message"
                className="h-7 sm:h-8 px-1.5 sm:px-2 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-learning-cream dark:hover:bg-gray-700 hover:shadow-sm text-xs border border-transparent hover:border-gray-200 dark:hover:border-gray-600 transition-colors duration-300"
              >
                {copied ? <Check className="w-3 h-3 sm:w-4 sm:h-4" /> : <Copy className="w-3 h-3 sm:w-4 sm:h-4" />}
                <span className="ml-1 hidden sm:inline text-xs">{copied ? 'Copied' : 'Copy'}</span>
              </Button>

              {onSaveMessage && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleSaveMessage}
                  disabled={message.saved || saving}
                  title={message.saved ? "Message already saved" : "Save message"}
                  className={`h-7 sm:h-8 px-1.5 sm:px-2 text-xs border border-transparent ${
                    message.saved
                      ? 'text-green-600 dark:text-green-400 cursor-not-allowed'
                      : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-learning-cream dark:hover:bg-gray-700 hover:shadow-sm hover:border-gray-200 dark:hover:border-gray-600'
                  }`}
                >
                  {saving ? (
                    <div className="w-3 h-3 sm:w-4 sm:h-4 border border-gray-400 dark:border-gray-500 border-t-transparent rounded-full animate-spin" />
                  ) : message.saved ? (
                    <Check className="w-3 h-3 sm:w-4 sm:h-4" />
                  ) : (
                    <Save className="w-3 h-3 sm:w-4 sm:h-4" />
                  )}
                  <span className="ml-1 hidden sm:inline text-xs">
                    {saving ? 'Saving...' : message.saved ? 'Saved' : 'Save'}
                  </span>
                </Button>
              )}

              {!isUser && onCreateSubBranch && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleCreateSubBranch}
                  title="Create sub-branch from this response"
                  className="h-7 sm:h-8 px-1.5 sm:px-2 text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 hover:bg-learning-cream dark:hover:bg-gray-700 hover:shadow-sm text-xs border border-transparent hover:border-primary-200 dark:hover:border-primary-600 transition-colors duration-300"
                >
                  <GitBranch className="w-3 h-3 sm:w-4 sm:h-4" />
                  <span className="ml-1 hidden sm:inline text-xs">Branch</span>
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Branch Question Modal */}
      <BranchQuestionModal
        responseText={message.content}
        onQuestionSelect={handleBranchQuestionSelect}
        onClose={() => setShowBranchModal(false)}
        isVisible={showBranchModal}
        isCreatingBranch={isCreatingBranch}
      />
    </div>
  );
}