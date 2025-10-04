'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { ChatMessage } from '@/types/branch';
import ChatMessageComponent from '@/components/chat/ChatMessage';

function NewBranchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, status } = useSession();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [streamingMessage, setStreamingMessage] = useState<ChatMessage | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!searchParams) return;

    const prompt = searchParams.get('prompt');
    const sessionId = searchParams.get('sessionId');
    const context = searchParams.get('context');

    if (!prompt || !sessionId) {
      router.push('/chat');
      return;
    }

    // Wait for session to load before checking authentication
    if (status === 'loading') {
      return;
    }

    if (!session?.user?.email) {
      router.push('/auth/signin');
      return;
    }

    // Add user message immediately
    const userMessage: ChatMessage = {
      role: 'user',
      content: prompt,
      timestamp: new Date(),
      saved: false,
      user: {
        id: session.user.email,
        name: session.user.name || undefined,
        email: session.user.email,
        image: session.user.image || undefined,
      },
    };

    setMessages([userMessage]);

    // Initialize streaming message
    setStreamingMessage({
      role: 'assistant',
      content: '',
      timestamp: new Date(),
      saved: false,
    });

    // Start the branch creation and streaming
    createBranchWithStream(sessionId, prompt, context || undefined);
  }, [searchParams, session, status, router]);

  const createBranchWithStream = async (sessionId: string, prompt: string, context?: string) => {
    try {
      const response = await fetch(`/api/sessions/${sessionId}/branches`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt,
          contextResponse: context,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to create branch');
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let branchId = '';
      let fullContent = '';

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value);
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.slice(6));

                if (data.branchId && !branchId) {
                  branchId = data.branchId;
                }

                if (data.content) {
                  fullContent += data.content;
                  setStreamingMessage({
                    role: 'assistant',
                    content: fullContent,
                    timestamp: new Date(),
                    saved: false,
                  });
                }

                if (data.done) {
                  // Stream complete, redirect to the actual branch page
                  if (branchId) {
                    router.push(`/chat/${sessionId}/branch/${branchId}`);
                  }
                  return;
                }

                if (data.error) {
                  throw new Error(data.error);
                }
              } catch (e) {
                console.error('Error parsing stream data:', e);
              }
            }
          }
        }
      }
    } catch (error) {
      console.error('Error creating branch:', error);
      setError(error instanceof Error ? error.message : 'Failed to create branch');
      setStreamingMessage(null);
    }
  };

  return (
    <div className="min-h-screen bg-learning-cream dark:bg-gray-900 transition-colors duration-300">
      <div className="flex flex-col h-screen bg-learning-cream dark:bg-gray-900 transition-colors duration-300">
        <div className="flex-1 overflow-auto">
          <div className="max-w-4xl mx-auto px-3 sm:px-4 lg:px-6 py-8">
            <div className="space-y-4 sm:space-y-6 lg:space-y-8">
              {messages.map((message, index) => (
                <ChatMessageComponent
                  key={index}
                  message={message}
                  index={index}
                  onCreateSubBranch={async () => {}}
                  onSaveMessage={async () => {}}
                  isCreatingBranch={false}
                  isSharedSession={false}
                />
              ))}

              {streamingMessage && (
                <ChatMessageComponent
                  key="streaming"
                  message={streamingMessage}
                  index={messages.length}
                  onCreateSubBranch={async () => {}}
                  onSaveMessage={async () => {}}
                  isCreatingBranch={false}
                  isStreaming={true}
                  isSharedSession={false}
                />
              )}

              {error && (
                <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-red-700 dark:text-red-300 text-sm">
                  {error}
                  <button
                    onClick={() => router.back()}
                    className="ml-4 underline hover:no-underline"
                  >
                    Go back
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function NewBranchPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-learning-cream dark:bg-gray-900 flex items-center justify-center">
        <div className="text-gray-600 dark:text-gray-400">Loading...</div>
      </div>
    }>
      <NewBranchContent />
    </Suspense>
  );
}
