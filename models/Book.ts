import mongoose from 'mongoose';

const HighlightReferenceSchema = new mongoose.Schema({
  page: {
    type: Number,
    required: true,
  },
  text: {
    type: String,
    required: true,
  },
  position: {
    x: { type: Number, required: true },
    y: { type: Number, required: true },
    width: { type: Number, required: true },
    height: { type: Number, required: true },
  },
  color: {
    type: String,
    default: '#ffff00',
  },
  note: {
    type: String,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const LastReadPositionSchema = new mongoose.Schema({
  page: {
    type: Number,
    required: true,
    default: 1,
  },
  scrollTop: {
    type: Number,
    default: 0,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
}, { _id: false });

const BookSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  title: {
    type: String,
    required: true,
    trim: true,
  },
  author: {
    type: String,
    required: true,
    trim: true,
  },
  fileUrl: {
    type: String,
    required: true,
  },
  fileType: {
    type: String,
    enum: ['pdf'],
    default: 'pdf',
  },
  totalPages: {
    type: Number,
    required: true,
    min: 1,
  },
  currentPage: {
    type: Number,
    default: 1,
    min: 1,
  },
  lastReadPosition: {
    type: LastReadPositionSchema,
    default: () => ({
      page: 1,
      scrollTop: 0,
      timestamp: new Date(),
    }),
  },
  highlights: [HighlightReferenceSchema],
  thumbnail: {
    type: String,
  },
  fileSize: {
    type: Number,
  },
  publicId: {
    type: String,
    required: true,
  },
}, {
  timestamps: true,
});

BookSchema.index({ userId: 1, createdAt: -1 });

export const Book = mongoose.models.Book || mongoose.model('Book', BookSchema);