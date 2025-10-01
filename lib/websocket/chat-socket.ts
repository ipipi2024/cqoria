import { Server as NetServer } from 'http';
import { NextApiRequest } from 'next';
import { Server as SocketIOServer } from 'socket.io';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth';
import { getSessionPermissions } from '@/lib/auth/session-permissions';
import dbConnect from '@/lib/db/mongoose';

export type NextApiResponseServerIO = NextApiRequest & {
  socket: {
    server: NetServer & {
      io: SocketIOServer;
    };
  };
};

export interface TypingData {
  sessionId: string;
  userId: string;
  userName: string;
  isTyping: boolean;
}

export interface NewMessageData {
  sessionId: string;
  message: {
    _id: string;
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
    saved: boolean;
    user?: {
      id: string;
      name?: string;
      email: string;
      image?: string;
    };
  };
}

export interface StreamingUpdateData {
  sessionId: string;
  messageId: string;
  content: string;
  isComplete: boolean;
}

export interface BranchCreatedData {
  sessionId: string;
  branch: {
    _id: string;
    title: string;
    prompt: string;
    createdBy: {
      id: string;
      name?: string;
      email: string;
    };
    isShared: boolean;
    createdAt: Date;
  };
}

export interface BranchMessageData {
  branchId: string;
  message: {
    _id: string;
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
    user?: {
      id: string;
      name?: string;
      email: string;
      image?: string;
    };
  };
}

export class ChatSocketManager {
  private io: SocketIOServer;

  constructor(io: SocketIOServer) {
    this.io = io;
    this.setupEventHandlers();
  }

  private setupEventHandlers() {
    this.io.on('connection', (socket) => {
      console.log('Client connected:', socket.id);

      // Join session room
      socket.on('join-session', async (data: { sessionId: string; userEmail: string }) => {
        try {
          await dbConnect();

          const permissions = await getSessionPermissions(data.sessionId, data.userEmail);
          if (!permissions.canRead) {
            socket.emit('error', { message: 'Permission denied' });
            return;
          }

          await socket.join(`session-${data.sessionId}`);
          socket.data.sessionId = data.sessionId;
          socket.data.userEmail = data.userEmail;

          // Notify others of participant join
          socket.to(`session-${data.sessionId}`).emit('participant-joined', {
            sessionId: data.sessionId,
            userEmail: data.userEmail
          });

          console.log(`User ${data.userEmail} joined session ${data.sessionId}`);
        } catch (error) {
          console.error('Error joining session:', error);
          socket.emit('error', { message: 'Failed to join session' });
        }
      });

      // Handle typing indicators
      socket.on('typing', async (data: Omit<TypingData, 'userId'>) => {
        try {
          if (!socket.data.sessionId || !socket.data.userEmail) {
            return;
          }

          const permissions = await getSessionPermissions(data.sessionId, socket.data.userEmail);
          if (!permissions.canWrite) {
            return;
          }

          const typingData: TypingData = {
            ...data,
            userId: socket.data.userEmail,
            userName: socket.data.userName || socket.data.userEmail.split('@')[0]
          };

          // Broadcast to others in the same session
          socket.to(`session-${data.sessionId}`).emit('user-typing', typingData);
        } catch (error) {
          console.error('Error handling typing:', error);
        }
      });

      // Handle disconnect
      socket.on('disconnect', () => {
        if (socket.data.sessionId && socket.data.userEmail) {
          // Notify others of participant leave
          socket.to(`session-${socket.data.sessionId}`).emit('participant-left', {
            sessionId: socket.data.sessionId,
            userEmail: socket.data.userEmail
          });

          // Stop typing indicator
          socket.to(`session-${socket.data.sessionId}`).emit('user-typing', {
            sessionId: socket.data.sessionId,
            userId: socket.data.userEmail,
            userName: socket.data.userName || socket.data.userEmail.split('@')[0],
            isTyping: false
          });
        }
        console.log('Client disconnected:', socket.id);
      });
    });
  }

  // Broadcast new message to session participants
  public broadcastNewMessage(data: NewMessageData) {
    this.io.to(`session-${data.sessionId}`).emit('new-message', data);
  }

  // Broadcast streaming update to session participants
  public broadcastStreamingUpdate(data: StreamingUpdateData) {
    this.io.to(`session-${data.sessionId}`).emit('streaming-update', data);
  }

  // Broadcast that a message was saved
  public broadcastMessageSaved(sessionId: string, messageId: string) {
    this.io.to(`session-${sessionId}`).emit('message-saved', { sessionId, messageId });
  }

  // Broadcast new branch creation
  public broadcastBranchCreated(data: BranchCreatedData) {
    this.io.to(`session-${data.sessionId}`).emit('branch-created', data);
  }

  // Broadcast new message in a branch
  public broadcastBranchMessage(sessionId: string, data: BranchMessageData) {
    this.io.to(`session-${sessionId}`).emit('branch-message', data);
  }
}

let chatSocketManager: ChatSocketManager | null = null;

export function getChatSocketManager(io: SocketIOServer): ChatSocketManager {
  if (!chatSocketManager) {
    chatSocketManager = new ChatSocketManager(io);
  }
  return chatSocketManager;
}