'use client';

import { GitBranch } from 'lucide-react';

interface BranchCreationSkeletonProps {
  message?: string;
}

export default function BranchCreationSkeleton({
  message = "Creating branch..."
}: BranchCreationSkeletonProps) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl p-6 max-w-sm w-full">
        <div className="flex flex-col items-center space-y-4">
          {/* Animated branching icon */}
          <div className="relative">
            <div className="animate-pulse">
              <GitBranch className="w-12 h-12 text-green-500" />
            </div>

            {/* Animated dots around the icon */}
            <div className="absolute -top-1 -left-1 w-14 h-14">
              <div className="absolute top-0 left-1/2 w-2 h-2 bg-green-400 rounded-full animate-ping"
                   style={{ animationDelay: '0ms' }} />
              <div className="absolute top-1/2 right-0 w-1.5 h-1.5 bg-green-400 rounded-full animate-ping"
                   style={{ animationDelay: '200ms' }} />
              <div className="absolute bottom-0 left-1/2 w-2 h-2 bg-green-400 rounded-full animate-ping"
                   style={{ animationDelay: '400ms' }} />
              <div className="absolute top-1/2 left-0 w-1.5 h-1.5 bg-green-400 rounded-full animate-ping"
                   style={{ animationDelay: '600ms' }} />
            </div>
          </div>

          {/* Message */}
          <div className="text-center">
            <h3 className="font-semibold text-gray-800 mb-1">{message}</h3>
            <p className="text-sm text-gray-600">This may take a moment...</p>
          </div>

          {/* Animated progress bar */}
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div className="bg-green-500 h-2 rounded-full animate-pulse"
                 style={{
                   width: '70%',
                   animation: 'pulse 1.5s ease-in-out infinite'
                 }} />
          </div>

          {/* Skeleton content preview */}
          <div className="w-full space-y-2 pt-2">
            <div className="h-3 bg-gray-200 rounded animate-pulse" />
            <div className="h-3 bg-gray-200 rounded animate-pulse w-3/4" />
            <div className="h-3 bg-gray-200 rounded animate-pulse w-1/2" />
          </div>
        </div>
      </div>
    </div>
  );
}