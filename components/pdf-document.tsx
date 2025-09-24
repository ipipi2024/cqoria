'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';
import { Loader } from 'lucide-react';

// Set up PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';

interface PDFDocumentProps {
  fileUrl: string;
  currentPage: number;
  scale: number;
  onLoadSuccess: ({ numPages }: { numPages: number }) => void;
  onLoadError: (error: Error) => void;
}

export default function PDFDocument({
  fileUrl,
  currentPage,
  scale,
  onLoadSuccess,
  onLoadError,
}: PDFDocumentProps) {
  const [pageWidth, setPageWidth] = useState<number | undefined>(undefined);
  const pageRef = useRef<HTMLDivElement>(null);
  const rafId = useRef<number | null>(null);

  useEffect(() => {
    const updatePageWidth = () => {
      if (typeof window !== 'undefined') {
        const isMobile = window.innerWidth <= 768;
        setPageWidth(isMobile ? Math.min(window.innerWidth - 32, 600) : undefined);
      }
    };

    const handleOrientationChange = () => {
      // Use requestAnimationFrame for immediate, smooth updates
      if (rafId.current) cancelAnimationFrame(rafId.current);

      rafId.current = requestAnimationFrame(() => {
        updatePageWidth();
      });
    };

    updatePageWidth();
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', updatePageWidth);
      window.addEventListener('orientationchange', handleOrientationChange);

      return () => {
        window.removeEventListener('resize', updatePageWidth);
        window.removeEventListener('orientationchange', handleOrientationChange);
        if (rafId.current) cancelAnimationFrame(rafId.current);
      };
    }
  }, []);

  const handleLoadSuccess = ({ numPages }: { numPages: number }) => {
    onLoadSuccess({ numPages });
  };

  return (
    <Document
      file={fileUrl}
      onLoadSuccess={handleLoadSuccess}
      onLoadError={onLoadError}
      loading={
        <div className="flex items-center justify-center p-8 min-h-[500px]">
          <div className="text-center">
            <Loader className="w-8 h-8 animate-spin text-blue-500 mx-auto mb-4" />
            <p className="text-gray-600">Loading PDF...</p>
          </div>
        </div>
      }
      error={
        <div className="flex items-center justify-center p-8">
          <div className="bg-red-100 text-red-700 p-4 rounded-lg">
            <p className="font-medium">Error Loading PDF</p>
            <p className="text-sm mt-1">Please check if the file exists and is accessible.</p>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        {/* Single page rendering - only render current page to prevent memory issues */}
        <div className="w-full flex justify-center">
          <div
            ref={pageRef}
            className="relative"
            data-pdf-container
            style={{
              cursor: 'text',
              userSelect: 'text',
              WebkitUserSelect: 'text',
            }}
          >
            <Page
              pageNumber={currentPage}
              scale={scale}
              className="shadow-lg max-w-full h-auto"
              width={pageWidth}
              loading={
                <div className="flex items-center justify-center p-8 min-h-[400px] sm:min-h-[600px] bg-gray-100 rounded w-full max-w-full">
                  <Loader className="w-6 h-6 animate-spin text-blue-500" />
                </div>
              }
            />
          </div>
        </div>
      </div>
    </Document>
  );
}