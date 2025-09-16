'use client';

import { useState } from 'react';
import { User, Bot, Check, GitBranch, Copy, Save } from 'lucide-react';
import { ChatMessage } from '@/types/branch';
import BranchQuestionModal from './BranchQuestionModal';
import { Button } from '@/components/ui/button';
import { BodyText, Caption } from '@/components/ui/typography';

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
          className={`rounded-learning p-3 ${
            isUser
              ? 'bg-primary-500 text-white'
              : 'bg-learning-sage-light text-text-primary'
          } ${
            isSelected
              ? 'ring-2 ring-primary-400 ring-opacity-50'
              : ''
          } cursor-pointer transition-all`}
          onClick={onToggleSelect}
        >
          <div className="flex items-start space-x-2">
            <div className={`w-6 h-6 rounded-full flex items-center justify-center ${
              isUser ? 'bg-primary-600' : 'bg-primary-100'
            }`}>
              {isUser ? (
                <User className="w-3 h-3" />
              ) : (
                <Bot className="w-3 h-3 text-primary-600" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <BodyText variant="body-sm" className={`whitespace-pre-wrap break-words ${
                isUser ? 'text-white' : 'text-text-primary'
              }`}>
                {message.content}
              </BodyText>
            </div>
          </div>

          {/* Message metadata */}
          <div className={`flex items-center justify-between mt-2 ${
            isUser ? 'text-primary-200' : 'text-text-muted'
          }`}>
            <Caption className={isUser ? 'text-primary-200' : 'text-text-muted'}>
              {formatTimestamp(message.timestamp)}
            </Caption>
            <div className="flex items-center space-x-1">
              {message.saved && (
                <div className="flex items-center space-x-1">
                  <Check className="w-3 h-3" />
                  <Caption className={isUser ? 'text-primary-200' : 'text-text-muted'}>Saved</Caption>
                </div>
              )}
              {isSelected && (
                <div className="flex items-center space-x-1">
                  <Check className="w-3 h-3" />
                  <Caption className={isUser ? 'text-primary-200' : 'text-text-muted'}>Selected</Caption>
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
            <Button
              variant="outline"
              size="icon-sm"
              onClick={handleCopy}
              title="Copy message"
              className="h-6 w-6"
            >
              {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
            </Button>
            {onSaveMessage && (
              <Button
                variant={message.saved ? "secondary" : "outline"}
                size="icon-sm"
                onClick={handleSaveMessage}
                disabled={message.saved || saving}
                title={message.saved ? "Message already saved" : "Save message"}
                className={`h-6 w-6 ${
                  message.saved ? 'text-success cursor-not-allowed' : ''
                }`}
              >
                {saving ? (
                  <div className="w-3 h-3 border border-gray-400 border-t-transparent rounded-full animate-spin" />
                ) : message.saved ? (
                  <Check className="w-3 h-3" />
                ) : (
                  <Save className="w-3 h-3" />
                )}
              </Button>
            )}
            {!isUser && onCreateSubBranch && (
              <Button
                variant="branch"
                size="icon-sm"
                onClick={handleCreateSubBranch}
                title="Create sub-branch from this response"
                className="h-6 w-6"
              >
                <GitBranch className="w-3 h-3" />
              </Button>
            )}
          </div>
        )}

        {/* Branch Question Modal */}
        <BranchQuestionModal
          responseText={message.content}
          onQuestionSelect={handleBranchQuestionSelect}
          onClose={() => setShowBranchModal(false)}
          isVisible={showBranchModal}
          isCreatingBranch={isCreatingBranch}
        />
      </div>
    </div>
  );
}