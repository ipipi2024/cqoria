'use client';

import { useState } from 'react';
import { User, Bot, Check, GitBranch, Copy, Save } from 'lucide-react';
import { ChatMessage } from '@/types/branch';
import BranchQuestionModal from './BranchQuestionModal';
import { Button } from '@/components/ui/button';
import { Caption } from '@/components/ui/typography';

interface ChatMessageProps {
  message: ChatMessage;
  index: number;
  isSelected: boolean;
  onToggleSelect: () => void;
  onCreateSubBranch?: (question: string, contextResponse?: string) => Promise<void>;
  onSaveMessage?: (index: number) => Promise<void>;
  isCreatingBranch?: boolean;
}

export default function ChatMessageComponent({
  message,
  index,
  isSelected,
  onToggleSelect,
  onCreateSubBranch,
  onSaveMessage,
  isCreatingBranch = false,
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
      <div className={`flex items-start space-x-2 sm:space-x-4 ${isUser ? 'flex-row-reverse space-x-reverse' : ''}`}>
        {/* Responsive Avatar */}
        <div className={`w-6 h-6 sm:w-8 sm:h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-1 ${
          isUser
            ? 'bg-gradient-to-br from-primary-500 to-primary-600 text-white'
            : 'bg-gradient-to-br from-primary-100 to-primary-200'
        }`}>
          {isUser ? (
            <User className="w-3 h-3 sm:w-4 sm:h-4" />
          ) : (
            <Bot className="w-3 h-3 sm:w-4 sm:h-4 text-primary-600" />
          )}
        </div>

        {/* Responsive Message Content */}
        <div className={`flex-1 max-w-[85%] sm:max-w-lg lg:max-w-3xl ${isUser ? 'text-right' : ''}`}>
          <div
            className={`group/message ${
              isUser
                ? 'bg-primary-500 text-white rounded-xl sm:rounded-2xl rounded-tr-sm sm:rounded-tr-md'
                : 'bg-white text-gray-900 rounded-xl sm:rounded-2xl rounded-tl-sm sm:rounded-tl-md border border-gray-100'
            } px-3 sm:px-4 py-2.5 sm:py-3 shadow-sm transition-all duration-200 cursor-pointer hover:shadow-md ${
              isSelected ? 'ring-2 ring-primary-300 ring-opacity-50' : ''
            }`}
            onClick={onToggleSelect}
          >
            <div className={`text-sm sm:text-sm leading-relaxed whitespace-pre-wrap break-words ${
              isUser ? 'text-white' : 'text-gray-900'
            }`}>
              {message.content}
            </div>

            {/* Responsive Message metadata */}
            <div className={`flex items-center justify-between mt-2 pt-2 border-t ${
              isUser
                ? 'border-primary-400 border-opacity-30'
                : 'border-gray-200'
            }`}>
              <div className={`text-xs ${
                isUser ? 'text-primary-100' : 'text-gray-500'
              }`}>
                {formatTimestamp(message.timestamp)}
              </div>

              <div className="flex items-center space-x-1 sm:space-x-2">
                {message.saved && (
                  <div className={`flex items-center space-x-1 text-xs ${
                    isUser ? 'text-primary-100' : 'text-gray-500'
                  }`}>
                    <Check className="w-3 h-3" />
                    <span className="hidden sm:inline">Saved</span>
                  </div>
                )}
                {isSelected && (
                  <div className={`flex items-center space-x-1 text-xs ${
                    isUser ? 'text-primary-100' : 'text-gray-500'
                  }`}>
                    <Check className="w-3 h-3" />
                    <span className="hidden sm:inline">Selected</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Responsive Action buttons */}
          {showActions && (
            <div className={`flex items-center flex-wrap gap-1 sm:gap-1 mt-2 opacity-0 group-hover:opacity-100 group-active:opacity-100 transition-opacity duration-200 ${
              isUser ? 'justify-end' : 'justify-start'
            }`}>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleCopy}
                title="Copy message"
                className="h-7 sm:h-8 px-1.5 sm:px-2 text-gray-500 hover:text-gray-700 hover:bg-white hover:shadow-sm text-xs border border-transparent hover:border-gray-200"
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
                      : 'text-gray-500 hover:text-gray-700 hover:bg-white hover:shadow-sm hover:border-gray-200'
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
                  className="h-7 sm:h-8 px-1.5 sm:px-2 text-primary-600 hover:text-primary-700 hover:bg-white hover:shadow-sm text-xs border border-transparent hover:border-primary-200"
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