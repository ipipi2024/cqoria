'use client';

import { BodyText } from '@/components/ui/typography';
import CollapsibleSidebarWithBooks from '@/components/navigation/CollapsibleSidebarWithBooks';
import BookUpload from '@/components/book-upload';

export default function BookLibraryWithSidebar() {
  const handleUploadSuccess = () => {
    // Refresh the books list in sidebar
    window.location.reload();
  };

  return (
    <CollapsibleSidebarWithBooks>
      <div className="min-h-screen bg-learning-cream">
        {/* Main Content */}
        <div className="flex flex-col min-h-screen">
          {/* Upload Section */}
          <div className="flex-1 flex flex-col items-center justify-center px-4 py-8">
            <div className="max-w-2xl w-full text-center">
              <div className="mb-12">
                <BodyText color="secondary" className="text-xl mb-8">
                  Upload PDF books to your personal library.
                </BodyText>
              </div>

              {/* Use existing BookUpload component */}
              <BookUpload onUploadSuccess={handleUploadSuccess} />
            </div>
          </div>
        </div>
      </div>
    </CollapsibleSidebarWithBooks>
  );
}