'use client';

import { useState } from 'react';
import { ChevronDown, MessageSquare, Search } from 'lucide-react';
import { BranchWithChildren, flattenBranchTree } from '@/lib/utils/branch-tree';

interface QuickBranchAccessProps {
  branches: BranchWithChildren[];
  onBranchSelect: (branchId: string) => void;
  className?: string;
}

export default function QuickBranchAccess({
  branches,
  onBranchSelect,
  className = '',
}: QuickBranchAccessProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const flatBranches = flattenBranchTree(branches);
  const filteredBranches = flatBranches.filter(branch =>
    branch.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    branch.question.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleBranchSelect = (branchId: string) => {
    onBranchSelect(branchId);
    setIsOpen(false);
    setSearchTerm('');
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'text-green-600';
      case 'resolved':
        return 'text-blue-600';
      case 'archived':
        return 'text-gray-500';
      default:
        return 'text-gray-600';
    }
  };

  const totalBranches = flatBranches.length;

  return (
    <div className={`relative ${className}`}>
      {/* Trigger button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-2 px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
      >
        <MessageSquare className="w-4 h-4 text-gray-500" />
        <span className="text-gray-700">
          Branches ({totalBranches})
        </span>
        <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Dropdown */}
      {isOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsOpen(false)}
          />

          {/* Dropdown content */}
          <div className="absolute top-full left-0 mt-1 w-80 bg-white rounded-lg shadow-lg border border-gray-200 z-20 max-h-96 overflow-hidden">
            {/* Search */}
            <div className="p-3 border-b border-gray-200">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search branches..."
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Branch list */}
            <div className="max-h-64 overflow-y-auto">
              {filteredBranches.length === 0 ? (
                <div className="p-4 text-center text-gray-500">
                  <MessageSquare className="w-6 h-6 mx-auto mb-2 text-gray-400" />
                  <p className="text-sm">
                    {searchTerm ? 'No branches found' : 'No branches yet'}
                  </p>
                </div>
              ) : (
                <div className="py-1">
                  {filteredBranches.map((branch) => {
                    const savedCount = branch.chatHistory.filter(msg => msg.saved).length;
                    return (
                      <button
                        key={branch._id}
                        onClick={() => handleBranchSelect(branch._id)}
                        className="w-full text-left px-3 py-2 hover:bg-gray-50 focus:bg-gray-50 focus:outline-none"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex items-start space-x-2 min-w-0 flex-1">
                            <MessageSquare className={`w-4 h-4 mt-0.5 ${getStatusColor(branch.status)}`} />
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-medium text-gray-800 truncate">
                                {branch.title}
                              </p>
                              <p className="text-xs text-gray-500 truncate">
                                {branch.question}
                              </p>
                            </div>
                          </div>
                          <div className="flex flex-col items-end space-y-1 ml-2">
                            {savedCount > 0 && (
                              <span className="text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded-full">
                                {savedCount}
                              </span>
                            )}
                            <span className={`text-xs px-2 py-0.5 rounded-full ${
                              branch.status === 'active' ? 'bg-green-100 text-green-800' :
                              branch.status === 'resolved' ? 'bg-blue-100 text-blue-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {branch.status}
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}