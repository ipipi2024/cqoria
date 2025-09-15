'use client';

import { MessageSquare } from 'lucide-react';

interface BranchIndicatorProps {
  branchCount: number;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export default function BranchIndicator({
  branchCount,
  className = '',
  size = 'md'
}: BranchIndicatorProps) {
  if (branchCount === 0) return null;

  const sizeClasses = {
    sm: 'w-4 h-4 text-xs',
    md: 'w-5 h-5 text-xs',
    lg: 'w-6 h-6 text-sm',
  };

  const iconSizes = {
    sm: 'w-2 h-2',
    md: 'w-3 h-3',
    lg: 'w-4 h-4',
  };

  return (
    <div className={`relative inline-flex items-center ${className}`}>
      <div className={`bg-blue-500 text-white rounded-full flex items-center justify-center ${sizeClasses[size]}`}>
        <MessageSquare className={iconSizes[size]} />
      </div>
      <div className={`absolute -top-1 -right-1 bg-red-500 text-white rounded-full flex items-center justify-center min-w-4 h-4 text-xs`}>
        {branchCount > 99 ? '99+' : branchCount}
      </div>
    </div>
  );
}