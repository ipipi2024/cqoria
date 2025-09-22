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
ChatBranchSchema.index({ userId: 1, sessionId: 1, createdAt: -1 });
ChatBranchSchema.index({ parentBranchId: 1 });
ChatBranchSchema.index({ userId: 1, status: 1 });

export const ChatBranch = mongoose.models.ChatBranch || mongoose.model('ChatBranch', ChatBranchSchema);