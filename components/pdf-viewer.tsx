'use client';

import { useState, useEffect } from 'react';
import {
  ArrowLeft,
  GitBranch,
  PanelRightClose,
  Plus,
  ExternalLink
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BookResponse } from '@/types/book';
import BranchTree from './navigation/BranchTree';
import { buildBranchTree, QueryBranchData } from '@/lib/utils/branch-tree';
import { Button } from '@/components/ui/button';
import { shouldSidebarBeOpenByDefault, getDeviceInfo } from '@/lib/utils/device-detection';

interface PDFViewerProps {
  book: BookResponse;
  onPageChange?: (page: number) => void;
}

export default function PDFViewer({ book, onPageChange }: PDFViewerProps) {
  const router = useRouter();
  const [branches, setBranches] = useState<QueryBranchData[]>([]);
  const [sidebarVisible, setSidebarVisible] = useState<boolean>(shouldSidebarBeOpenByDefault());
  const [isCreatingBranch, setIsCreatingBranch] = useState<boolean>(false);
  const [showBranchModal, setShowBranchModal] = useState<boolean>(false);
  const [branchText, setBranchText] = useState<string>('');
  const [branchTitle, setBranchTitle] = useState<string>('');

  // Get device info for hybrid rendering
  const deviceInfo = getDeviceInfo();
  const shouldUseGoogleViewer = deviceInfo.isMobile || deviceInfo.isTablet;

  // Fetch branches for this book
  useEffect(() => {
    const fetchBranches = async () => {
      try {
        const response = await fetch(`/api/books/${book.id}/branches`);
        if (response.ok) {
          const data = await response.json();
          setBranches(data.branches || []);
        }
      } catch (error) {
        console.error('Error fetching branches:', error);
      }
    };

    fetchBranches();
  }, [book.id]);

  const handleCreateBranch = () => {
    setShowBranchModal(true);
    // Try to get clipboard text if possible
    if (navigator.clipboard && navigator.clipboard.readText) {
      navigator.clipboard.readText()
        .then(text => {
          if (text.trim()) {
            setBranchText(text.trim());
          }
        })
        .catch(() => {
          // Clipboard access denied, that's fine
        });
    }
  };

  const handleSubmitBranch = async () => {
    if (!branchText.trim() || !branchTitle.trim()) return;

    setIsCreatingBranch(true);
    try {
      const response = await fetch(`/api/books/${book.id}/branches`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: branchTitle.trim(),
          prompt: branchText.trim()
        })
      });

      if (response.ok) {
        const data = await response.json();
        router.push(`/books/${book.id}/branch/${data.branch._id}`);
      }
    } catch (error) {
      console.error('Error creating branch:', error);
    } finally {
      setIsCreatingBranch(false);
      setShowBranchModal(false);
      setBranchText('');
      setBranchTitle('');
    }
  };

  const openInNewTab = () => {
    window.open(book.fileUrl, '_blank');
  };

  const branchTree = buildBranchTree(branches);

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Main Content */}
      <div className={`flex-1 transition-all duration-300 ${sidebarVisible ? 'mr-80' : 'mr-0'}`}>
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Link
              href="/books"
              className="flex items-center text-gray-600 hover:text-gray-900 transition-colors"
            >
              <ArrowLeft className="w-4 h-4 mr-1" />
              Back to Library
            </Link>
            <div className="border-l border-gray-300 pl-4">
              <h1 className="font-medium text-gray-900 truncate max-w-md">
                {book.title}
              </h1>
              <p className="text-sm text-gray-500">{book.author}</p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <Button
              onClick={openInNewTab}
              variant="outline"
              className="border-gray-300"
            >
              <ExternalLink className="w-4 h-4 mr-2" />
              Open PDF
            </Button>

            <Button
              onClick={handleCreateBranch}
              className="bg-primary-500 hover:bg-primary-600 text-white"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create Branch
            </Button>

            <Button
              variant="outline"
              onClick={() => setSidebarVisible(!sidebarVisible)}
              className="border-gray-300"
            >
              {sidebarVisible ? (
                <PanelRightClose className="w-4 h-4" />
              ) : (
                <GitBranch className="w-4 h-4" />
              )}
            </Button>
          </div>
        </div>

        {/* PDF Viewer */}
        <div className="flex-1 p-4">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 h-[calc(100vh-120px)]">
            {shouldUseGoogleViewer ? (
              /* Google Docs Viewer for mobile/tablet - better touch support and text selection */
              <iframe
                src={`https://docs.google.com/viewer?url=${encodeURIComponent(book.fileUrl)}&embedded=true`}
                width="100%"
                height="100%"
                className="rounded-lg"
                title={`${book.title} - PDF Viewer`}
              />
            ) : (
              /* Browser-native PDF viewer for desktop */
              <object
                data={book.fileUrl}
                type="application/pdf"
                width="100%"
                height="100%"
                className="rounded-lg"
              >
                {/* Fallback content */}
                <div className="flex flex-col items-center justify-center h-full p-8 text-center">
                  <div className="max-w-md">
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      PDF Viewer Not Available
                    </h3>
                    <p className="text-gray-600 mb-6">
                      Your browser doesn&apos;t support inline PDF viewing. You can download or open the PDF in a new tab to read it.
                    </p>

                    <div className="space-y-3">
                      <Button
                        onClick={openInNewTab}
                        className="w-full bg-primary-500 hover:bg-primary-600 text-white"
                      >
                        <ExternalLink className="w-4 h-4 mr-2" />
                        Open PDF in New Tab
                      </Button>

                      <a
                        href={book.fileUrl}
                        download={`${book.title}.pdf`}
                        className="inline-flex items-center justify-center w-full px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                      >
                        Download PDF
                      </a>
                    </div>

                    <p className="text-sm text-gray-500 mt-6">
                      💡 <strong>Tip:</strong> After reading, copy any interesting text and come back here to create branches for AI discussions.
                    </p>
                  </div>
                </div>
              </object>
            )}
          </div>
        </div>
      </div>

      {/* Branch Creation Modal */}
      {showBranchModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-medium mb-4">Create New Branch</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Branch Title
                </label>
                <input
                  type="text"
                  value={branchTitle}
                  onChange={(e) => setBranchTitle(e.target.value)}
                  placeholder="Enter a title for this branch"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Question or Text
                </label>
                <textarea
                  value={branchText}
                  onChange={(e) => setBranchText(e.target.value)}
                  placeholder="Paste copied text or enter your question here"
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
                <p className="text-xs text-gray-500 mt-1">
                  💡 Tip: Copy text from the PDF and paste it here, or type your own question
                </p>
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <Button
                variant="outline"
                onClick={() => {
                  setShowBranchModal(false);
                  setBranchText('');
                  setBranchTitle('');
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSubmitBranch}
                disabled={!branchText.trim() || !branchTitle.trim() || isCreatingBranch}
                className="bg-primary-500 hover:bg-primary-600 text-white"
              >
                {isCreatingBranch ? 'Creating...' : 'Create Branch'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Sidebar */}
      {sidebarVisible && (
        <div className="fixed right-0 top-0 h-full w-80 bg-white border-l border-gray-200 z-40">
          <div className="h-full flex flex-col">
            <div className="p-4 border-b border-gray-200">
              <h2 className="font-medium text-gray-900 flex items-center">
                <GitBranch className="w-4 h-4 mr-2" />
                Knowledge Branches
              </h2>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {branchTree.length > 0 ? (
                <BranchTree
                  branches={branchTree}
                  onBranchSelect={(branchId) => router.push(`/books/${book.id}/branch/${branchId}`)}
                />
              ) : (
                <div className="text-center text-gray-500 mt-8">
                  <GitBranch className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No branches yet</p>
                  <p className="text-xs mt-1">Create your first branch to start exploring!</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}