import mongoose from 'mongoose';

export interface IChatInvite extends mongoose.Document {
  sessionId: mongoose.Types.ObjectId;
  inviterId: mongoose.Types.ObjectId;
  inviteeEmail: string;
  inviteeId?: mongoose.Types.ObjectId;
  inviteToken: string;
  status: 'pending' | 'accepted' | 'declined' | 'expired' | 'cancelled';
  message?: string;
  expiresAt: Date;
  acceptedAt?: Date;
  declinedAt?: Date;
  cancelledAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ChatInviteSchema = new mongoose.Schema({
  sessionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ChatSession',
    required: true,
    index: true,
  },
  inviterId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  inviteeEmail: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
    index: true,
  },
  inviteeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
    index: true,
  },
  inviteToken: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'declined', 'expired', 'cancelled'],
    default: 'pending',
    index: true,
  },
  message: {
    type: String,
    trim: true,
    maxLength: 500,
  },
  expiresAt: {
    type: Date,
    required: true,
    index: true,
    default: function() {
      return new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days from now
    },
  },
  acceptedAt: {
    type: Date,
    default: null,
  },
  declinedAt: {
    type: Date,
    default: null,
  },
  cancelledAt: {
    type: Date,
    default: null,
  },
}, {
  timestamps: true,
});

// Compound indexes for efficient queries
ChatInviteSchema.index({ sessionId: 1, inviteeEmail: 1 }, { unique: true });
ChatInviteSchema.index({ sessionId: 1, status: 1 });
ChatInviteSchema.index({ inviterId: 1, status: 1 });
ChatInviteSchema.index({ inviteeId: 1, status: 1 });
ChatInviteSchema.index({ inviteeEmail: 1, status: 1 });
ChatInviteSchema.index({ status: 1, expiresAt: 1 });
ChatInviteSchema.index({ inviteToken: 1 }, { unique: true });

// TTL index to automatically delete expired invites after 30 days
ChatInviteSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });

// Virtual to check if invite is expired
ChatInviteSchema.virtual('isExpired').get(function() {
  return this.status === 'pending' && new Date() > this.expiresAt;
});

// Pre-save middleware to auto-expire invites
ChatInviteSchema.pre('save', function(next) {
  if (this.status === 'pending' && new Date() > this.expiresAt) {
    this.status = 'expired';
  }
  next();
});

// Static method to find valid invite by token
ChatInviteSchema.statics.findValidInvite = function(token: string) {
  return this.findOne({
    inviteToken: token,
    status: 'pending',
    expiresAt: { $gt: new Date() },
  });
};

// Static method to cleanup expired invites
ChatInviteSchema.statics.cleanupExpired = function() {
  return this.updateMany(
    { status: 'pending', expiresAt: { $lt: new Date() } },
    { status: 'expired' }
  );
};

export const ChatInvite = mongoose.models.ChatInvite || mongoose.model<IChatInvite>('ChatInvite', ChatInviteSchema);