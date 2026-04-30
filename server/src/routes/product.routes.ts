import { Router } from 'express';
import {
  listProducts, getProductBySlug, getProductBySku, createProduct,
  updateProduct, deleteProduct, uploadProductImages, deleteProductImage, getRelatedProducts,
} from '../controllers/product.controller';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import { upload } from '../middleware/upload';
import { validate } from '../middleware/validate';
import { createProductSchema, updateProductSchema, productQuerySchema } from '../../../shared/validators/product.schema';

const router = Router();

router.get('/', validate(productQuerySchema, 'query'), listProducts);
router.get('/related/:id', getRelatedProducts);
router.get('/sku/:sku', authenticate, authorize('admin', 'superadmin'), getProductBySku);
router.get('/:slug', getProductBySlug);

router.post('/', authenticate, authorize('admin', 'superadmin'), validate(createProductSchema), createProduct);
router.put('/:id', authenticate, authorize('admin', 'superadmin'), validate(updateProductSchema), updateProduct);
router.delete('/:id', authenticate, authorize('admin', 'superadmin'), deleteProduct);
router.post('/:id/images', authenticate, authorize('admin', 'superadmin'), upload.array('images', 8), uploadProductImages);
router.delete('/:id/images/:imageId', authenticate, authorize('admin', 'superadmin'), deleteProductImage);

export default router;
