import { Router } from 'express';
import {
  getProfile, updateProfile, uploadAvatar, changePassword,
  getAddresses, addAddress, updateAddress, deleteAddress,
  getWishlist, addToWishlist, removeFromWishlist,
  listUsers, getUserById, changeUserRole, deleteUser,
} from '../controllers/user.controller';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import { upload } from '../middleware/upload';

const router = Router();

router.use(authenticate);

router.get('/me', getProfile);
router.put('/me', updateProfile);
router.put('/me/avatar', upload.single('avatar'), uploadAvatar);
router.put('/me/password', changePassword);
router.get('/me/addresses', getAddresses);
router.post('/me/addresses', addAddress);
router.put('/me/addresses/:id', updateAddress);
router.delete('/me/addresses/:id', deleteAddress);
router.get('/me/wishlist', getWishlist);
router.post('/me/wishlist/:productId', addToWishlist);
router.delete('/me/wishlist/:productId', removeFromWishlist);

// Admin
router.get('/', authorize('admin', 'superadmin'), listUsers);
router.get('/:id', authorize('admin', 'superadmin'), getUserById);
router.put('/:id/role', authorize('superadmin'), changeUserRole);
router.delete('/:id', authorize('admin', 'superadmin'), deleteUser);

export default router;
