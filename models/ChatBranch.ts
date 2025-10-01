import mongoose from 'mongoose';

const ChatBranchSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  sessionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ChatSession',
    required: true,
    index: true,
  },
  parentBranchId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ChatBranch',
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
  // New fields for collaborative branching
  isShared: {
    type: Boolean,
    default: false,
    index: true,
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
}, {
  timestamps: true,
});

// Indexes for efficient querying
ChatBranchSchema.index({ userId: 1, sessionId: 1, createdAt: -1 });
ChatBranchSchema.index({ parentBranchId: 1 });
ChatBranchSchema.index({ userId: 1, status: 1 });
ChatBranchSchema.index({ sessionId: 1, isShared: 1 });
ChatBranchSchema.index({ createdBy: 1, sessionId: 1 });

export const ChatBranch = mongoose.models.ChatBranch || mongoose.model('ChatBranch', ChatBranchSchema);