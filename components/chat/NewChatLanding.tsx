'use client';

import { useState, useRef } from 'react';
import { Send, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { BodyText } from '@/components/ui/typography';
import CollapsibleSidebar from '@/components/navigation/CollapsibleSidebar';

export default function NewChatLanding() {
  const router = useRouter();
  const [input, setInput] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const handleStartChat = async () => {
    if (!input.trim() || isCreating) return;

    setIsCreating(true);
    setError(null);

    try {
      const response = await fetch('/api/sessions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          initialPrompt: input.trim(),
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create chat session');
      }

      const data = await response.json();

      if (data.success) {
        // Navigate to the new session's main chat
        router.push(`/chat/${data.data.sessionId}`);
      }
    } catch (error) {
      console.error('Error creating chat session:', error);
      setError(error instanceof Error ? error.message : 'Failed to start chat');
      setIsCreating(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleStartChat();
    }
  };

  return (
    <CollapsibleSidebar>
      <div className="min-h-screen bg-learning-cream">
        {/* Main Content */}
        <div className="flex flex-col min-h-screen">
          {/* Welcome Section */}
          <div className="flex-1 flex flex-col items-center justify-center px-4 py-8">
            <div className="max-w-3xl w-full text-center">
              <div className="mb-12">
                <BodyText color="secondary" className="text-xl mb-8">
                  Ask anything, explore ideas, or get help with your questions.
                </BodyText>
              </div>

              {/* Chat Input */}
              <div className="relative max-w-2xl mx-auto">
                <div className="relative">
                  <textarea
                    ref={inputRef}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Start a conversation..."
                    className="w-full px-6 py-4 pr-16 bg-learning-cream/50 border border-gray-200 rounded-2xl resize-none focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all duration-200 placeholder-gray-400 text-base shadow-sm"
                    rows={1}
                    style={{ minHeight: '64px', maxHeight: '200px' }}
                    disabled={isCreating}
                    onInput={(e) => {
                      const target = e.target as HTMLTextAreaElement;
                      target.style.height = 'auto';
                      target.style.height = Math.min(target.scrollHeight, 200) + 'px';
                    }}
                  />
                  <button
                    onClick={handleStartChat}
                    disabled={!input.trim() || isCreating}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 p-3 bg-primary-500 text-white rounded-xl hover:bg-primary-600 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200 disabled:hover:bg-primary-500"
                    title="Start chat (Enter)"
                  >
                    {isCreating ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <Send className="w-5 h-5" />
                    )}
                  </button>
                </div>

                {/* Error Message */}
                {error && (
                  <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                    {error}
                  </div>
                )}

              </div>

              {/* Example Prompts */}
              <div className="mt-12 max-w-2xl mx-auto">
                <BodyText color="secondary" className="text-sm mb-4">
                  Try asking about:
                </BodyText>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {[
                    "Explain quantum physics in simple terms",
                    "Help me plan a vacation to Japan",
                    "Write a Python function to sort a list",
                    "What are the benefits of meditation?"
                  ].map((example, index) => (
                    <button
                      key={index}
                      onClick={() => setInput(example)}
                      disabled={isCreating}
                      className="p-3 text-left bg-learning-cream/50 border border-gray-200 rounded-lg hover:border-primary-300 hover:bg-primary-25 transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {example}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </CollapsibleSidebar>
  );
}