import { Router } from 'express';
import {
  getDashboardKPIs, getRevenueSeries, getTopProducts,
  getCategoryBreakdown, getOrdersByStatus, getNewUsers, getLowStock,
} from '../controllers/analytics.controller';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';

const router = Router();

router.use(authenticate, authorize('admin', 'superadmin'));

router.get('/dashboard', getDashboardKPIs);
router.get('/revenue', getRevenueSeries);
router.get('/top-products', getTopProducts);
router.get('/category-breakdown', getCategoryBreakdown);
router.get('/orders-by-status', getOrdersByStatus);
router.get('/new-users', getNewUsers);
router.get('/low-stock', getLowStock);

export default router;
