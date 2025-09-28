import mongoose from 'mongoose';

const ChatSessionSchema = new mongoose.Schema({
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
    default: 'New Chat Session',
  },
  description: {
    type: String,
    trim: true,
  },
  status: {
    type: String,
    enum: ['active', 'archived'],
    default: 'active',
  },
  isShared: {
    type: Boolean,
    default: false,
    index: true,
  },
  shareSettings: {
    allowInvites: {
      type: Boolean,
      default: true,
    },
    maxParticipants: {
      type: Number,
      default: 10,
      min: 2,
      max: 50,
    },
    participantPermissions: {
      canInviteOthers: {
        type: Boolean,
        default: false,
      },
      canModifySession: {
        type: Boolean,
        default: false,
      },
    },
  },
  lastActivity: {
    type: Date,
    default: Date.now,
  },
  messageCount: {
    type: Number,
    default: 0,
  },
  lastMessageAt: {
    type: Date,
  },
}, {
  timestamps: true,
});

// Indexes for efficient querying
ChatSessionSchema.index({ userId: 1, createdAt: -1 });
ChatSessionSchema.index({ userId: 1, status: 1 });
ChatSessionSchema.index({ userId: 1, lastActivity: -1 });
ChatSessionSchema.index({ isShared: 1, status: 1 });
ChatSessionSchema.index({ userId: 1, isShared: 1 });

export const ChatSession = mongoose.models.ChatSession || mongoose.model('ChatSession', ChatSessionSchema);