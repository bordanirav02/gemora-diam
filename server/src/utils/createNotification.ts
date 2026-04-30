import { Notification, NotificationType } from '../models/Notification';
import { User } from '../models/User';
import { getIO } from '../socket';
import { logger } from './logger';

interface NotificationPayload {
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
  metadata?: Record<string, unknown>;
}

export async function createAdminNotification(payload: NotificationPayload): Promise<void> {
  try {
    const admins = await User.find({ role: { $in: ['admin', 'superadmin'] } }).select('_id');

    const notifications = await Notification.insertMany(
      admins.map((admin) => ({
        ...payload,
        recipient: admin._id,
        isRead: false,
      })),
    );

    const io = getIO();
    notifications.forEach((notif) => {
      io.to('admin').emit('notification:new', {
        _id: notif._id,
        type: notif.type,
        title: notif.title,
        message: notif.message,
        link: notif.link,
        createdAt: notif.createdAt,
      });
    });
  } catch (error) {
    logger.error('Failed to create admin notification:', error);
  }
}
