import { Request, Response, NextFunction } from 'express';
import { Product } from '../models/Product';
import { cloudinary } from '../config/cloudinary';
import { AppError } from '../middleware/errorHandler';
import { generateUniqueSlug } from '../utils/generateSlug';
import { ApiFeatures } from '../utils/apiFeatures';
import { IProduct } from '../models/Product';

export async function listProducts(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const baseQuery = Product.find({ isPublished: true });
    const features = new ApiFeatures<IProduct>(baseQuery, req.query as Record<string, unknown>)
      .filter()
      .sort()
      .paginate();

    // Full-text search
    let query = features.query;
    if (req.query.search) {
      query = Product.find({
        isPublished: true,
        $text: { $search: String(req.query.search) },
      }).sort({ score: { $meta: 'textScore' } });
    }

    const [products, total] = await Promise.all([
      query,
      Product.countDocuments({ isPublished: true }),
    ]);

    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 12;

    res.json({
      success: true,
      data: products,
      pagination: { total, page, limit, pages: Math.ceil(total / limit) },
    });
  } catch (err) { next(err); }
}

export async function getProductBySlug(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const product = await Product.findOneAndUpdate(
      { slug: req.params.slug, isPublished: true },
      { $inc: { views: 1 } },
      { new: true },
    );
    if (!product) return next(new AppError('Product not found', 404));
    res.json({ success: true, data: product });
  } catch (err) { next(err); }
}

export async function getProductBySku(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const product = await Product.findOne({ sku: String(req.params.sku).toUpperCase() }).select('+costPrice');
    if (!product) return next(new AppError('Product not found', 404));
    res.json({ success: true, data: product });
  } catch (err) { next(err); }
}

export async function createProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const slug = await generateUniqueSlug(req.body.name);
    const product = await Product.create({ ...req.body, slug });
    res.status(201).json({ success: true, data: product, message: 'Product created' });
  } catch (err) { next(err); }
}

export async function updateProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return next(new AppError('Product not found', 404));
    if (req.body.name && req.body.name !== product.name) {
      req.body.slug = await generateUniqueSlug(req.body.name, String(req.params.id));
    }
    const updated = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    res.json({ success: true, data: updated, message: 'Product updated' });
  } catch (err) { next(err); }
}

export async function deleteProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { isPublished: false },
      { new: true },
    );
    if (!product) return next(new AppError('Product not found', 404));
    res.json({ success: true, message: 'Product unpublished' });
  } catch (err) { next(err); }
}

export async function uploadProductImages(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return next(new AppError('Product not found', 404));
    if (!req.files || !Array.isArray(req.files)) return next(new AppError('No files uploaded', 400));
    if (product.images.length + req.files.length > 8) {
      return next(new AppError('Maximum 8 images per product', 400));
    }

    const uploads = await Promise.all(
      req.files.map((file) => {
        const dataUri = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
        return cloudinary.uploader.upload(dataUri, {
          folder: 'gemora/products',
          transformation: [{ width: 1200, height: 1200, crop: 'limit', quality: 'auto' }],
        });
      }),
    );

    const newImages = uploads.map((r, i) => ({
      url: r.secure_url,
      alt: `${product.name} ${product.images.length + i + 1}`,
      isPrimary: product.images.length === 0 && i === 0,
    }));

    product.images.push(...newImages);
    await product.save();
    res.json({ success: true, data: product.images, message: 'Images uploaded' });
  } catch (err) { next(err); }
}

export async function deleteProductImage(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return next(new AppError('Product not found', 404));
    const imgIndex = product.images.findIndex((img) => String(img._id) === req.params.imageId);
    if (imgIndex === -1) return next(new AppError('Image not found', 404));

    // Extract public_id and delete from Cloudinary
    const url = product.images[imgIndex].url;
    const publicId = url.split('/').slice(-2).join('/').split('.')[0];
    await cloudinary.uploader.destroy(publicId);

    product.images.splice(imgIndex, 1);
    // Ensure at least one primary image
    if (product.images.length > 0 && !product.images.some((i) => i.isPrimary)) {
      product.images[0].isPrimary = true;
    }
    await product.save();
    res.json({ success: true, message: 'Image deleted' });
  } catch (err) { next(err); }
}

export async function getRelatedProducts(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return next(new AppError('Product not found', 404));
    const related = await Product.find({
      _id: { $ne: product._id },
      category: product.category,
      isPublished: true,
    }).limit(8).select('name slug images price rating');
    res.json({ success: true, data: related });
  } catch (err) { next(err); }
}
