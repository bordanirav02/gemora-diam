import { Request, Response, NextFunction } from 'express';
import { cloudinary } from '../config/cloudinary';
import { AppError } from '../middleware/errorHandler';

export async function uploadImage(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.file) return next(new AppError('No file uploaded', 400));
    const dataUri = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
    const result = await cloudinary.uploader.upload(dataUri, {
      folder: req.query.folder ? String(req.query.folder) : 'gemora/misc',
      transformation: [{ quality: 'auto', fetch_format: 'auto' }],
    });
    res.json({
      success: true,
      data: { url: result.secure_url, publicId: result.public_id, width: result.width, height: result.height },
    });
  } catch (err) { next(err); }
}

export async function deleteImage(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { publicId } = req.body;
    if (!publicId) return next(new AppError('publicId is required', 400));
    await cloudinary.uploader.destroy(publicId);
    res.json({ success: true, message: 'Image deleted' });
  } catch (err) { next(err); }
}
