'use client';

import { storage } from './firebase';
import { ref, uploadBytesResumable, getDownloadURL, UploadTaskSnapshot } from 'firebase/storage';
import { PDFDocument } from 'pdf-lib';

export interface UploadProgressCallback {
  (progress: number, snapshot: UploadTaskSnapshot): void;
}

export interface UploadErrorCallback {
  (error: Error): void;
}

export interface UploadCompleteCallback {
  (downloadURL: string, metadata: UploadMetadata): void;
}

export interface UploadMetadata {
  title: string;
  author: string;
  totalPages: number;
  fileSize: number;
  fileName: string;
  fullPath: string;
}

export interface ChunkedUploadOptions {
  file: File;
  title?: string;
  author?: string;
  userEmail: string;
  onProgress?: UploadProgressCallback;
  onError?: UploadErrorCallback;
  onComplete?: UploadCompleteCallback;
  chunkSize?: number; // Firebase handles chunking automatically with resumable uploads
}

export class FirebaseChunkedUploader {
  private uploadTask: ReturnType<typeof uploadBytesResumable> | null = null;
  private isPaused = false;
  private isCompleted = false;

  // Static method for extracting metadata without upload
  static async extractPDFMetadata(file: File, providedTitle?: string, providedAuthor?: string) {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(arrayBuffer);

      const totalPages = pdfDoc.getPageCount();

      // Try to extract metadata
      const metadata = {
        title: pdfDoc.getTitle() || providedTitle || file.name.replace(/\.pdf$/i, ''),
        author: pdfDoc.getAuthor() || providedAuthor || 'Unknown Author',
      };

      return {
        totalPages,
        title: metadata.title,
        author: metadata.author,
        isValid: true
      };
    } catch (error) {
      console.error('Error extracting PDF metadata:', error);
      throw new Error('Invalid PDF file or corrupted');
    }
  }

  async extractPDFMetadata(file: File, providedTitle?: string, providedAuthor?: string) {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(arrayBuffer);
      
      const totalPages = pdfDoc.getPageCount();
      
      // Try to extract metadata
      const metadata = {
        title: pdfDoc.getTitle() || providedTitle || file.name.replace(/\.pdf$/i, ''),
        author: pdfDoc.getAuthor() || providedAuthor || 'Unknown Author',
      };

      return {
        totalPages,
        title: metadata.title,
        author: metadata.author,
        isValid: true
      };
    } catch (error) {
      console.error('Error extracting PDF metadata:', error);
      throw new Error('Invalid PDF file or corrupted');
    }
  }

  async startUpload(options: ChunkedUploadOptions): Promise<void> {
    if (!storage) {
      throw new Error('Firebase Storage not initialized');
    }

    const { 
      file, 
      title, 
      author, 
      userEmail, 
      onProgress, 
      onError, 
      onComplete 
    } = options;

    try {
      // Validate file
      if (file.type !== 'application/pdf') {
        throw new Error('Only PDF files are allowed');
      }

      if (file.size > 100 * 1024 * 1024) { // 100MB limit
        throw new Error('File size must be less than 100MB');
      }

      // Extract PDF metadata
      const pdfMetadata = await this.extractPDFMetadata(file, title, author);

      // Generate unique filename
      const timestamp = Date.now();
      const sanitizedEmail = userEmail.replace('@', '_at_').replace(/[^a-zA-Z0-9_]/g, '_');
      const fileName = `${sanitizedEmail}_${timestamp}_${file.name.replace(/[^a-zA-Z0-9._]/g, '_')}`;
      const filePath = `cqoria/pdfs/${fileName}`;

      // Create Firebase storage reference
      const storageRef = ref(storage, filePath);

      // Create resumable upload task with metadata
      const metadata = {
        contentType: 'application/pdf',
        customMetadata: {
          uploadedAt: new Date().toISOString(),
          originalName: file.name,
          title: pdfMetadata.title,
          author: pdfMetadata.author,
          userEmail: userEmail,
          totalPages: pdfMetadata.totalPages.toString(),
        },
      };

      // Use Firebase's resumable upload (automatically handles chunking)
      this.uploadTask = uploadBytesResumable(storageRef, file, metadata);

      // Set up progress listener
      this.uploadTask.on('state_changed', 
        (snapshot: UploadTaskSnapshot) => {
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          onProgress?.(progress, snapshot);
        },
        (error: Error) => {
          console.error('Upload error:', error);
          let errorMessage = 'Upload failed';
          
          const firebaseError = error as { code?: string; message?: string };
          switch (firebaseError.code) {
            case 'storage/unauthorized':
              errorMessage = 'Unauthorized. Please check Firebase rules.';
              break;
            case 'storage/canceled':
              errorMessage = 'Upload was canceled.';
              break;
            case 'storage/unknown':
              errorMessage = 'Unknown error occurred.';
              break;
            case 'storage/retry-limit-exceeded':
              errorMessage = 'Upload retry limit exceeded. Please try again.';
              break;
            case 'storage/invalid-format':
              errorMessage = 'Invalid file format.';
              break;
            case 'storage/quota-exceeded':
              errorMessage = 'Storage quota exceeded.';
              break;
            default:
              errorMessage = firebaseError.message || 'Upload failed';
          }
          
          onError?.(new Error(errorMessage));
        },
        async () => {
          try {
            // Upload completed successfully
            if (!this.uploadTask) {
              onError?.(new Error('Upload task not found'));
              return;
            }
            const downloadURL = await getDownloadURL(this.uploadTask.snapshot.ref);
            
            const uploadMetadata: UploadMetadata = {
              title: pdfMetadata.title,
              author: pdfMetadata.author,
              totalPages: pdfMetadata.totalPages,
              fileSize: file.size,
              fileName: fileName,
              fullPath: filePath,
            };

            this.isCompleted = true;
            onComplete?.(downloadURL, uploadMetadata);
          } catch {
            onError?.(new Error('Failed to get download URL'));
          }
        }
      );

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Upload initialization failed';
      onError?.(new Error(errorMessage));
    }
  }

  pause(): void {
    if (this.uploadTask && !this.isPaused && !this.isCompleted) {
      this.uploadTask.pause();
      this.isPaused = true;
    }
  }

  resume(): void {
    if (this.uploadTask && this.isPaused && !this.isCompleted) {
      this.uploadTask.resume();
      this.isPaused = false;
    }
  }

  cancel(): void {
    if (this.uploadTask && !this.isCompleted) {
      this.uploadTask.cancel();
    }
  }

  getState(): string {
    if (!this.uploadTask) return 'not_started';
    if (this.isCompleted) return 'completed';
    if (this.isPaused) return 'paused';
    return this.uploadTask.snapshot?.state || 'unknown';
  }

  getBytesTransferred(): number {
    return this.uploadTask?.snapshot?.bytesTransferred || 0;
  }

  getTotalBytes(): number {
    return this.uploadTask?.snapshot?.totalBytes || 0;
  }
}

// Utility function for simple uploads
export const uploadPDFToFirebase = async (options: ChunkedUploadOptions): Promise<{ downloadURL: string; metadata: UploadMetadata }> => {
  return new Promise((resolve, reject) => {
    const uploader = new FirebaseChunkedUploader();
    
    uploader.startUpload({
      ...options,
      onComplete: (downloadURL, metadata) => {
        resolve({ downloadURL, metadata });
      },
      onError: (error) => {
        reject(error);
      },
    });
  });
};