'use client';

import { useState, useCallback } from 'react';
import { Upload, FileText, X, CheckCircle, AlertCircle, Pause, Play, Square } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { FirebaseChunkedUploader, UploadMetadata } from '@/lib/firebase-chunked-upload';
import { BookResponse } from '@/types/book';

interface BookUploadProps {
  onUploadSuccess?: (bookData: { data: BookResponse }) => void;
}

export default function BookUpload({ onUploadSuccess }: BookUploadProps) {
  const { data: session } = useSession();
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

      // Auto-fill title if empty and we have metadata or filename
      if (!formData.title) {
        const titleToUse = metadata.title !== 'Unknown Author' ? metadata.title : file.name.replace(/\.pdf$/i, '');
        setFormData(prev => ({ ...prev, title: titleToUse }));
      }

      // Auto-fill author if empty and we have metadata author (not the default "Unknown Author")
      if (!formData.author && metadata.author && metadata.author !== 'Unknown Author') {
        setFormData(prev => ({ ...prev, author: metadata.author }));
      }
    } catch (error) {
      console.warn('Could not extract PDF metadata, using filename for title:', error);

      // Fallback: auto-fill title from filename if empty
      if (!formData.title) {
        const fileName = file.name.replace(/\.pdf$/i, '');
        setFormData(prev => ({ ...prev, title: fileName }));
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
            
            // Reset form
            setTimeout(() => {
              setSelectedFile(null);
              setFormData({ title: '', author: '' });
              setUploadProgress(0);
              setBytesTransferred(0);
              setTotalBytes(0);
              setSuccess(false);
              setUploadState('idle');
              setUploader(null);
              onUploadSuccess?.(bookData);
            }, 2000);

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
    <div className="w-full max-w-md mx-auto p-6 bg-white border border-gray-200 rounded-lg shadow-sm">
      <h2 className="text-xl font-semibold mb-4 text-gray-800">Upload PDF Book</h2>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* File Upload Area */}
        <div
          className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
            isDragOver
              ? 'border-blue-400 bg-blue-50'
              : selectedFile
              ? 'border-green-400 bg-green-50'
              : 'border-gray-300 bg-gray-50 hover:border-gray-400'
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
            <div className="flex items-center justify-center space-x-2">
              <FileText className="w-8 h-8 text-green-500" />
              <div>
                <p className="text-sm font-medium text-green-700">{selectedFile.name}</p>
                <p className="text-xs text-gray-500">
                  {(selectedFile.size / (1024 * 1024)).toFixed(1)} MB
                </p>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  removeFile();
                }}
                className="ml-2 text-gray-400 hover:text-red-500"
                disabled={uploading}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div>
              <Upload className="w-12 h-12 text-gray-400 mx-auto mb-2" />
              <p className="text-gray-600">
                Drag & drop your PDF here, or <span className="text-blue-500">browse</span>
              </p>
              <p className="text-xs text-gray-400 mt-1">Maximum file size: 100MB</p>
            </div>
          )}
        </div>

        {/* Form Fields */}
        <div className="space-y-3">
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
              Title *
            </label>
            <input
              type="text"
              id="title"
              value={formData.title}
              onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 placeholder-gray-500"
              placeholder="Enter book title"
              disabled={uploading}
              required
            />
          </div>

          <div>
            <label htmlFor="author" className="block text-sm font-medium text-gray-700 mb-1">
              Author *
            </label>
            <input
              type="text"
              id="author"
              value={formData.author}
              onChange={(e) => setFormData(prev => ({ ...prev, author: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 placeholder-gray-500"
              placeholder="Enter author name"
              disabled={uploading}
              required
            />
          </div>
        </div>

        {/* Progress Bar */}
        {uploading && (
          <div className="w-full">
            <div className="flex justify-between text-sm text-gray-600 mb-1">
              <span>
                {uploadState === 'uploading' ? 'Uploading...' : 
                 uploadState === 'paused' ? 'Upload Paused' : 'Processing...'}
              </span>
              <span>{uploadProgress}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all duration-300 ${
                  uploadState === 'paused' ? 'bg-yellow-500' : 'bg-blue-500'
                }`}
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
            {totalBytes > 0 && (
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>{(bytesTransferred / (1024 * 1024)).toFixed(1)} MB</span>
                <span>{(totalBytes / (1024 * 1024)).toFixed(1)} MB</span>
              </div>
            )}
            
            {/* Upload Controls */}
            {(uploadState === 'uploading' || uploadState === 'paused') && (
              <div className="flex gap-2 mt-2">
                <button
                  type="button"
                  onClick={handlePauseResume}
                  className="flex items-center gap-1 px-3 py-1 text-sm bg-yellow-500 text-white rounded hover:bg-yellow-600 transition-colors"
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
                  className="flex items-center gap-1 px-3 py-1 text-sm bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
                >
                  <Square className="w-3 h-3" /> Cancel
                </button>
              </div>
            )}
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="flex items-center space-x-2 text-red-600 text-sm">
            <AlertCircle className="w-4 h-4" />
            <span>{error}</span>
          </div>
        )}

        {/* Success Message */}
        {success && (
          <div className="flex items-center space-x-2 text-green-600 text-sm">
            <CheckCircle className="w-4 h-4" />
            <span>Book uploaded successfully!</span>
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={!selectedFile || uploading || !formData.title.trim() || !formData.author.trim() || !session?.user?.email}
          className="w-full px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {uploading ? (
            uploadState === 'uploading' ? 'Uploading...' :
            uploadState === 'paused' ? 'Paused' : 'Processing...'
          ) : 'Upload Book'}
        </button>
        
        {!session?.user?.email && (
          <p className="text-sm text-red-600 text-center">Please sign in to upload files</p>
        )}
      </form>
    </div>
  );
}