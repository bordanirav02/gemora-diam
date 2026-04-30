import { Router } from 'express';
import { validateCoupon, listCoupons, createCoupon, updateCoupon, deleteCoupon } from '../controllers/coupon.controller';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import { validate } from '../middleware/validate';
import { validateCouponSchema, createCouponSchema } from '../../../shared/validators/order.schema';

const router = Router();

router.post('/validate', authenticate, validate(validateCouponSchema), validateCoupon);

// Admin
router.get('/', authenticate, authorize('admin', 'superadmin'), listCoupons);
router.post('/', authenticate, authorize('admin', 'superadmin'), validate(createCouponSchema), createCoupon);
router.put('/:id', authenticate, authorize('admin', 'superadmin'), updateCoupon);
router.delete('/:id', authenticate, authorize('admin', 'superadmin'), deleteCoupon);

export default router;
