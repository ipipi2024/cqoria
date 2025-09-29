import { NextApiRequest } from 'next';
import { Server as NetServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { NextApiResponseServerIO, getChatSocketManager } from '@/lib/websocket/chat-socket';

export default function ioHandler(req: NextApiRequest, res: NextApiResponseServerIO) {
  if (!res.socket.server.io) {
    console.log('Setting up Socket.IO server...');

    const httpServer: NetServer = res.socket.server as NetServer;
    const io = new SocketIOServer(httpServer, {
      path: '/api/socket/io',
      addTrailingSlash: false,
      cors: {
        origin: process.env.NEXTAUTH_URL || 'http://localhost:3000',
        methods: ['GET', 'POST'],
        credentials: true,
      },
    });

    // Initialize chat socket manager
    getChatSocketManager(io);

    res.socket.server.io = io;
    console.log('Socket.IO server initialized');
  } else {
    console.log('Socket.IO server already running');
  }

  (res as any).end();
}