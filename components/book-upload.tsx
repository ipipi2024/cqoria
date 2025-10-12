'use client';

import { useState, useCallback } from 'react';
import { Upload, FileText, X, CheckCircle, AlertCircle, Pause, Play, Square } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { FirebaseChunkedUploader, UploadMetadata } from '@/lib/firebase-chunked-upload';
import { BookResponse } from '@/types/book';

interface BookUploadProps {
  onUploadSuccess?: (bookData: { data: BookResponse }) => void;
}

export default function BookUpload({ onUploadSuccess }: BookUploadProps) {
  const { data: session } = useSession();
  const router = useRouter();
  const [isDragOver, setIsDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [uploader, setUploader] = useState<FirebaseChunkedUploader | null>(null);
  const [uploadState, setUploadState] = useState<'idle' | 'uploading' | 'paused' | 'completed'>('idle');
  const [bytesTransferred, setBytesTransferred] = useState(0);
  const [totalBytes, setTotalBytes] = useState(0);
  const [formData, setFormData] = useState({
    title: '',
    author: '',
  });

  const handleFileSelection = useCallback(async (file: File) => {
    setError(null);
    setSuccess(false);

    if (file.type !== 'application/pdf') {
      setError('Please select a PDF file');
      return;
    }

    if (file.size > 100 * 1024 * 1024) {
      setError('File size must be less than 100MB');
      return;
    }

    setSelectedFile(file);

    // Extract PDF metadata for auto-filling title and author
    try {
      const metadata = await FirebaseChunkedUploader.extractPDFMetadata(file);

      // Auto-fill title: use metadata, fallback to filename
      if (!formData.title) {
        const titleToUse = metadata.title !== 'Unknown Author' ? metadata.title : file.name.replace(/\.pdf$/i, '');
        setFormData(prev => ({ ...prev, title: titleToUse }));
      }

      // Auto-fill author: use metadata, fallback to generic "Unknown Author"
      if (!formData.author) {
        const authorToUse = metadata.author && metadata.author !== 'Unknown Author'
          ? metadata.author
          : 'Unknown Author';
        setFormData(prev => ({ ...prev, author: authorToUse }));
      }
    } catch (error) {
      console.warn('Could not extract PDF metadata, using defaults:', error);

      // Fallback: auto-fill with defaults
      if (!formData.title) {
        const fileName = file.name.replace(/\.pdf$/i, '');
        setFormData(prev => ({ ...prev, title: fileName }));
      }
      if (!formData.author) {
        setFormData(prev => ({ ...prev, author: 'Unknown Author' }));
      }
    }
  }, [formData.title, formData.author]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFileSelection(files[0]);
    }
  }, [handleFileSelection]);

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelection(file);
    }
  };

  const removeFile = () => {
    setSelectedFile(null);
    setError(null);
    setSuccess(false);
    setUploadProgress(0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedFile) {
      setError('Please select a PDF file');
      return;
    }

    if (!session?.user?.email) {
      setError('Please sign in to upload files');
      return;
    }

    if (!formData.title.trim()) {
      setError('Please enter a title');
      return;
    }

    if (!formData.author.trim()) {
      setError('Please enter an author');
      return;
    }

    setUploading(true);
    setError(null);
    setUploadProgress(0);
    setUploadState('uploading');

    try {
      const chunkedUploader = new FirebaseChunkedUploader();
      setUploader(chunkedUploader);

      await chunkedUploader.startUpload({
        file: selectedFile,
        title: formData.title,
        author: formData.author,
        userEmail: session.user.email,
        onProgress: (progress, snapshot) => {
          setUploadProgress(Math.round(progress * 0.8)); // 80% for upload, 20% for metadata save
          setBytesTransferred(snapshot.bytesTransferred);
          setTotalBytes(snapshot.totalBytes);
        },
        onError: (error) => {
          console.error('Firebase upload error:', error);
          setError(error.message);
          setUploading(false);
          setUploadState('idle');
        },
        onComplete: async (downloadURL, metadata: UploadMetadata) => {
          try {
            setUploadProgress(85);
            
            // Step 1: Process metadata via API
            const uploadResponse = await fetch('/api/books/upload', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                fileUrl: downloadURL,
                title: metadata.title,
                author: metadata.author,
                totalPages: metadata.totalPages,
                fileSize: metadata.fileSize,
                fileName: metadata.fileName,
                fullPath: metadata.fullPath,
              }),
            });

            if (!uploadResponse.ok) {
              const errorData = await uploadResponse.json();
              throw new Error(errorData.error || 'Failed to process upload metadata');
            }

            const uploadResult = await uploadResponse.json();
            setUploadProgress(90);

            // Step 2: Save book to database
            const createResponse = await fetch('/api/books', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                title: uploadResult.data.title,
                author: uploadResult.data.author,
                fileUrl: uploadResult.data.fileUrl,
                totalPages: uploadResult.data.totalPages,
                fileSize: uploadResult.data.fileSize,
                publicId: uploadResult.data.publicId,
              }),
            });

            if (!createResponse.ok) {
              const errorData = await createResponse.json();
              throw new Error(errorData.error || 'Failed to save book');
            }

            const bookData = await createResponse.json();
            setUploadProgress(100);
            setSuccess(true);
            setUploadState('completed');

            // Call the callback if provided
            onUploadSuccess?.(bookData);

            // Redirect to book reading page after short delay
            setTimeout(() => {
              router.push(`/books/${bookData.data.id}`);
            }, 1500);

          } catch (error) {
            console.error('Metadata processing error:', error);
            setError(error instanceof Error ? error.message : 'Failed to save book metadata');
            setUploading(false);
            setUploadState('idle');
          }
        },
      });

    } catch (error) {
      console.error('Upload initialization error:', error);
      setError(error instanceof Error ? error.message : 'Upload failed to start');
      setUploading(false);
      setUploadState('idle');
    }
  };

  const handlePauseResume = () => {
    if (!uploader) return;

    if (uploadState === 'uploading') {
      uploader.pause();
      setUploadState('paused');
    } else if (uploadState === 'paused') {
      uploader.resume();
      setUploadState('uploading');
    }
  };

  const handleCancel = () => {
    if (uploader) {
      uploader.cancel();
      setUploader(null);
    }
    setUploading(false);
    setUploadProgress(0);
    setBytesTransferred(0);
    setTotalBytes(0);
    setUploadState('idle');
    setError(null);
  };

  return (
    <div className="w-full max-w-xl mx-auto">
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* File Upload Area */}
        <div
          className={`relative border-2 border-dashed rounded-2xl p-8 transition-all duration-200 cursor-pointer ${
            isDragOver
              ? 'border-primary-500 bg-primary-25 dark:bg-primary-900/20'
              : selectedFile
              ? 'border-green-400 bg-green-50 dark:border-green-500 dark:bg-green-900/20'
              : 'border-gray-300 dark:border-gray-600 hover:border-primary-400 dark:hover:border-primary-500 hover:bg-primary-25/50 dark:hover:bg-primary-900/10'
          }`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => document.getElementById('file-input')?.click()}
        >
          <input
            id="file-input"
            type="file"
            accept=".pdf,application/pdf"
            onChange={handleFileInputChange}
            className="hidden"
            disabled={uploading}
          />

          {selectedFile ? (
            <div className="text-center">
              <FileText className="w-12 h-12 text-green-500 dark:text-green-400 mx-auto mb-4" />
              <div className="mb-4">
                <p className="font-medium text-green-700 dark:text-green-300">{selectedFile.name}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                </p>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  removeFile();
                }}
                className="text-gray-400 dark:text-gray-500 hover:text-red-500 dark:hover:text-red-400 transition-colors"
                disabled={uploading}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          ) : (
            <div className="text-center">
              <Upload className="w-12 h-12 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
              <p className="mb-2 text-gray-700 dark:text-gray-300">
                Drop your PDF here or{' '}
                <span className="text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 font-medium">browse files</span>
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                PDF files up to 100MB
              </p>
            </div>
          )}
        </div>

        {/* Form Fields */}
        {selectedFile && (
          <div className="space-y-4">
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Title *
              </label>
              <input
                type="text"
                id="title"
                value={formData.title}
                onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-transparent transition-all duration-200"
                placeholder="Enter book title"
                disabled={uploading}
                required
              />
            </div>

            <div>
              <label htmlFor="author" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Author *
              </label>
              <input
                type="text"
                id="author"
                value={formData.author}
                onChange={(e) => setFormData(prev => ({ ...prev, author: e.target.value }))}
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-transparent transition-all duration-200"
                placeholder="Enter author name"
                disabled={uploading}
                required
              />
            </div>
          </div>
        )}

        {/* Progress Bar */}
        {uploading && (
          <div className="w-full p-4 bg-learning-cream/50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl">
            <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400 mb-2">
              <span>
                {uploadState === 'uploading' ? 'Uploading...' :
                 uploadState === 'paused' ? 'Upload Paused' : 'Processing...'}
              </span>
              <span>{uploadProgress}%</span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
              <div
                className={`h-3 rounded-full transition-all duration-300 ${
                  uploadState === 'paused' ? 'bg-yellow-500' : 'bg-primary-500'
                }`}
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
            {totalBytes > 0 && (
              <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mt-2">
                <span>{(bytesTransferred / (1024 * 1024)).toFixed(1)} MB</span>
                <span>{(totalBytes / (1024 * 1024)).toFixed(1)} MB</span>
              </div>
            )}

            {/* Upload Controls */}
            {(uploadState === 'uploading' || uploadState === 'paused') && (
              <div className="flex gap-2 mt-3">
                <button
                  type="button"
                  onClick={handlePauseResume}
                  className="flex items-center gap-1 px-3 py-2 text-sm bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 transition-colors"
                >
                  {uploadState === 'paused' ? (
                    <><Play className="w-3 h-3" /> Resume</>
                  ) : (
                    <><Pause className="w-3 h-3" /> Pause</>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleCancel}
                  className="flex items-center gap-1 px-3 py-2 text-sm bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                >
                  <Square className="w-3 h-3" /> Cancel
                </button>
              </div>
            )}
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-700 dark:text-red-300 text-sm">
            {error}
          </div>
        )}

        {/* Success Message */}
        {success && (
          <div className="p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg text-green-700 dark:text-green-300 text-sm">
            Book uploaded successfully!
          </div>
        )}

        {/* Submit Button */}
        {selectedFile && (
          <button
            type="submit"
            disabled={uploading || !formData.title.trim() || !formData.author.trim() || !session?.user?.email}
            className="w-full px-6 py-3 bg-primary-500 text-white rounded-xl hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 font-medium"
          >
            {uploading ? (
              uploadState === 'uploading' ? 'Uploading...' :
              uploadState === 'paused' ? 'Paused' : 'Processing...'
            ) : 'Upload Book'}
          </button>
        )}

        {!session?.user?.email && (
          <p className="text-sm text-red-600 dark:text-red-400 text-center">Please sign in to upload files</p>
        )}
      </form>
    </div>
  );
}