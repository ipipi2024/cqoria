'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, Menu } from 'lucide-react';
import { useSession, signOut } from 'next-auth/react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { BodyText } from '@/components/ui/typography';

interface CollapsibleSidebarProps {
  children: React.ReactNode;
}

export default function CollapsibleSidebar({ children }: CollapsibleSidebarProps) {
  const { data: session } = useSession();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-learning-cream">
      {/* Collapsible Sidebar */}
      <div
        className={`fixed left-0 top-0 h-full bg-learning-cream/95 backdrop-blur-sm border-r border-gray-200 transition-all duration-300 z-50 ${
          // Desktop behavior
          isCollapsed ? 'hidden lg:block lg:w-12' : 'hidden lg:block lg:w-80'
        } ${
          // Mobile behavior
          isMobileOpen ? 'block w-80' : ''
        }`}
      >
        {/* Collapse/Expand Button - Desktop only */}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="absolute right-0 top-1/2 transform -translate-y-1/2 translate-x-1/2 bg-white border border-gray-200 rounded-full p-2 shadow-sm hover:shadow-md transition-all duration-200 z-10 hidden lg:block"
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCollapsed ? (
            <ChevronRight className="w-4 h-4 text-gray-600" />
          ) : (
            <ChevronLeft className="w-4 h-4 text-gray-600" />
          )}
        </button>

        {/* Mobile Close Button */}
        <button
          onClick={() => setIsMobileOpen(false)}
          className="absolute right-4 top-4 lg:hidden bg-white border border-gray-200 rounded-full p-2 shadow-sm hover:shadow-md transition-all duration-200"
          title="Close menu"
        >
          <ChevronLeft className="w-4 h-4 text-gray-600" />
        </button>

        {/* Sidebar Content */}
        <div className={`h-full overflow-hidden transition-opacity duration-300 ${isCollapsed && !isMobileOpen ? 'lg:opacity-0' : 'opacity-100'}`}>
          <div className="p-6 h-full flex flex-col pt-16 lg:pt-6">
            {/* Logo */}
            <div className="mb-8">
              <Link
                href="/"
                className="text-xl font-bold text-primary-600 hover:text-primary-700 transition-colors"
              >
                CQORIA
              </Link>
            </div>

            {/* Navigation Links */}
            <nav className="flex flex-col space-y-4 mb-8">
              <Link
                href="/books"
                className="text-sm text-gray-600 hover:text-gray-900 transition-colors py-2 px-3 rounded-lg hover:bg-gray-100"
              >
                Books
              </Link>
              <Link
                href="/chat/sessions"
                className="text-sm text-gray-600 hover:text-gray-900 transition-colors py-2 px-3 rounded-lg hover:bg-gray-100"
              >
                Chat History
              </Link>
              <Link
                href="/chat"
                className="text-sm text-primary-600 font-medium transition-colors py-2 px-3 rounded-lg bg-primary-50"
              >
                New Chat
              </Link>
            </nav>

            {/* User Section */}
            {session && (
              <div className="mt-auto border-t border-gray-200 pt-4">
                <div className="mb-4">
                  <BodyText color="secondary" className="text-sm break-all">
                    {session.user?.email}
                  </BodyText>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => signOut({ callbackUrl: '/' })}
                  className="w-full border-red-300 text-red-700 hover:bg-red-50 hover:border-red-400"
                >
                  Sign Out
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Overlay */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Main Content Area */}
      <div className={`flex-1 transition-all duration-300 ${isCollapsed ? 'lg:ml-12' : 'lg:ml-80'}`}>
        {/* Mobile Menu Button */}
        <button
          onClick={() => setIsMobileOpen(!isMobileOpen)}
          className="fixed top-4 left-4 lg:hidden bg-white border border-gray-200 rounded-full p-2 shadow-sm hover:shadow-md transition-all duration-200 z-40"
          title="Open menu"
        >
          <Menu className="w-4 h-4 text-gray-600" />
        </button>

        {children}
      </div>
    </div>
  );
}