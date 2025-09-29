import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { useSession } from 'next-auth/react';
import { ChatMessage } from '@/types/branch';
import { TypingData, NewMessageData, StreamingUpdateData } from '@/lib/websocket/chat-socket';

interface UseSocketOptions {
  sessionId: string;
  onNewMessage?: (message: ChatMessage) => void;
  onStreamingUpdate?: (data: StreamingUpdateData) => void;
  onMessageSaved?: (messageId: string) => void;
  onTypingUpdate?: (data: TypingData) => void;
  onParticipantJoined?: (userEmail: string) => void;
  onParticipantLeft?: (userEmail: string) => void;
}

export function useSocket({
  sessionId,
  onNewMessage,
  onStreamingUpdate,
  onMessageSaved,
  onTypingUpdate,
  onParticipantJoined,
  onParticipantLeft,
}: UseSocketOptions) {
  const { data: session } = useSession();
  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [typingUsers, setTypingUsers] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!session?.user?.email || !sessionId) return;

    // Initialize socket connection
    const socketInitializer = async () => {
      await fetch('/api/socket/io');

      const socket = io({
        path: '/api/socket/io',
        addTrailingSlash: false,
      });

      socketRef.current = socket;

      socket.on('connect', () => {
        console.log('Connected to socket server');
        setIsConnected(true);

        // Join the session room
        socket.emit('join-session', {
          sessionId,
          userEmail: session.user.email,
        });
      });

      socket.on('disconnect', () => {
        console.log('Disconnected from socket server');
        setIsConnected(false);
      });

      socket.on('error', (error) => {
        console.error('Socket error:', error);
      });

      // Handle new messages
      socket.on('new-message', (data: NewMessageData) => {
        if (data.sessionId === sessionId && onNewMessage) {
          onNewMessage(data.message);
        }
      });

      // Handle streaming updates
      socket.on('streaming-update', (data: StreamingUpdateData) => {
        if (data.sessionId === sessionId && onStreamingUpdate) {
          onStreamingUpdate(data);
        }
      });

      // Handle message saved
      socket.on('message-saved', (data: { sessionId: string; messageId: string }) => {
        if (data.sessionId === sessionId && onMessageSaved) {
          onMessageSaved(data.messageId);
        }
      });

      // Handle typing indicators
      socket.on('user-typing', (data: TypingData) => {
        if (data.sessionId === sessionId && onTypingUpdate) {
          onTypingUpdate(data);

          setTypingUsers(prev => {
            const newSet = new Set(prev);
            if (data.isTyping) {
              newSet.add(data.userId);
            } else {
              newSet.delete(data.userId);
            }
            return newSet;
          });
        }
      });

      // Handle participant events
      socket.on('participant-joined', (data: { sessionId: string; userEmail: string }) => {
        if (data.sessionId === sessionId && onParticipantJoined) {
          onParticipantJoined(data.userEmail);
        }
      });

      socket.on('participant-left', (data: { sessionId: string; userEmail: string }) => {
        if (data.sessionId === sessionId && onParticipantLeft) {
          onParticipantLeft(data.userEmail);
        }
      });
    };

    socketInitializer();

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setIsConnected(false);
      setTypingUsers(new Set());
    };
  }, [session, sessionId]);

  // Function to emit typing status
  const emitTyping = (isTyping: boolean) => {
    if (socketRef.current && session?.user?.email) {
      socketRef.current.emit('typing', {
        sessionId,
        isTyping,
        userName: session.user.name || session.user.email.split('@')[0],
      });
    }
  };

  return {
    socket: socketRef.current,
    isConnected,
    typingUsers: Array.from(typingUsers),
    emitTyping,
  };
}