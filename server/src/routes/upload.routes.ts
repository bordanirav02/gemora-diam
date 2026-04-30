import { Router } from 'express';
import { uploadImage, deleteImage } from '../controllers/upload.controller';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import { upload } from '../middleware/upload';

const router = Router();

router.use(authenticate, authorize('admin', 'superadmin'));
router.post('/image', upload.single('image'), uploadImage);
router.delete('/image', deleteImage);

export default router;
