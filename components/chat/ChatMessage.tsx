'use client';

import { useState } from 'react';
import { User, Bot, Check, GitBranch, Copy, Save } from 'lucide-react';
import { ChatMessage } from '@/types/branch';
import BranchQuestionModal from './BranchQuestionModal';

interface ChatMessageProps {
  message: ChatMessage;
  index: number;
  isSelected: boolean;
  onToggleSelect: () => void;
  onCreateSubBranch?: (question: string, contextResponse?: string) => Promise<void>;
  onSaveMessage?: (index: number) => Promise<void>;
}

export default function ChatMessageComponent({
  message,
  index,
  isSelected,
  onToggleSelect,
  onCreateSubBranch,
  onSaveMessage,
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
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} group`}>
      <div
        className={`max-w-xs lg:max-w-md xl:max-w-lg relative ${
          isUser ? 'order-2' : 'order-1'
        }`}
        onMouseEnter={() => setShowActions(true)}
        onMouseLeave={() => setShowActions(false)}
      >
        {/* Message bubble */}
        <div
          className={`rounded-lg p-3 ${
            isUser
              ? 'bg-blue-500 text-white'
              : 'bg-gray-100 text-gray-800'
          } ${
            isSelected
              ? 'ring-2 ring-blue-400 ring-opacity-50'
              : ''
          } cursor-pointer transition-all`}
          onClick={onToggleSelect}
        >
          <div className="flex items-start space-x-2">
            <div className={`w-6 h-6 rounded-full flex items-center justify-center ${
              isUser ? 'bg-blue-600' : 'bg-gray-200'
            }`}>
              {isUser ? (
                <User className="w-3 h-3" />
              ) : (
                <Bot className="w-3 h-3" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm whitespace-pre-wrap break-words">
                {message.content}
              </p>
            </div>
          </div>

          {/* Message metadata */}
          <div className={`flex items-center justify-between mt-2 text-xs ${
            isUser ? 'text-blue-200' : 'text-gray-500'
          }`}>
            <span>{formatTimestamp(message.timestamp)}</span>
            <div className="flex items-center space-x-1">
              {message.saved && (
                <div className="flex items-center space-x-1">
                  <Check className="w-3 h-3" />
                  <span>Saved</span>
                </div>
              )}
              {isSelected && (
                <div className="flex items-center space-x-1">
                  <Check className="w-3 h-3" />
                  <span>Selected</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Action buttons */}
        {showActions && (
          <div className={`absolute top-0 ${
            isUser ? 'left-0 -translate-x-full' : 'right-0 translate-x-full'
          } flex items-center space-x-1 px-2 opacity-0 group-hover:opacity-100 transition-opacity`}>
            <button
              onClick={handleCopy}
              className="p-1 rounded bg-gray-200 hover:bg-gray-300 text-gray-600"
              title="Copy message"
            >
              {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
            </button>
            {onSaveMessage && (
              <button
                onClick={handleSaveMessage}
                disabled={message.saved || saving}
                className={`p-1 rounded text-gray-600 ${
                  message.saved
                    ? 'bg-green-100 text-green-600 cursor-not-allowed'
                    : 'bg-gray-200 hover:bg-gray-300'
                }`}
                title={message.saved ? "Message already saved" : "Save message"}
              >
                {saving ? (
                  <div className="w-3 h-3 border border-gray-400 border-t-transparent rounded-full animate-spin" />
                ) : message.saved ? (
                  <Check className="w-3 h-3" />
                ) : (
                  <Save className="w-3 h-3" />
                )}
              </button>
            )}
            {!isUser && onCreateSubBranch && (
              <button
                onClick={handleCreateSubBranch}
                className="p-1 rounded bg-gray-200 hover:bg-gray-300 text-gray-600"
                title="Create sub-branch from this response"
              >
                <GitBranch className="w-3 h-3" />
              </button>
            )}
          </div>
        )}

        {/* Branch Question Modal */}
        <BranchQuestionModal
          responseText={message.content}
          onQuestionSelect={handleBranchQuestionSelect}
          onClose={() => setShowBranchModal(false)}
          isVisible={showBranchModal}
        />
      </div>
    </div>
  );
}