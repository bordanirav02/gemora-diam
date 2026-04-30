import { Router } from 'express';
import { listNotifications, markAllRead, markOneRead, deleteNotification } from '../controllers/notification.controller';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';

const router = Router();

router.use(authenticate, authorize('admin', 'superadmin'));

router.get('/', listNotifications);
router.put('/read-all', markAllRead);
router.put('/:id/read', markOneRead);
router.delete('/:id', deleteNotification);

export default router;
