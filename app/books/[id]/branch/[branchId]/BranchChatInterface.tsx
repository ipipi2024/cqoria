'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import BranchChat from '@/components/chat/BranchChat';
import BranchBreadcrumb from '@/components/navigation/BranchBreadcrumb';
import CollapsibleSidebarWithBookBranches from '@/components/navigation/CollapsibleSidebarWithBookBranches';
import { QueryBranch } from '@/types/branch';
import { BookResponse } from '@/types/book';
import { QueryBranchData } from '@/lib/utils/branch-tree';

interface BranchChatInterfaceProps {
  branch: QueryBranch;
  book: BookResponse;
  branches?: QueryBranch[];
}

export default function BranchChatInterface({
  branch,
  book,
  branches = []
}: BranchChatInterfaceProps) {
  const router = useRouter();
  const [currentBranch, setCurrentBranch] = useState(branch);
  const [branchPath, setBranchPath] = useState<QueryBranchData[]>([]);

  // Build the complete branch path from root to current branch
  const buildBranchPath = async (targetBranch: QueryBranch): Promise<QueryBranchData[]> => {
    const path: QueryBranchData[] = [];
    let currentBranchForPath = targetBranch;

    // Build path by traversing up the parent chain
    while (currentBranchForPath) {
      const branchData: QueryBranchData = {
        _id: currentBranchForPath._id,
        userId: currentBranchForPath.userId,
        bookId: currentBranchForPath.bookId,
        parentBranchId: currentBranchForPath.parentBranchId,
        title: currentBranchForPath.title,
        prompt: currentBranchForPath.prompt,
        chatHistory: currentBranchForPath.chatHistory.map(msg => ({
          ...msg,
          timestamp: new Date(msg.timestamp),
        })),
        status: currentBranchForPath.status,
        createdAt: new Date(currentBranchForPath.createdAt),
        updatedAt: new Date(currentBranchForPath.updatedAt),
      };

      path.unshift(branchData); // Add to beginning to build correct order

      // If no parent, we've reached the root
      if (!currentBranchForPath.parentBranchId) {
        break;
      }

      // Fetch parent branch
      try {
        const response = await fetch(`/api/branches/${currentBranchForPath.parentBranchId}`);
        if (!response.ok) {
          console.error('Failed to fetch parent branch');
          break;
        }
        const data = await response.json();
        currentBranchForPath = data.branch;
      } catch (error) {
        console.error('Error fetching parent branch:', error);
        break;
      }
    }

    return path;
  };

  // Load branch path when component mounts or branch changes
  useEffect(() => {
    const loadBranchPath = async () => {
      try {
        const path = await buildBranchPath(currentBranch);
        setBranchPath(path);
      } catch (error) {
        console.error('Error building branch path:', error);
        // Fallback to showing just current branch
        setBranchPath([{
          _id: currentBranch._id,
          userId: currentBranch.userId,
          bookId: currentBranch.bookId,
          parentBranchId: currentBranch.parentBranchId,
          title: currentBranch.title,
          prompt: currentBranch.prompt,
          chatHistory: currentBranch.chatHistory.map(msg => ({
            ...msg,
            timestamp: new Date(msg.timestamp),
          })),
          status: currentBranch.status,
          createdAt: new Date(currentBranch.createdAt),
          updatedAt: new Date(currentBranch.updatedAt),
        }]);
      }
    };

    loadBranchPath();
  }, [currentBranch._id]);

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

  const handleSendMessage = async (
    message: string,
    onStreamingUpdate?: (partialContent: string) => void
  ): Promise<string> => {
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

      if (!response.body) {
        throw new Error('No response body');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullResponse = '';

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.slice(6));

                switch (data.type) {
                  case 'userMessage':
                    // User message already handled in UI
                    break;

                  case 'chunk':
                    fullResponse += data.chunk;
                    if (onStreamingUpdate) {
                      onStreamingUpdate(fullResponse);
                    }
                    break;

                  case 'complete':
                    // Update current branch with complete chat history
                    setCurrentBranch(prev => ({
                      ...prev,
                      chatHistory: data.chatHistory.map((msg: { role: string; content: string; timestamp: string; savedToBook?: boolean }) => ({
                        ...msg,
                        timestamp: new Date(msg.timestamp),
                      })),
                    }));
                    return fullResponse;

                  case 'error':
                    throw new Error(data.error || 'Stream error');
                }
              } catch (parseError) {
                console.warn('Failed to parse SSE data:', parseError);
              }
            }
          }
        }
      } finally {
        reader.releaseLock();
      }

      return fullResponse;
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
          prompt: question,
          title: question.slice(0, 50) + (question.length > 50 ? '...' : ''),
          contextResponse,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to create sub-branch');
      }

      const data = await response.json();
      // Navigate to the new sub-branch - the new component will build its own breadcrumb path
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

  const handleTitleUpdate = async (branchId: string, newTitle: string): Promise<boolean> => {
    try {
      const response = await fetch(`/api/branches/${branchId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ title: newTitle }),
      });

      if (!response.ok) {
        throw new Error('Failed to update branch title');
      }

      const data = await response.json();

      // Update the current branch if it's the one being edited
      if (branchId === currentBranch._id) {
        setCurrentBranch(prev => ({
          ...prev,
          title: newTitle,
        }));
      }

      // Update the branch path to reflect the new title
      setBranchPath(prev => prev.map(branch =>
        branch._id === branchId
          ? { ...branch, title: newTitle }
          : branch
      ));

      return true;
    } catch (error) {
      console.error('Error updating branch title:', error);
      return false;
    }
  };


  return (
    <CollapsibleSidebarWithBookBranches
      bookId={book.id}
      bookTitle={book.title}
      currentBranchId={branch._id}
      branches={branches}
    >
      <div className="min-h-screen bg-learning-cream">
        {/* Responsive Header with breadcrumb */}
        <div className="bg-learning-cream/95 backdrop-blur-sm border-b border-gray-200 px-3 sm:px-4 py-2 sm:py-3">
          <div className="max-w-7xl mx-auto">
            <BranchBreadcrumb
              branchPath={branchPath}
              onNavigate={handleNavigateToBranch}
              onHome={handleNavigateHome}
              onTitleUpdate={handleTitleUpdate}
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
    </CollapsibleSidebarWithBookBranches>
  );
}