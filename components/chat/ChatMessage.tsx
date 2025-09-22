'use client';

import { useState } from 'react';
import { User, Bot, Check, GitBranch, Copy, Save } from 'lucide-react';
import { ChatMessage } from '@/types/branch';
import BranchQuestionModal from './BranchQuestionModal';
import { Button } from '@/components/ui/button';
import { Caption } from '@/components/ui/typography';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import remarkGfm from 'remark-gfm';
import type { Components } from 'react-markdown';

interface ChatMessageProps {
  message: ChatMessage;
  index: number;
  onCreateSubBranch?: (question: string, contextResponse?: string) => Promise<void>;
  onSaveMessage?: (index: number) => Promise<void>;
  isCreatingBranch?: boolean;
  isStreaming?: boolean;
}

export default function ChatMessageComponent({
  message,
  index,
  onCreateSubBranch,
  onSaveMessage,
  isCreatingBranch = false,
  isStreaming = false,
}: ChatMessageProps) {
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
    if (onSaveMessage && !message.saved) {
      setSaving(true);
      try {
        await onSaveMessage(index);
      } catch (error) {
        console.error('Failed to save message:', error);
      } finally {
        setSaving(false);
      }
    }
  };

  const isUser = message.role === 'user';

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
      <div className={`flex items-start space-x-2 sm:space-x-4 ${isUser ? 'flex-row-reverse space-x-reverse' : ''}`}>
        {/* Responsive Avatar - Only show for user messages */}
        {isUser && (
          <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-1 bg-gradient-to-br from-primary-500 to-primary-600 text-white">
            <User className="w-3 h-3 sm:w-4 sm:h-4" />
          </div>
        )}

        {/* Responsive Message Content */}
        <div className={`flex-1 max-w-[85%] sm:max-w-lg lg:max-w-3xl ${isUser ? 'flex flex-col items-end' : 'flex flex-col items-start'}`}>
          <div
            className={`group/message inline-block ${
              isUser
                ? 'bg-primary-500 text-white rounded-xl sm:rounded-2xl rounded-tr-sm sm:rounded-tr-md'
                : 'bg-learning-cream text-gray-900 rounded-xl sm:rounded-2xl rounded-tl-sm sm:rounded-tl-md'
            } px-3 sm:px-4 py-2.5 sm:py-3 ${isUser ? 'shadow-sm transition-all duration-200 hover:shadow-md' : ''}`}
          >
            <div className={`text-base sm:text-base leading-relaxed break-words ${
              isUser ? 'text-white' : 'text-gray-900'
            }`}>
              {isUser ? (
                <div className="whitespace-pre-wrap">{message.content}</div>
              ) : (
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    code: ({ inline, className, children, ...props }) => {
                      const match = /language-(\w+)/.exec(className || '');
                      const language = match ? match[1] : '';

                      return !inline && language ? (
                        <div className="my-3">
                          <SyntaxHighlighter
                            {...props}
                            style={oneDark}
                            language={language}
                            PreTag="div"
                            className="rounded-lg !bg-gray-900 !text-sm"
                            showLineNumbers={true}
                            wrapLines={true}
                            customStyle={{
                              margin: 0,
                              padding: '1rem',
                              fontSize: '0.875rem',
                              lineHeight: '1.5',
                            }}
                          >
                            {String(children).replace(/\n$/, '')}
                          </SyntaxHighlighter>
                        </div>
                      ) : (
                        <code
                          className="bg-gray-100 text-gray-800 px-1.5 py-0.5 rounded text-sm font-mono"
                          {...props}
                        >
                          {children}
                        </code>
                      );
                    },
                    pre: ({ children }) => <div>{children}</div>,
                    p: ({ children }) => <p className="mb-3 last:mb-0">{children}</p>,
                    h1: ({ children }) => <h1 className="text-xl font-bold mb-3 mt-4 first:mt-0">{children}</h1>,
                    h2: ({ children }) => <h2 className="text-lg font-bold mb-2 mt-3 first:mt-0">{children}</h2>,
                    h3: ({ children }) => <h3 className="text-base font-bold mb-2 mt-3 first:mt-0">{children}</h3>,
                    ul: ({ children }) => <ul className="list-disc pl-5 mb-3 space-y-1">{children}</ul>,
                    ol: ({ children }) => <ol className="list-decimal pl-5 mb-3 space-y-1">{children}</ol>,
                    li: ({ children }) => <li className="leading-relaxed">{children}</li>,
                    blockquote: ({ children }) => (
                      <blockquote className="border-l-4 border-gray-300 pl-4 my-3 italic text-gray-700">
                        {children}
                      </blockquote>
                    ),
                    table: ({ children }) => (
                      <div className="overflow-x-auto my-3">
                        <table className="min-w-full border border-gray-200 rounded-lg">
                          {children}
                        </table>
                      </div>
                    ),
                    thead: ({ children }) => (
                      <thead className="bg-gray-50">{children}</thead>
                    ),
                    th: ({ children }) => (
                      <th className="px-3 py-2 text-left text-sm font-medium text-gray-700 border-b border-gray-200">
                        {children}
                      </th>
                    ),
                    td: ({ children }) => (
                      <td className="px-3 py-2 text-sm text-gray-900 border-b border-gray-100">
                        {children}
                      </td>
                    ),
                    strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
                    em: ({ children }) => <em className="italic">{children}</em>,
                    a: ({ children, href }) => (
                      <a
                        href={href}
                        className="text-blue-600 hover:text-blue-800 underline"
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
                <span className="inline-block w-2 h-4 bg-gray-400 animate-pulse ml-1" style={{
                  animation: 'blink 1s infinite'
                }} />
              )}
            </div>

            {/* Message metadata - only show if saved */}
            {message.saved && (
              <div className={`flex items-center justify-end mt-2 pt-2 border-t ${
                isUser
                  ? 'border-primary-400 border-opacity-30'
                  : 'border-gray-200'
              }`}>
                <div className={`flex items-center space-x-1 text-xs ${
                  isUser ? 'text-primary-100' : 'text-gray-500'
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
                className="h-7 sm:h-8 px-1.5 sm:px-2 text-gray-500 hover:text-gray-700 hover:bg-learning-cream hover:shadow-sm text-xs border border-transparent hover:border-gray-200"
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
                      ? 'text-green-600 cursor-not-allowed'
                      : 'text-gray-500 hover:text-gray-700 hover:bg-learning-cream hover:shadow-sm hover:border-gray-200'
                  }`}
                >
                  {saving ? (
                    <div className="w-3 h-3 sm:w-4 sm:h-4 border border-gray-400 border-t-transparent rounded-full animate-spin" />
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
                  className="h-7 sm:h-8 px-1.5 sm:px-2 text-primary-600 hover:text-primary-700 hover:bg-learning-cream hover:shadow-sm text-xs border border-transparent hover:border-primary-200"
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