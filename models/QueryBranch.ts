import mongoose from 'mongoose';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  saved: boolean;
}

const ChatMessageSchema = new mongoose.Schema({
  role: {
    type: String,
    enum: ['user', 'assistant'],
    required: true,
  },
  content: {
    type: String,
    required: true,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
  saved: {
    type: Boolean,
    default: false,
  },
}, { _id: false });

const QueryBranchSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  bookId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Book',
    required: true,
    index: true,
  },
  parentBranchId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'QueryBranch',
    default: null,
  },
  highlightId: {
    type: mongoose.Schema.Types.ObjectId,
    default: null,
  },
  title: {
    type: String,
    required: true,
    trim: true,
  },
  prompt: {
    type: String,
    required: function() {
      return !this.question; // Only required if question doesn't exist
    },
    trim: true,
  },
  question: {
    type: String,
    required: function() {
      return !this.prompt; // Only required if prompt doesn't exist
    },
    trim: true,
  },
  chatHistory: [ChatMessageSchema],
  status: {
    type: String,
    enum: ['active', 'resolved', 'archived'],
    default: 'active',
  },
}, {
  timestamps: true,
});

// Indexes for efficient querying
QueryBranchSchema.index({ userId: 1, bookId: 1, createdAt: -1 });
QueryBranchSchema.index({ parentBranchId: 1 });
QueryBranchSchema.index({ userId: 1, status: 1 });

export const QueryBranch = mongoose.models.QueryBranch || mongoose.model('QueryBranch', QueryBranchSchema);