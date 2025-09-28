import mongoose from 'mongoose';

export interface IChatParticipant extends mongoose.Document {
  sessionId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  role: 'owner' | 'admin' | 'member';
  status: 'active' | 'left' | 'removed';
  joinedAt: Date;
  leftAt?: Date;
  permissions: {
    canInviteOthers: boolean;
    canModifySession: boolean;
    canRemoveParticipants: boolean;
  };
  lastActivity: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ChatParticipantSchema = new mongoose.Schema({
  sessionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ChatSession',
    required: true,
    index: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  role: {
    type: String,
    enum: ['owner', 'admin', 'member'],
    default: 'member',
    index: true,
  },
  status: {
    type: String,
    enum: ['active', 'left', 'removed'],
    default: 'active',
    index: true,
  },
  joinedAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
  leftAt: {
    type: Date,
    default: null,
  },
  permissions: {
    canInviteOthers: {
      type: Boolean,
      default: false,
    },
    canModifySession: {
      type: Boolean,
      default: false,
    },
    canRemoveParticipants: {
      type: Boolean,
      default: false,
    },
  },
  lastActivity: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
});

// Compound indexes for efficient queries
ChatParticipantSchema.index({ sessionId: 1, userId: 1 }, { unique: true });
ChatParticipantSchema.index({ sessionId: 1, status: 1 });
ChatParticipantSchema.index({ userId: 1, status: 1 });
ChatParticipantSchema.index({ sessionId: 1, role: 1 });
ChatParticipantSchema.index({ sessionId: 1, lastActivity: -1 });

// Pre-save middleware to set permissions based on role
ChatParticipantSchema.pre('save', function(next) {
  if (this.role === 'owner') {
    this.permissions = {
      canInviteOthers: true,
      canModifySession: true,
      canRemoveParticipants: true,
    };
  } else if (this.role === 'admin') {
    this.permissions = {
      canInviteOthers: true,
      canModifySession: false,
      canRemoveParticipants: true,
    };
  }
  next();
});

export const ChatParticipant = mongoose.models.ChatParticipant || mongoose.model<IChatParticipant>('ChatParticipant', ChatParticipantSchema);