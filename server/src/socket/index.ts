import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { logger } from '../utils/logger';

let io: Server;

export function initSocket(server: HttpServer): Server {
  io = new Server(server, {
    cors: {
      origin: [process.env.CLIENT_URL || 'http://localhost:5173', process.env.ADMIN_URL || 'http://localhost:5174'],
      credentials: true,
    },
  });

  io.on('connection', (socket: Socket) => {
    logger.info(`Socket connected: ${socket.id}`);

    // Authenticate socket and join user room
    const token = socket.handshake.auth.token as string | undefined;
    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as { id: string; role: string };
        socket.join(`user:${decoded.id}`);
        if (decoded.role === 'admin' || decoded.role === 'superadmin') {
          socket.join('admin');
          logger.info(`Admin ${decoded.id} joined admin room`);
        }
      } catch {
        // Invalid token — socket still connects but joins no rooms
      }
    }

    socket.on('admin:join', () => {
      // Re-emit analytics every 30 seconds to admin room
      socket.join('admin');
    });

    socket.on('disconnect', () => {
      logger.info(`Socket disconnected: ${socket.id}`);
    });
  });

  // Emit real-time analytics to admin room every 30 seconds
  setInterval(async () => {
    try {
      const { Order } = await import('../models/Order');
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const todayOrders = await Order.find({ createdAt: { $gte: today }, status: { $ne: 'cancelled' } }).select('total');
      const todayRevenue = todayOrders.reduce((s, o) => s + o.total, 0);
      io.to('admin').emit('analytics:realtime', {
        todayRevenue,
        todayOrders: todayOrders.length,
        updatedAt: new Date(),
      });
    } catch { /* non-fatal */ }
  }, 30000);

  return io;
}

export function getIO(): Server {
  if (!io) throw new Error('Socket.io not initialized');
  return io;
}
