import { Router } from 'express';
import {
  createOrder, getMyOrders, getMyOrderById, listAllOrders,
  getOrderById, updateOrderStatus, addTracking, cancelOrder, processRefund,
} from '../controllers/order.controller';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import { validate } from '../middleware/validate';
import { createOrderSchema, updateOrderStatusSchema, addTrackingSchema } from '../../../shared/validators/order.schema';

const router = Router();

router.get('/my', authenticate, getMyOrders);
router.get('/my/:id', authenticate, getMyOrderById);
router.post('/', validate(createOrderSchema), createOrder); // auth optional (guest checkout)
router.post('/:id/cancel', authenticate, cancelOrder);

// Admin
router.get('/', authenticate, authorize('admin', 'superadmin'), listAllOrders);
router.get('/:id', authenticate, authorize('admin', 'superadmin'), getOrderById);
router.put('/:id/status', authenticate, authorize('admin', 'superadmin'), validate(updateOrderStatusSchema), updateOrderStatus);
router.put('/:id/tracking', authenticate, authorize('admin', 'superadmin'), validate(addTrackingSchema), addTracking);
router.post('/:id/refund', authenticate, authorize('admin', 'superadmin'), processRefund);

export default router;
