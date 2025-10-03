'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import BranchChat from '@/components/chat/BranchChat';
import CollapsibleSidebarWithChatBranches from '@/components/navigation/CollapsibleSidebarWithChatBranches';
import SessionBranchBreadcrumb from '@/components/navigation/SessionBranchBreadcrumb';

interface ChatBranch {
  _id: string;
  userId: string;
  sessionId: string;
  parentBranchId?: string | null;
  title: string;
  prompt: string;
  question?: string;
  status: 'active' | 'resolved' | 'archived';
  chatHistory: Array<{
    _id?: string;
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
    saved: boolean;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

interface ChatSession {
  id: string;
  userId: string;
  title: string;
  description: string;
  status: string;
  lastActivity: string;
  createdAt: string;
  updatedAt: string;
}

interface ChatBranchInterfaceProps {
  branch: ChatBranch;
  session: ChatSession;
  allBranches: ChatBranch[];
}

export default function ChatBranchInterface({
  branch,
  session,
  allBranches,
}: ChatBranchInterfaceProps) {
  const router = useRouter();
  const [currentBranch, setCurrentBranch] = useState(branch);
  const [branchPath, setBranchPath] = useState<ChatBranch[]>([]);

  // Build the complete branch path from root to current branch
  const buildBranchPath = (targetBranch: ChatBranch, branches: ChatBranch[]): ChatBranch[] => {
    const path: ChatBranch[] = [];
    let currentBranchForPath = targetBranch;

    // Build path by traversing up the parent chain
    while (currentBranchForPath) {
      path.unshift(currentBranchForPath); // Add to beginning to build correct order

      // If no parent, we've reached the root
      if (!currentBranchForPath.parentBranchId) {
        break;
      }

      // Find parent branch in allBranches
      const parentBranch = branches.find(b => b._id === currentBranchForPath.parentBranchId);
      if (!parentBranch) {
        console.error('Parent branch not found:', currentBranchForPath.parentBranchId);
        break;
      }
      currentBranchForPath = parentBranch;
    }

    return path;
  };

  // Load branch path when component mounts or branch changes
  useEffect(() => {
    const path = buildBranchPath(currentBranch, allBranches);
    setBranchPath(path);
  }, [currentBranch._id, allBranches]);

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
      const response = await fetch(`/api/chat-branches/${branch._id}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prompt: message }),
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

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));

              if (data.content) {
                fullResponse += data.content;
                onStreamingUpdate?.(fullResponse);
              }

              if (data.done) {
                // Fetch updated messages from server to get correct _id fields
                try {
                  const messagesResponse = await fetch(`/api/chat-branches/${branch._id}/messages?page=1&limit=100`);
                  if (messagesResponse.ok) {
                    const messagesData = await messagesResponse.json();
                    if (messagesData.messages) {
                      setCurrentBranch(prev => ({
                        ...prev,
                        chatHistory: messagesData.messages.map((msg: { role: string; content: string; timestamp: string; saved: boolean }) => ({
                          ...msg,
                          timestamp: new Date(msg.timestamp),
                        })),
                      }));
                    }
                  }
                } catch (error) {
                  console.error('Error fetching updated messages:', error);
                  // Fallback to local update without _id
                  const userMessage = {
                    role: 'user' as const,
                    content: message,
                    timestamp: new Date(),
                    saved: false,
                  };

                  const assistantMessage = {
                    role: 'assistant' as const,
                    content: fullResponse,
                    timestamp: new Date(),
                    saved: false,
                  };

                  setCurrentBranch(prev => ({
                    ...prev,
                    chatHistory: [...prev.chatHistory, userMessage, assistantMessage],
                  }));
                }
                return fullResponse;
              }
            } catch (e) {
              // Ignore JSON parse errors for incomplete chunks
            }
          }
        }
      }

      return fullResponse;
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  };

  const handleSaveMessages = async (messageIds: string[]): Promise<void> => {
    try {
      const response = await fetch(`/api/chat-branches/${branch._id}/save`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ messageIds }),
      });

      if (!response.ok) {
        throw new Error('Failed to save messages');
      }

      const data = await response.json();

      if (data.success) {
        // Update current branch with saved status
        setCurrentBranch(prev => ({
          ...prev,
          chatHistory: data.chatHistory.map((msg: { role: string; content: string; timestamp: string; saved: boolean }) => ({
            ...msg,
            timestamp: new Date(msg.timestamp),
          })),
        }));
      }
    } catch (error) {
      console.error('Error saving messages:', error);
      throw error;
    }
  };

  const handleCreateSubBranch = async (question: string, contextResponse?: string): Promise<void> => {
    try {
      const response = await fetch(`/api/sessions/${session.id}/branches`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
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
      // Navigate to the new sub-branch
      router.push(`/chat/${session.id}/branch/${data.branch._id}`);
    } catch (error) {
      console.error('Error creating sub-branch:', error);
    }
  };

  const handleBack = () => {
    if (branch.parentBranchId) {
      router.push(`/chat/${session.id}/branch/${branch.parentBranchId}`);
    } else {
      router.push(`/chat/${session.id}`);
    }
  };

  const handleNavigateToBranch = (branchId: string) => {
    router.push(`/chat/${session.id}/branch/${branchId}`);
  };

  const handleNavigateHome = () => {
    router.push(`/chat/${session.id}`);
  };

  const handleTitleUpdate = async (branchId: string, newTitle: string): Promise<boolean> => {
    try {
      const response = await fetch(`/api/chat-branches/${branchId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ title: newTitle }),
      });

      if (!response.ok) {
        throw new Error('Failed to update branch title');
      }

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
    <CollapsibleSidebarWithChatBranches sessionId={session.id} currentBranchId={branch._id} branches={allBranches}>
      <div className="min-h-screen bg-learning-cream dark:bg-gray-900 transition-colors duration-300">
        {/* Responsive Header with breadcrumb */}
        <div className="bg-learning-cream/95 dark:bg-gray-900/95 backdrop-blur-sm border-b border-gray-200 dark:border-gray-700 px-3 sm:px-4 py-2 sm:py-3 transition-colors duration-300">
          <div className="max-w-7xl mx-auto">
            <SessionBranchBreadcrumb
              session={session}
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
    </CollapsibleSidebarWithChatBranches>
  );
}