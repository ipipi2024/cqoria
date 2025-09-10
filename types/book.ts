import { Types } from 'mongoose';

export interface HighlightReference {
  id: string;
  page: number;
  text: string;
  position: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  color?: string;
  note?: string;
  createdAt: Date;
}

export interface LastReadPosition {
  page: number;
  scrollTop?: number;
  timestamp: Date;
}

export interface Book {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  title: string;
  author: string;
  fileUrl: string;
  fileType: 'pdf';
  totalPages: number;
  currentPage: number;
  lastReadPosition: LastReadPosition;
  highlights: HighlightReference[];
  thumbnail?: string;
  fileSize?: number;
  publicId: string; // Cloudinary public ID for file management
  createdAt: Date;
  updatedAt: Date;
}

export interface BookUploadData {
  title: string;
  author: string;
  file: File;
}

export interface BookMetadata {
  title: string;
  author: string;
  totalPages: number;
  fileSize: number;
}

export interface CreateBookRequest {
  title: string;
  author: string;
  fileUrl: string;
  totalPages: number;
  fileSize: number;
  publicId: string;
  thumbnail?: string;
}

export interface UpdateBookRequest {
  title?: string;
  author?: string;
  currentPage?: number;
  lastReadPosition?: LastReadPosition;
  highlights?: HighlightReference[];
}

export interface BookResponse {
  id: string;
  userId: string;
  title: string;
  author: string;
  fileUrl: string;
  fileType: 'pdf';
  totalPages: number;
  currentPage: number;
  lastReadPosition: LastReadPosition;
  highlights: HighlightReference[];
  thumbnail?: string;
  fileSize?: number;
  createdAt: string;
  updatedAt: string;
}

export interface BooksListResponse {
  books: BookResponse[];
  total: number;
  page: number;
  limit: number;
}

// Interface for Mongoose lean query results
export interface BookLeanDocument {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  title: string;
  author: string;
  fileUrl: string;
  fileType: 'pdf';
  totalPages: number;
  currentPage: number;
  lastReadPosition: LastReadPosition;
  highlights: HighlightReference[];
  thumbnail?: string;
  fileSize?: number;
  publicId: string;
  createdAt: Date;
  updatedAt: Date;
}