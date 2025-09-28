'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import SessionChat from '@/components/chat/SessionChat';
import CollapsibleSidebarWithChatBranches from '@/components/navigation/CollapsibleSidebarWithChatBranches';
import { ChatMessage } from '@/types/branch';

interface ChatSession {
  id: string;
  userId: string;
  title: string;
  description: string;
  status: string;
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
  lastActivity: string;
  createdAt: string;
  updatedAt: string;
  chatHistory: ChatMessage[];
}

interface ChatBranch {
  _id: string;
  userId: string;
  sessionId: string;
  parentBranchId?: string | null;
  title: string;
  prompt: string;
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

interface SessionChatInterfaceProps {
  session: ChatSession;
  branches?: ChatBranch[];
}

export default function SessionChatInterface({
  session,
  branches = [],
}: SessionChatInterfaceProps) {
  const router = useRouter();
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>(session.chatHistory || []);
  const [sessionState, setSessionState] = useState(session);

  const handleSendMessage = useCallback(async (
    message: string,
    onStreamingUpdate?: (partialContent: string) => void
  ): Promise<string> => {
    try {
      const response = await fetch(`/api/sessions/${session.id}/chat`, {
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
                // Fetch updated messages from server instead of updating local state
                // This ensures we have the correct _id fields for message operations
                try {
                  const messagesResponse = await fetch(`/api/sessions/${session.id}/messages?page=1&limit=100`);
                  if (messagesResponse.ok) {
                    const messagesData = await messagesResponse.json();
                    setChatHistory(messagesData.messages || []);
                  }
                } catch (error) {
                  console.error('Error fetching updated messages:', error);
                  // Fallback to local update without _id
                  const userMessage: ChatMessage = {
                    role: 'user',
                    content: message,
                    timestamp: new Date(),
                    saved: false,
                  };

                  const assistantMessage: ChatMessage = {
                    role: 'assistant',
                    content: fullResponse,
                    timestamp: new Date(),
                    saved: false,
                  };

                  setChatHistory(prev => [...prev, userMessage, assistantMessage]);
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
      console.error('Error in handleSendMessage:', error);
      throw error;
    }
  }, [session.id]);

  const handleSaveMessages = useCallback(async (messageIds: string[]): Promise<void> => {
    try {
      const response = await fetch(`/api/sessions/${session.id}/save`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ messageIds }),
      });

      if (!response.ok) {
        throw new Error('Failed to save messages');
      }
    } catch (error) {
      console.error('Error saving messages:', error);
      throw error;
    }
  }, [session.id]);

  const handleCreateBranch = useCallback(async (question: string, contextResponse?: string): Promise<void> => {
    try {
      const response = await fetch(`/api/sessions/${session.id}/branches`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: question,
          contextResponse,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to create branch');
      }

      const data = await response.json();

      if (data.branch) {
        // Navigate to the new branch
        router.push(`/chat/${session.id}/branch/${data.branch._id}`);
      }
    } catch (error) {
      console.error('Error creating branch:', error);
      throw error;
    }
  }, [session.id, router]);

  const handleSharedStateChange = (isShared: boolean, shareSettings?: unknown) => {
    setSessionState(prev => ({
      ...prev,
      isShared,
      shareSettings: shareSettings as typeof prev.shareSettings,
    }));
  };

  const handleLeaveSession = () => {
    router.push('/chat/sessions');
  };

  return (
    <CollapsibleSidebarWithChatBranches sessionId={session.id} branches={branches}>
      <SessionChat
        sessionId={session.id}
        sessionTitle={session.title}
        initialMessages={chatHistory}
        onSendMessage={handleSendMessage}
        onSaveMessages={handleSaveMessages}
        onCreateBranch={handleCreateBranch}
        isShared={sessionState.isShared}
        shareSettings={sessionState.shareSettings}
        userPermissions={sessionState.userPermissions}
        onSharedStateChange={handleSharedStateChange}
        onLeaveSession={handleLeaveSession}
      />
    </CollapsibleSidebarWithChatBranches>
  );
}