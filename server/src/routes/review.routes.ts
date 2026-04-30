import { Router } from 'express';
import {
  getProductReviews, submitReview, voteHelpful,
  listAllReviews, approveReview, deleteReview,
} from '../controllers/review.controller';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';

const router = Router();

router.get('/product/:productId', getProductReviews);
router.post('/', authenticate, submitReview);
router.put('/:id/helpful', authenticate, voteHelpful);

// Admin
router.get('/', authenticate, authorize('admin', 'superadmin'), listAllReviews);
router.put('/:id/approve', authenticate, authorize('admin', 'superadmin'), approveReview);
router.delete('/:id', authenticate, authorize('admin', 'superadmin'), deleteReview);

export default router;
