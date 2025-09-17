'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import BranchChat from '@/components/chat/BranchChat';
import BranchBreadcrumb from '@/components/navigation/BranchBreadcrumb';
import { QueryBranch } from '@/types/branch';
import { BookResponse } from '@/types/book';
import { QueryBranchData } from '@/lib/utils/branch-tree';

interface BranchChatInterfaceProps {
  branch: QueryBranch;
  book: BookResponse;
}

export default function BranchChatInterface({
  branch,
  book,
}: BranchChatInterfaceProps) {
  const router = useRouter();
  const [currentBranch, setCurrentBranch] = useState(branch);

  // Convert dates back to Date objects for the interface
  const branchWithDates = {
    ...currentBranch,
    createdAt: new Date(currentBranch.createdAt),
    updatedAt: new Date(currentBranch.updatedAt),
    chatHistory: currentBranch.chatHistory.map(msg => ({
      ...msg,
      timestamp: new Date(msg.timestamp),
    })),
  };

  const handleSendMessage = async (message: string): Promise<string> => {
    try {
      const response = await fetch(`/api/branches/${branch._id}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message }),
      });

      if (!response.ok) {
        throw new Error('Failed to send message');
      }

      const data = await response.json();

      // Update current branch with new chat history
      setCurrentBranch(prev => ({
        ...prev,
        chatHistory: data.chatHistory.map((msg: { role: string; content: string; timestamp: string; savedToBook?: boolean }) => ({
          ...msg,
          timestamp: new Date(msg.timestamp),
        })),
      }));

      return data.assistantMessage.content;
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  };

  const handleSaveMessages = async (messageIndexes: number[]): Promise<void> => {
    try {
      const response = await fetch(`/api/branches/${branch._id}/save`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ messageIndexes }),
      });

      if (!response.ok) {
        throw new Error('Failed to save messages');
      }

      const data = await response.json();

      // Update current branch with saved status
      setCurrentBranch(prev => ({
        ...prev,
        chatHistory: data.chatHistory.map((msg: { role: string; content: string; timestamp: string; savedToBook?: boolean }) => ({
          ...msg,
          timestamp: new Date(msg.timestamp),
        })),
      }));
    } catch (error) {
      console.error('Error saving messages:', error);
      throw error;
    }
  };

  const handleCreateSubBranch = async (question: string, contextResponse?: string): Promise<void> => {
    try {
      const response = await fetch(`/api/books/${book.id}/branches`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          bookId: book.id,
          parentBranchId: branch._id,
          question,
          title: question.slice(0, 50) + (question.length > 50 ? '...' : ''),
          contextResponse,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to create sub-branch');
      }

      const data = await response.json();
      router.push(`/books/${book.id}/branch/${data.branch._id}`);
    } catch (error) {
      console.error('Error creating sub-branch:', error);
    }
  };

  const handleBack = () => {
    if (branch.parentBranchId) {
      router.push(`/books/${book.id}/branch/${branch.parentBranchId}`);
    } else {
      router.push(`/books/${book.id}`);
    }
  };

  const handleNavigateToBranch = (branchId: string) => {
    router.push(`/books/${book.id}/branch/${branchId}`);
  };

  const handleNavigateHome = () => {
    router.push(`/books/${book.id}`);
  };

  // For breadcrumb, we'd need to fetch the full branch path
  // For now, we'll just show the current branch
  const branchPath: QueryBranchData[] = [
    {
      ...branchWithDates,
      _id: branchWithDates._id,
      userId: branchWithDates.userId,
      bookId: branchWithDates.bookId,
      parentBranchId: branchWithDates.parentBranchId,
      highlightId: branchWithDates.highlightId,
      title: branchWithDates.title,
      question: branchWithDates.question,
      chatHistory: branchWithDates.chatHistory,
      status: branchWithDates.status,
      createdAt: branchWithDates.createdAt,
      updatedAt: branchWithDates.updatedAt,
    }
  ];

  return (
    <div className="min-h-screen bg-learning-cream">
      {/* Responsive Header with breadcrumb */}
      <div className="bg-learning-cream/95 backdrop-blur-sm border-b border-gray-200 px-3 sm:px-4 py-2 sm:py-3">
        <div className="max-w-7xl mx-auto">
          <BranchBreadcrumb
            branchPath={branchPath}
            onNavigate={handleNavigateToBranch}
            onHome={handleNavigateHome}
          />
        </div>
      </div>

      {/* Responsive Chat interface */}
      <div className="max-w-7xl mx-auto h-[calc(100vh-60px)] sm:h-[calc(100vh-80px)]">
        <BranchChat
          branchId={branch._id}
          branchTitle={branch.title}
          initialMessages={branchWithDates.chatHistory}
          onSendMessage={handleSendMessage}
          onSaveMessages={handleSaveMessages}
          onCreateSubBranch={handleCreateSubBranch}
          onBack={handleBack}
        />
      </div>
    </div>
  );
}