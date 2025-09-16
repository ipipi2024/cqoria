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

      <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <div className="border-b border-gray-200 p-4 bg-gray-50">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            {onBack && (
              <button
                onClick={onBack}
                className="text-gray-600 hover:text-gray-800"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}
            <div>
              <h1 className="font-semibold text-gray-800 truncate max-w-md">
                {branchTitle}
              </h1>
              <p className="text-sm text-gray-600">
                Knowledge Branch • {messages.length} messages
              </p>
            </div>
          </div>

          {selectedMessages.size > 0 && (
            <SaveControls
              selectedCount={selectedMessages.size}
              onSave={handleSaveSelected}
              onClear={clearSelection}
            />
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-auto p-4 space-y-4">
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
        {isSending && (
          <div className="flex justify-start">
            <div className="bg-gray-100 rounded-lg p-3 max-w-xs">
              <div className="flex items-center space-x-2">
                <div className="animate-spin w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full" />
                <span className="text-sm text-gray-600">Thinking...</span>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="border-t border-gray-200 p-4 bg-gray-50">
        <div className="flex space-x-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Ask a follow-up question..."
            className="flex-1 p-3 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            rows={2}
            disabled={isSending}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isSending}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed self-end"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
        <p className="text-xs text-gray-500 mt-2">
          Press Enter to send, Shift+Enter for new line
        </p>
      </div>
      </div>
    </>
  );
}