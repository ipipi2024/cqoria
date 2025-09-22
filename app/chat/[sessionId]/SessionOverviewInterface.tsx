'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Search, Filter, Plus, MessageCircle } from 'lucide-react';
import BranchTree from '@/components/navigation/BranchTree';
import { buildChatBranchTree, ChatBranchData } from '@/lib/utils/chat-branch-tree';
import { Button } from '@/components/ui/button';

interface ChatBranch {
  _id: string;
  userId: string;
  sessionId: string;
  parentBranchId?: string | null;
  title: string;
  prompt: string;
  status: 'active' | 'resolved' | 'archived';
  chatHistory: Array<{
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
    saved: boolean;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

interface ChatSession {
  id: string;
  userId: string;
  title: string;
  description: string;
  status: string;
  lastActivity: string;
  createdAt: string;
  updatedAt: string;
}

interface SessionOverviewInterfaceProps {
  session: ChatSession;
  branches: ChatBranch[];
}

export default function SessionOverviewInterface({
  session,
  branches,
}: SessionOverviewInterfaceProps) {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'resolved' | 'archived'>('all');
  const [showNewBranchDialog, setShowNewBranchDialog] = useState(false);
  const [newBranchPrompt, setNewBranchPrompt] = useState('');
  const [isCreatingBranch, setIsCreatingBranch] = useState(false);

  // Convert serialized branches to the format expected by buildChatBranchTree
  const branchData: ChatBranchData[] = branches.map(branch => ({
    ...branch,
    parentBranchId: branch.parentBranchId ?? null,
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
  const branchTree = buildChatBranchTree(filteredBranches);

  const handleBranchSelect = (branchId: string) => {
    router.push(`/chat/${session.id}/branch/${branchId}`);
  };

  const handleCreateBranch = async () => {
    if (!newBranchPrompt.trim()) return;

    try {
      setIsCreatingBranch(true);

      const response = await fetch(`/api/sessions/${session.id}/branches`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: newBranchPrompt.trim(),
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to create branch');
      }

      const data = await response.json();

      if (data.branch) {
        // Navigate to the new branch
        router.push(`/chat/${session.id}/branch/${data.branch._id}`);
      }
    } catch (error) {
      console.error('Error creating branch:', error);
      alert('Failed to create branch. Please try again.');
    } finally {
      setIsCreatingBranch(false);
      setShowNewBranchDialog(false);
      setNewBranchPrompt('');
    }
  };

  const totalBranches = branches.length;
  const activeBranches = branches.filter(b => b.status === 'active').length;
  const savedMessages = branches.reduce((total, branch) =>
    total + branch.chatHistory.filter(msg => msg.saved).length, 0
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-4 py-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Link
                href={`/chat/${session.id}`}
                className="flex items-center text-gray-600 hover:text-gray-800"
              >
                <ArrowLeft className="w-5 h-5 mr-2" />
                <span>Back to Main Chat</span>
              </Link>
              <div className="border-l border-gray-300 pl-4">
                <h1 className="text-xl font-semibold text-gray-800 flex items-center">
                  <MessageCircle className="w-6 h-6 mr-2 text-primary-500" />
                  Chat Branches
                </h1>
                <p className="text-sm text-gray-600">
                  {session.title}
                </p>
              </div>
            </div>
            <Button onClick={() => setShowNewBranchDialog(true)}>
              <Plus className="w-4 h-4 mr-2" />
              New Branch
            </Button>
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

      {/* Content */}
      <div className="max-w-7xl mx-auto p-4">
        {/* Empty State */}
        {branches.length === 0 && (
          <div className="text-center py-12">
            <MessageCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No branches yet</h3>
            <p className="text-gray-600 mb-6">Start a conversation to create your first branch in this session.</p>
            <Button onClick={() => setShowNewBranchDialog(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Create First Branch
            </Button>
          </div>
        )}

        {/* Branch Tree */}
        {branches.length > 0 && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
            <BranchTree
              branches={branchTree}
              onBranchSelect={handleBranchSelect}
              showHighlightButton={false}
            />
          </div>
        )}

        {filteredBranches.length === 0 && searchTerm && branches.length > 0 && (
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

      {/* New Branch Dialog */}
      {showNewBranchDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">Create New Branch</h3>
            </div>
            <div className="px-6 py-4">
              <label htmlFor="prompt" className="block text-sm font-medium text-gray-700 mb-2">
                What would you like to discuss?
              </label>
              <textarea
                id="prompt"
                value={newBranchPrompt}
                onChange={(e) => setNewBranchPrompt(e.target.value)}
                placeholder="Enter your question or topic..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                rows={4}
                disabled={isCreatingBranch}
              />
            </div>
            <div className="px-6 py-4 border-t border-gray-200 flex justify-end space-x-3">
              <Button
                variant="outline"
                onClick={() => {
                  setShowNewBranchDialog(false);
                  setNewBranchPrompt('');
                }}
                disabled={isCreatingBranch}
              >
                Cancel
              </Button>
              <Button
                onClick={handleCreateBranch}
                disabled={!newBranchPrompt.trim() || isCreatingBranch}
              >
                {isCreatingBranch ? 'Creating...' : 'Create Branch'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}