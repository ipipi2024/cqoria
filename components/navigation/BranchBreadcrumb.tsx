'use client';

import { ChevronRight, Home } from 'lucide-react';
import { QueryBranchData } from '@/lib/utils/branch-tree';

interface BranchBreadcrumbProps {
  branchPath: QueryBranchData[];
  onNavigate: (branchId: string) => void;
  onHome?: () => void;
  className?: string;
}

export default function BranchBreadcrumb({
  branchPath,
  onNavigate,
  onHome,
  className = '',
}: BranchBreadcrumbProps) {
  if (branchPath.length === 0) return null;

  const truncateTitle = (title: string | undefined, maxLength: number = 25) => {
    if (!title) return 'Untitled Branch';
    return title.length > maxLength ? title.slice(0, maxLength) + '...' : title;
  };

  // For very long paths, show only the last few levels on mobile
  const getDisplayPath = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 640 && branchPath.length > 2) {
      // On mobile, show only last 2 levels if path is long
      return branchPath.slice(-2);
    }
    return branchPath;
  };

  return (
    <nav className={`flex items-center space-x-1 text-sm text-gray-600 ${className}`}>
      {/* Home button */}
      {onHome && (
        <>
          <button
            onClick={onHome}
            className="flex items-center space-x-1 hover:text-gray-800 px-2 py-1 rounded hover:bg-gray-100"
          >
            <Home className="w-4 h-4" />
            <span>Document</span>
          </button>
          <ChevronRight className="w-4 h-4 text-gray-400" />
        </>
      )}

      {/* Branch path */}
      {getDisplayPath().map((branch, index, displayArray) => {
        const isLast = index === displayArray.length - 1;
        const actualIndex = branchPath.indexOf(branch);
        const showEllipsis = displayArray !== branchPath && index === 0 && branchPath.length > 2;

        return (
          <div key={branch._id} className="flex items-center space-x-1">
            {showEllipsis && (
              <>
                <span className="text-gray-400 px-2">...</span>
                <ChevronRight className="w-4 h-4 text-gray-400" />
              </>
            )}
            <button
              onClick={() => onNavigate(branch._id)}
              className={`px-2 py-1 rounded hover:bg-gray-100 transition-colors ${
                isLast
                  ? 'text-gray-800 font-medium bg-gray-100'
                  : 'hover:text-gray-800'
              }`}
              title={branch.title}
            >
              {truncateTitle(branch.title, window?.innerWidth < 640 ? 15 : 25)}
            </button>
            {!isLast && (
              <ChevronRight className="w-4 h-4 text-gray-400" />
            )}
          </div>
        );
      })}
    </nav>
  );
}