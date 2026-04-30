import { Request, Response, NextFunction } from 'express';
import { Coupon } from '../models/Coupon';
import { AppError } from '../middleware/errorHandler';

export async function validateCoupon(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { code, orderAmount } = req.body;
    const coupon = await Coupon.findOne({ code: code.toUpperCase(), isActive: true });

    if (!coupon) {
      res.json({ success: true, data: { valid: false, discount: 0, message: 'Invalid coupon code' } });
      return;
    }
    if (new Date() < coupon.validFrom || new Date() > coupon.validUntil) {
      res.json({ success: true, data: { valid: false, discount: 0, message: 'Coupon has expired' } });
      return;
    }
    if (coupon.usageLimit && coupon.usageCount >= coupon.usageLimit) {
      res.json({ success: true, data: { valid: false, discount: 0, message: 'Coupon usage limit reached' } });
      return;
    }
    if (coupon.minOrderAmount && orderAmount < coupon.minOrderAmount) {
      res.json({
        success: true,
        data: { valid: false, discount: 0, message: `Minimum order of $${coupon.minOrderAmount} required` },
      });
      return;
    }

    let discount = 0;
    if (coupon.type === 'percent') discount = (orderAmount * coupon.value) / 100;
    else if (coupon.type === 'fixed') discount = coupon.value;
    else if (coupon.type === 'free_shipping') discount = 15; // matches SHIPPING_COST

    if (coupon.maxDiscountAmount) discount = Math.min(discount, coupon.maxDiscountAmount);

    res.json({
      success: true,
      data: {
        valid: true,
        discount,
        message: `Coupon applied — $${discount.toFixed(2)} off`,
        coupon: { _id: coupon._id, code: coupon.code, type: coupon.type, value: coupon.value },
      },
    });
  } catch (err) { next(err); }
}

export async function listCoupons(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const coupons = await Coupon.find().sort('-createdAt');
    res.json({ success: true, data: coupons });
  } catch (err) { next(err); }
}

export async function createCoupon(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const coupon = await Coupon.create({ ...req.body, code: req.body.code.toUpperCase() });
    res.status(201).json({ success: true, data: coupon, message: 'Coupon created' });
  } catch (err) { next(err); }
}

export async function updateCoupon(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const coupon = await Coupon.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!coupon) return next(new AppError('Coupon not found', 404));
    res.json({ success: true, data: coupon, message: 'Coupon updated' });
  } catch (err) { next(err); }
}

export async function deleteCoupon(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const coupon = await Coupon.findByIdAndDelete(req.params.id);
    if (!coupon) return next(new AppError('Coupon not found', 404));
    res.json({ success: true, message: 'Coupon deleted' });
  } catch (err) { next(err); }
}
