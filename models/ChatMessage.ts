import mongoose from 'mongoose';

export interface IChatMessage extends mongoose.Document {
  parentId: mongoose.Types.ObjectId;
  parentType: 'session' | 'chatBranch' | 'queryBranch';
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  saved: boolean;
  order: number;
  userId: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const ChatMessageSchema = new mongoose.Schema(
  {
    parentId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    parentType: {
      type: String,
      enum: ['session', 'chatBranch', 'queryBranch'],
      required: true,
      index: true,
    },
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
      index: true,
    },
    saved: {
      type: Boolean,
      default: false,
      index: true,
    },
    order: {
      type: Number,
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for efficient queries
ChatMessageSchema.index({ parentId: 1, parentType: 1, timestamp: 1 });
ChatMessageSchema.index({ userId: 1, timestamp: -1 });
ChatMessageSchema.index({ parentId: 1, saved: 1 });

// Ensure order uniqueness within a parent (also serves as the main compound index)
ChatMessageSchema.index({ parentId: 1, parentType: 1, order: 1 }, { unique: true });

export default mongoose.models.ChatMessage || mongoose.model<IChatMessage>('ChatMessage', ChatMessageSchema);