import { Request, Response, NextFunction } from 'express';
import { Review } from '../models/Review';
import { Product } from '../models/Product';
import { AppError } from '../middleware/errorHandler';
import { createAdminNotification } from '../utils/createNotification';

async function recomputeProductRating(productId: string): Promise<void> {
  const stats = await Review.aggregate([
    { $match: { product: productId as unknown as import('mongoose').Types.ObjectId, isApproved: true } },
    { $group: { _id: '$product', avgRating: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  if (stats.length > 0) {
    await Product.findByIdAndUpdate(productId, {
      rating: Math.round(stats[0].avgRating * 10) / 10,
      reviewCount: stats[0].count,
    });
  } else {
    await Product.findByIdAndUpdate(productId, { rating: 0, reviewCount: 0 });
  }
}

export async function getProductReviews(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Number(req.query.limit) || 10);
    const [reviews, total] = await Promise.all([
      Review.find({ product: req.params.productId, isApproved: true })
        .populate('customer', 'firstName lastName avatar')
        .sort('-createdAt')
        .skip((page - 1) * limit)
        .limit(limit),
      Review.countDocuments({ product: req.params.productId, isApproved: true }),
    ]);

    const aggregate = await Review.aggregate([
      { $match: { product: req.params.productId as unknown as import('mongoose').Types.ObjectId, isApproved: true } },
      {
        $group: {
          _id: null,
          avgRating: { $avg: '$rating' },
          count: { $sum: 1 },
          dist1: { $sum: { $cond: [{ $eq: ['$rating', 1] }, 1, 0] } },
          dist2: { $sum: { $cond: [{ $eq: ['$rating', 2] }, 1, 0] } },
          dist3: { $sum: { $cond: [{ $eq: ['$rating', 3] }, 1, 0] } },
          dist4: { $sum: { $cond: [{ $eq: ['$rating', 4] }, 1, 0] } },
          dist5: { $sum: { $cond: [{ $eq: ['$rating', 5] }, 1, 0] } },
        },
      },
    ]);

    res.json({
      success: true,
      data: reviews,
      aggregate: aggregate[0] || { avgRating: 0, count: 0 },
      pagination: { total, page, limit, pages: Math.ceil(total / limit) },
    });
  } catch (err) { next(err); }
}

export async function submitReview(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const exists = await Review.findOne({ product: req.body.productId, customer: req.user!.id });
    if (exists) return next(new AppError('You have already reviewed this product', 409));

    const review = await Review.create({
      product: req.body.productId,
      customer: req.user!.id,
      rating: req.body.rating,
      title: req.body.title,
      body: req.body.body,
      images: req.body.images,
    });

    await createAdminNotification({
      type: 'new_review',
      title: 'New Review Pending',
      message: `A new ${req.body.rating}-star review needs moderation`,
      link: `/reviews`,
    });

    res.status(201).json({ success: true, data: review, message: 'Review submitted and pending approval' });
  } catch (err) { next(err); }
}

export async function voteHelpful(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const review = await Review.findByIdAndUpdate(
      req.params.id,
      { $inc: { helpfulVotes: 1 } },
      { new: true },
    );
    if (!review) return next(new AppError('Review not found', 404));
    res.json({ success: true, data: { helpfulVotes: review.helpfulVotes } });
  } catch (err) { next(err); }
}

export async function listAllReviews(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Number(req.query.limit) || 20);
    const filter: Record<string, unknown> = {};
    if (req.query.isApproved !== undefined) filter.isApproved = req.query.isApproved === 'true';
    const [reviews, total] = await Promise.all([
      Review.find(filter)
        .populate('product', 'name slug')
        .populate('customer', 'firstName lastName email')
        .sort('-createdAt')
        .skip((page - 1) * limit)
        .limit(limit),
      Review.countDocuments(filter),
    ]);
    res.json({ success: true, data: reviews, pagination: { total, page, limit, pages: Math.ceil(total / limit) } });
  } catch (err) { next(err); }
}

export async function approveReview(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const review = await Review.findByIdAndUpdate(req.params.id, { isApproved: true }, { new: true });
    if (!review) return next(new AppError('Review not found', 404));
    await recomputeProductRating(String(review.product));
    res.json({ success: true, message: 'Review approved' });
  } catch (err) { next(err); }
}

export async function deleteReview(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const review = await Review.findByIdAndDelete(req.params.id);
    if (!review) return next(new AppError('Review not found', 404));
    await recomputeProductRating(String(review.product));
    res.json({ success: true, message: 'Review deleted' });
  } catch (err) { next(err); }
}
