import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models/User';
import { cloudinary } from '../config/cloudinary';
import { AppError } from '../middleware/errorHandler';

export async function getProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await User.findById(req.user!.id);
    if (!user) return next(new AppError('User not found', 404));
    res.json({ success: true, data: user });
  } catch (err) { next(err); }
}

export async function updateProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { firstName, lastName, phone } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user!.id,
      { firstName, lastName, phone },
      { new: true, runValidators: true },
    );
    res.json({ success: true, data: user, message: 'Profile updated' });
  } catch (err) { next(err); }
}

export async function uploadAvatar(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.file) return next(new AppError('No file uploaded', 400));
    const dataUri = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
    const result = await cloudinary.uploader.upload(dataUri, {
      folder: 'gemora/avatars',
      transformation: [{ width: 400, height: 400, crop: 'fill', gravity: 'face' }],
    });
    const user = await User.findByIdAndUpdate(
      req.user!.id,
      { avatar: result.secure_url },
      { new: true },
    );
    res.json({ success: true, data: { avatar: user?.avatar }, message: 'Avatar updated' });
  } catch (err) { next(err); }
}

export async function changePassword(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user!.id).select('+passwordHash');
    if (!user) return next(new AppError('User not found', 404));
    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) return next(new AppError('Current password is incorrect', 400));
    user.passwordHash = await bcrypt.hash(newPassword, 12);
    await user.save();
    res.json({ success: true, message: 'Password changed successfully' });
  } catch (err) { next(err); }
}

export async function getAddresses(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await User.findById(req.user!.id).select('addresses');
    res.json({ success: true, data: user?.addresses || [] });
  } catch (err) { next(err); }
}

export async function addAddress(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await User.findById(req.user!.id);
    if (!user) return next(new AppError('User not found', 404));
    if (req.body.isDefault) {
      user.addresses.forEach((a) => { a.isDefault = false; });
    }
    user.addresses.push(req.body);
    await user.save();
    res.status(201).json({ success: true, data: user.addresses, message: 'Address added' });
  } catch (err) { next(err); }
}

export async function updateAddress(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await User.findById(req.user!.id);
    if (!user) return next(new AppError('User not found', 404));
    const addr = user.addresses.id(String(req.params.id));
    if (!addr) return next(new AppError('Address not found', 404));
    if (req.body.isDefault) {
      user.addresses.forEach((a) => { a.isDefault = false; });
    }
    Object.assign(addr, req.body);
    await user.save();
    res.json({ success: true, data: user.addresses, message: 'Address updated' });
  } catch (err) { next(err); }
}

export async function deleteAddress(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await User.findById(req.user!.id);
    if (!user) return next(new AppError('User not found', 404));
    const addr = user.addresses.id(String(req.params.id));
    if (!addr) return next(new AppError('Address not found', 404));
    addr.deleteOne();
    await user.save();
    res.json({ success: true, message: 'Address removed' });
  } catch (err) { next(err); }
}

export async function getWishlist(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await User.findById(req.user!.id).populate('wishlist', 'name slug images price rating');
    res.json({ success: true, data: user?.wishlist || [] });
  } catch (err) { next(err); }
}

export async function addToWishlist(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await User.findByIdAndUpdate(req.user!.id, {
      $addToSet: { wishlist: req.params.productId },
    });
    res.json({ success: true, message: 'Added to wishlist' });
  } catch (err) { next(err); }
}

export async function removeFromWishlist(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await User.findByIdAndUpdate(req.user!.id, {
      $pull: { wishlist: req.params.productId },
    });
    res.json({ success: true, message: 'Removed from wishlist' });
  } catch (err) { next(err); }
}

// Admin endpoints
export async function listUsers(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Number(req.query.limit) || 20);
    const search = req.query.search as string;
    const query = search
      ? { $or: [{ firstName: new RegExp(search, 'i') }, { email: new RegExp(search, 'i') }] }
      : {};
    const [users, total] = await Promise.all([
      User.find(query).select('-passwordHash -refreshToken -resetPasswordToken').skip((page - 1) * limit).limit(limit).sort('-createdAt'),
      User.countDocuments(query),
    ]);
    res.json({ success: true, data: users, pagination: { total, page, limit, pages: Math.ceil(total / limit) } });
  } catch (err) { next(err); }
}

export async function getUserById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await User.findById(req.params.id).select('-passwordHash -refreshToken -resetPasswordToken');
    if (!user) return next(new AppError('User not found', 404));
    res.json({ success: true, data: user });
  } catch (err) { next(err); }
}

export async function changeUserRole(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { role } = req.body;
    if (!['customer', 'admin'].includes(role)) return next(new AppError('Invalid role', 400));
    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true });
    if (!user) return next(new AppError('User not found', 404));
    res.json({ success: true, data: user, message: 'Role updated' });
  } catch (err) { next(err); }
}

export async function deleteUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return next(new AppError('User not found', 404));
    res.json({ success: true, message: 'User deleted' });
  } catch (err) { next(err); }
}
