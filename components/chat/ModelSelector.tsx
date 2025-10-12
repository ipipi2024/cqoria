'use client';

import { useState } from 'react';
import { Sparkles, Zap, Brain, ChevronDown, Check } from 'lucide-react';

export type ModelType = 'llama-3.1-8b-instant' | 'groq/compound' | 'groq/compound-mini';

interface ModelOption {
  id: ModelType;
  name: string;
  shortName: string;
  description: string;
  icon: React.ReactNode;
  badge?: string;
}

const modelOptions: ModelOption[] = [
  {
    id: 'llama-3.1-8b-instant',
    name: 'Llama 3.1 8B',
    shortName: 'Llama 3.1',
    description: 'Fast and efficient general-purpose model',
    icon: <Zap className="w-4 h-4" />,
  },
  {
    id: 'groq/compound',
    name: 'Groq Compound',
    shortName: 'Compound',
    description: 'Advanced model with web search and code execution',
    icon: <Sparkles className="w-4 h-4" />,
    badge: 'Web Search',
  },
  {
    id: 'groq/compound-mini',
    name: 'Groq Compound Mini',
    shortName: 'Compound Mini',
    description: 'Faster compound model with web search',
    icon: <Brain className="w-4 h-4" />,
    badge: 'Fast',
  },
];

interface ModelSelectorProps {
  selectedModel: ModelType;
  onModelChange: (model: ModelType) => void;
  disabled?: boolean;
  variant?: 'default' | 'inline';
}

export default function ModelSelector({ selectedModel, onModelChange, disabled, variant = 'default' }: ModelSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);

  const currentModel = modelOptions.find(m => m.id === selectedModel) || modelOptions[0];

  if (variant === 'inline') {
    return (
      <div className="relative">
        <button
          onClick={() => setIsOpen(!isOpen)}
          disabled={disabled}
          className="flex items-center gap-1.5 px-2 py-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed group"
          title="Select AI Model"
        >
          <div className="text-gray-600 dark:text-gray-400 group-hover:text-primary-500 dark:group-hover:text-primary-400">
            {currentModel.icon}
          </div>
          <span className="text-xs font-medium text-gray-600 dark:text-gray-400 group-hover:text-gray-900 dark:group-hover:text-gray-200">
            {currentModel.shortName}
          </span>
          <ChevronDown className={`w-3 h-3 text-gray-500 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
        </button>

        {isOpen && (
          <>
            {/* Backdrop */}
            <div
              className="fixed inset-0 z-10"
              onClick={() => setIsOpen(false)}
            />

            {/* Dropdown */}
            <div className="absolute bottom-full mb-2 right-0 w-64 sm:w-72 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-20 overflow-hidden max-w-[calc(100vw-2rem)]">
              {modelOptions.map((model) => (
                <button
                  key={model.id}
                  onClick={() => {
                    onModelChange(model.id);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-start gap-2 sm:gap-3 px-2.5 sm:px-3 py-2.5 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200 ${
                    selectedModel === model.id ? 'bg-primary-50 dark:bg-primary-900/20' : ''
                  }`}
                >
                  <div className={`mt-0.5 flex-shrink-0 ${
                    selectedModel === model.id
                      ? 'text-primary-600 dark:text-primary-400'
                      : 'text-gray-500 dark:text-gray-400'
                  }`}>
                    {model.icon}
                  </div>
                  <div className="flex-1 text-left min-w-0">
                    <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                      <span className={`text-xs sm:text-sm font-medium ${
                        selectedModel === model.id
                          ? 'text-primary-700 dark:text-primary-300'
                          : 'text-gray-900 dark:text-gray-100'
                      }`}>
                        {model.name}
                      </span>
                      {model.badge && (
                        <span className="text-xs px-1.5 py-0.5 bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-300 rounded whitespace-nowrap">
                          {model.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-2">
                      {model.description}
                    </p>
                  </div>
                  {selectedModel === model.id && (
                    <div className="mt-1 flex-shrink-0">
                      <Check className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                    </div>
                  )}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        disabled={disabled}
        className="flex items-center gap-2 px-3 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
        title="Select AI Model"
      >
        <div className="text-primary-500 dark:text-primary-400">
          {currentModel.icon}
        </div>
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
          {currentModel.name}
        </span>
        {currentModel.badge && (
          <span className="text-xs px-2 py-0.5 bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-300 rounded-full">
            {currentModel.badge}
          </span>
        )}
        <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsOpen(false)}
          />

          {/* Dropdown */}
          <div className="absolute top-full mt-2 left-0 right-0 sm:right-auto sm:w-80 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-20 overflow-hidden max-w-[calc(100vw-2rem)]">
            {modelOptions.map((model) => (
              <button
                key={model.id}
                onClick={() => {
                  onModelChange(model.id);
                  setIsOpen(false);
                }}
                className={`w-full flex items-start gap-2 sm:gap-3 px-3 sm:px-4 py-2.5 sm:py-3 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200 ${
                  selectedModel === model.id ? 'bg-primary-50 dark:bg-primary-900/20' : ''
                }`}
              >
                <div className={`mt-0.5 flex-shrink-0 ${
                  selectedModel === model.id
                    ? 'text-primary-600 dark:text-primary-400'
                    : 'text-gray-500 dark:text-gray-400'
                }`}>
                  {model.icon}
                </div>
                <div className="flex-1 text-left min-w-0">
                  <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                    <span className={`text-xs sm:text-sm font-medium ${
                      selectedModel === model.id
                        ? 'text-primary-700 dark:text-primary-300'
                        : 'text-gray-900 dark:text-gray-100'
                    }`}>
                      {model.name}
                    </span>
                    {model.badge && (
                      <span className="text-xs px-2 py-0.5 bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-300 rounded-full whitespace-nowrap">
                        {model.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-2">
                    {model.description}
                  </p>
                </div>
                {selectedModel === model.id && (
                  <div className="mt-1 flex-shrink-0">
                    <Check className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                  </div>
                )}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
