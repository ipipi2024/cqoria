'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Search, GitBranch, MessageCircle } from 'lucide-react';
import CollapsibleSidebarWithBookBranches from '@/components/navigation/CollapsibleSidebarWithBookBranches';
import { QueryBranch } from '@/types/branch';
import { BookResponse } from '@/types/book';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { H1, H3, BodyText, Caption } from '@/components/ui/typography';

interface BranchOverviewInterfaceProps {
  book: BookResponse;
  branches: QueryBranch[];
}

export default function BranchOverviewInterface({
  book,
  branches,
}: BranchOverviewInterfaceProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'resolved' | 'archived'>('all');

  // Filter branches
  const filteredBranches = branches.filter(branch => {
    const matchesSearch =
      branch.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      branch.prompt.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === 'all' || branch.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const handleBranchSelect = (branchId: string) => {
    router.push(`/books/${book.id}/branch/${branchId}`);
  };

  return (
    <CollapsibleSidebarWithBookBranches
      bookId={book.id}
      bookTitle={book.title}
      branches={branches}
    >
      <div className="min-h-screen bg-learning-cream dark:bg-gray-900 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 py-component">
          {/* Back Button */}
          <div className="mb-4">
            <Link href={`/books/${book.id}`}>
              <Button variant="ghost" size="sm" className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Book
              </Button>
            </Link>
          </div>

          {/* Header */}
          <div className="mb-component">
            <H1>Knowledge Branches</H1>
            <BodyText color="secondary" className="mt-2">
              {book.title} {book.author && `by ${book.author}`}
            </BodyText>
          </div>

          {/* Search and Filter Bar */}
          {branches.length > 0 && (
            <div className="flex flex-col sm:flex-row gap-4 mb-component">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-text-muted dark:text-gray-400" />
                <input
                  type="text"
                  placeholder="Search branches by title or question..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 bg-learning-cream/50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-learning focus:outline-none focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-primary-500 dark:focus:border-primary-400 transition-all duration-200 placeholder:text-gray-500 dark:placeholder:text-gray-400"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'resolved' | 'archived')}
                className="border border-gray-300 dark:border-gray-600 bg-learning-cream/50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-learning px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-primary-500 dark:focus:border-primary-400 transition-all duration-200"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="resolved">Resolved</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          )}

          {/* Empty State */}
          {branches.length === 0 && (
            <div className="text-center py-section">
              <GitBranch className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
              <H3 className="mb-2">No branches yet</H3>
              <BodyText color="secondary" className="mb-4">
                Create your first branch to start asking questions about this book.
              </BodyText>
              <Link href={`/books/${book.id}`}>
                <Button>
                  <GitBranch className="w-4 h-4 mr-2" />
                  Create Branch
                </Button>
              </Link>
            </div>
          )}

          {/* No Search Results */}
          {branches.length > 0 && filteredBranches.length === 0 && searchQuery && (
            <div className="text-center py-component">
              <Search className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
              <H3 className="mb-2">No branches found</H3>
              <BodyText color="secondary">
                No branches match &quot;{searchQuery}&quot;. Try a different search term.
              </BodyText>
            </div>
          )}

          {/* Branches Grid */}
          {filteredBranches.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-component mb-component">
              {filteredBranches.map((branch) => (
                <Card
                  key={branch._id}
                  variant="learning"
                  className="hover:shadow-md transition-shadow cursor-pointer"
                  onClick={() => handleBranchSelect(branch._id)}
                >
                  <div className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <H3 className="flex-1 pr-2">{branch.title}</H3>
                      <GitBranch className="w-5 h-5 text-primary-500 dark:text-primary-400 flex-shrink-0" />
                    </div>

                    <BodyText color="secondary" className="mb-3 line-clamp-2">
                      {branch.prompt}
                    </BodyText>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2 text-xs text-gray-500 dark:text-gray-400">
                        <MessageCircle className="w-3 h-3" />
                        <span>{branch.chatHistory.length} messages</span>
                      </div>

                      <span className={`px-2 py-1 rounded-full text-xs ${
                        branch.status === 'active'
                          ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                          : branch.status === 'resolved'
                          ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300'
                          : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300'
                      }`}>
                        {branch.status}
                      </span>
                    </div>

                    <Caption className="mt-2 text-gray-500 dark:text-gray-400">
                      {new Date(branch.createdAt).toLocaleDateString()}
                    </Caption>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </CollapsibleSidebarWithBookBranches>
  );
}