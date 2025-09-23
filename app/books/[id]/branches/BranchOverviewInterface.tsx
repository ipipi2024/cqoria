'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Search, Filter } from 'lucide-react';
import BranchTree from '@/components/navigation/BranchTree';
import CollapsibleSidebarWithBookBranches from '@/components/navigation/CollapsibleSidebarWithBookBranches';
import { QueryBranch } from '@/types/branch';
import { BookResponse } from '@/types/book';
import { buildBranchTree, QueryBranchData } from '@/lib/utils/branch-tree';

interface BranchOverviewInterfaceProps {
  book: BookResponse;
  branches: QueryBranch[];
}

export default function BranchOverviewInterface({
  book,
  branches,
}: BranchOverviewInterfaceProps) {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'resolved' | 'archived'>('all');

  // Convert serialized branches to the format expected by buildBranchTree
  const branchData: QueryBranchData[] = branches.map(branch => ({
    ...branch,
    createdAt: new Date(branch.createdAt),
    updatedAt: new Date(branch.updatedAt),
    chatHistory: branch.chatHistory.map(msg => ({
      ...msg,
      timestamp: new Date(msg.timestamp),
    })),
  }));

  // Filter branches
  const filteredBranches = branchData.filter(branch => {
    const matchesSearch =
      branch.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      branch.prompt.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'all' || branch.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // Build tree structure
  const branchTree = buildBranchTree(filteredBranches);

  const handleBranchSelect = (branchId: string) => {
    router.push(`/books/${book.id}/branch/${branchId}`);
  };

  const handleViewHighlight = (branchId: string) => {
    // Navigate to the main book view with the highlight in focus
    router.push(`/books/${book.id}?highlight=${branchId}`);
  };

  const totalBranches = branches.length;
  const activeBranches = branches.filter(b => b.status === 'active').length;
  const savedMessages = branches.reduce((total, branch) =>
    total + branch.chatHistory.filter(msg => msg.saved).length, 0
  );

  return (
    <CollapsibleSidebarWithBookBranches
      bookId={book.id}
      bookTitle={book.title}
      branches={branches}
    >
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-4 py-4">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <Link
                  href={`/books/${book.id}`}
                  className="flex items-center text-gray-600 hover:text-gray-800"
                >
                  <ArrowLeft className="w-5 h-5 mr-2" />
                  <span>Back to Book</span>
                </Link>
                <div className="border-l border-gray-300 pl-4">
                  <h1 className="text-xl font-semibold text-gray-800">
                    Knowledge Branches
                  </h1>
                  <p className="text-sm text-gray-600">
                    {book.title} {book.author && `by ${book.author}`}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="bg-white border-b border-gray-200 px-4 py-3">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center space-x-6 text-sm text-gray-600">
              <div className="flex items-center space-x-2">
                <span className="font-medium">{totalBranches}</span>
                <span>Total Branches</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="font-medium text-green-600">{activeBranches}</span>
                <span>Active</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="font-medium text-blue-600">{savedMessages}</span>
                <span>Saved Messages</span>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white border-b border-gray-200 px-4 py-3">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center space-x-4">
              {/* Search */}
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search branches..."
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {/* Status filter */}
              <div className="flex items-center space-x-2">
                <Filter className="w-4 h-4 text-gray-400" />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'resolved' | 'archived')}
                  className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="all">All Status</option>
                  <option value="active">Active</option>
                  <option value="resolved">Resolved</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Branch Tree */}
        <div className="max-w-7xl mx-auto p-4">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
            <BranchTree
              branches={branchTree}
              onBranchSelect={handleBranchSelect}
              onViewHighlight={handleViewHighlight}
            />
          </div>

          {filteredBranches.length === 0 && searchTerm && (
            <div className="text-center py-8 text-gray-500">
              <p>No branches found matching &quot;{searchTerm}&quot;</p>
              <button
                onClick={() => setSearchTerm('')}
                className="text-blue-500 hover:text-blue-600 mt-2"
              >
                Clear search
              </button>
            </div>
          )}
        </div>
      </div>
    </CollapsibleSidebarWithBookBranches>
  );
}