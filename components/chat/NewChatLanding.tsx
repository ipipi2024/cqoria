'use client';

import { useState, useRef } from 'react';
import { Send, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { BodyText, H1, H2 } from '@/components/ui/typography';
import CollapsibleSidebar from '@/components/navigation/CollapsibleSidebar';

interface User {
  id?: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
}

interface NewChatLandingProps {
  user: User;
}

export default function NewChatLanding({ user }: NewChatLandingProps) {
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
      <div className="min-h-screen bg-gradient-to-br from-learning-cream via-learning-cream to-learning-sage-light">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-[0.03]">
          <div className="absolute inset-0" style={{
            backgroundImage: `radial-gradient(circle at 25% 25%, #059669 1px, transparent 1px),
                              radial-gradient(circle at 75% 75%, #059669 1px, transparent 1px)`,
            backgroundSize: '48px 48px'
          }} />
        </div>

        {/* Main Content */}
        <div className="relative flex flex-col min-h-screen">
          {/* Welcome Section */}
          <div className="flex-1 flex flex-col items-center justify-center px-4 py-8 sm:py-12">
            <div className="max-w-4xl w-full text-center">
              {/* Personalized Greeting */}
              <div className="mb-12 sm:mb-16">
                <div className="mb-4">
                  <BodyText color="secondary" className="text-lg sm:text-xl font-light">
                    {new Date().getHours() < 12 ? 'Good morning' :
                     new Date().getHours() < 17 ? 'Good afternoon' :
                     'Good evening'}
                  </BodyText>
                </div>
                <H1 className="mb-6 font-reading text-3xl sm:text-4xl lg:text-5xl text-text-primary leading-tight">
                  {user.name ? `${user.name.split(' ')[0]}` : 'there'}
                </H1>
                <BodyText color="secondary" className="text-lg sm:text-xl mb-8 max-w-2xl mx-auto leading-relaxed px-4 font-light">
                  What would you like to explore today?
                </BodyText>
              </div>

              {/* Chat Input */}
              <div className="relative max-w-2xl mx-auto mb-8 sm:mb-12 px-4">
                <div className="relative group">
                  <div className="absolute inset-0 bg-gradient-to-r from-primary-200 to-primary-300 rounded-2xl blur-xl opacity-30 group-hover:opacity-40 transition-opacity duration-300" />
                  <div className="relative bg-white/80 backdrop-blur-sm border border-primary-200/50 rounded-2xl shadow-learning hover:shadow-branch transition-all duration-300">
                    <textarea
                      ref={inputRef}
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyPress={handleKeyPress}
                      placeholder="What would you like to explore today?"
                      className="w-full px-4 sm:px-6 py-4 sm:py-5 pr-14 sm:pr-16 bg-transparent resize-none focus:outline-none text-sm sm:text-base placeholder-text-muted leading-relaxed"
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
                      className="absolute right-3 sm:right-4 top-1/2 transform -translate-y-1/2 p-2.5 sm:p-3 bg-gradient-to-r from-primary-500 to-primary-600 text-white rounded-xl hover:from-primary-600 hover:to-primary-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200 shadow-sm hover:shadow-md disabled:hover:from-primary-500 disabled:hover:to-primary-600"
                      title="Start chat (Enter)"
                    >
                      {isCreating ? (
                        <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4 sm:w-5 sm:h-5" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Error Message */}
                {error && (
                  <div className="mt-6 p-4 bg-red-50/80 backdrop-blur-sm border border-red-200 rounded-xl text-red-700 text-sm shadow-sm">
                    {error}
                  </div>
                )}
              </div>

              {/* Example Prompts */}
              <div className="max-w-3xl mx-auto px-4">
                <H2 color="secondary" className="text-base sm:text-lg mb-4 sm:mb-6">
                  Popular conversation starters
                </H2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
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
                      className="group p-3 sm:p-4 text-left bg-white/50 backdrop-blur-sm border border-primary-100/80 rounded-xl hover:bg-white/80 hover:border-primary-200 hover:shadow-learning transition-all duration-300 text-xs sm:text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <div className="flex items-start space-x-2 sm:space-x-3">
                        <div className="flex-shrink-0 w-2 h-2 bg-primary-400 rounded-full mt-1.5 sm:mt-2 group-hover:bg-primary-500 transition-colors duration-300" />
                        <span className="text-text-primary group-hover:text-primary-700 transition-colors duration-300 leading-relaxed">{example}</span>
                      </div>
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