import mongoose from 'mongoose';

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
  title: {
    type: String,
    required: true,
    trim: true,
  },
  prompt: {
    type: String,
    required: true,
    trim: true,
  },
  messageCount: {
    type: Number,
    default: 0,
  },
  lastMessageAt: {
    type: Date,
  },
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