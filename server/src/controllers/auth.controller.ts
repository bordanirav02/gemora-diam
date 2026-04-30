import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { User } from '../models/User';
import { AppError } from '../middleware/errorHandler';
import { sendEmail, welcomeEmailHtml } from '../utils/sendEmail';
import { createAdminNotification } from '../utils/createNotification';

function signAccessToken(id: string, role: string): string {
  return jwt.sign({ id, role }, process.env.JWT_SECRET as string, {
    expiresIn: process.env.JWT_EXPIRY || '15m',
  } as jwt.SignOptions);
}

function signRefreshToken(id: string): string {
  return jwt.sign({ id }, process.env.JWT_REFRESH_SECRET as string, {
    expiresIn: process.env.JWT_REFRESH_EXPIRY || '7d',
  } as jwt.SignOptions);
}

export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { firstName, lastName, email, password } = req.body;

    const exists = await User.findOne({ email });
    if (exists) return next(new AppError('Email already registered', 409));

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ firstName, lastName, email, passwordHash });

    const accessToken = signAccessToken(String(user._id), user.role);
    const refreshToken = signRefreshToken(String(user._id));
    await User.findByIdAndUpdate(user._id, { refreshToken });

    await sendEmail({ to: email, subject: 'Welcome to Gemora Diam', html: welcomeEmailHtml(firstName) });
    await createAdminNotification({
      type: 'new_user',
      title: 'New Customer',
      message: `${firstName} ${lastName} just registered`,
      link: `/customers/${user._id}`,
    });

    res.status(201).json({
      success: true,
      data: {
        user: { _id: user._id, firstName, lastName, email, role: user.role },
        tokens: { accessToken, refreshToken },
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+passwordHash +refreshToken');
    if (!user) return next(new AppError('Invalid email or password', 401));

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) return next(new AppError('Invalid email or password', 401));

    const accessToken = signAccessToken(String(user._id), user.role);
    const refreshToken = signRefreshToken(String(user._id));
    await User.findByIdAndUpdate(user._id, { refreshToken, lastLoginAt: new Date() });

    res.json({
      success: true,
      data: {
        user: {
          _id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          role: user.role,
          avatar: user.avatar,
        },
        tokens: { accessToken, refreshToken },
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function refreshToken(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { refreshToken: token } = req.body;
    if (!token) return next(new AppError('Refresh token required', 400));

    const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET as string) as { id: string };
    const user = await User.findById(decoded.id).select('+refreshToken');
    if (!user || user.refreshToken !== token) {
      return next(new AppError('Invalid refresh token', 401));
    }

    const accessToken = signAccessToken(String(user._id), user.role);
    res.json({ success: true, data: { accessToken } });
  } catch {
    next(new AppError('Invalid or expired refresh token', 401));
  }
}

export async function logout(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await User.findByIdAndUpdate(req.user!.id, { refreshToken: undefined });
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
}

export async function forgotPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });

    // Always return success to prevent email enumeration
    if (!user) {
      res.json({ success: true, message: 'If that email exists, a reset link has been sent' });
      return;
    }

    const token = crypto.randomBytes(32).toString('hex');
    const expiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    await User.findByIdAndUpdate(user._id, { resetPasswordToken: token, resetPasswordExpiry: expiry });

    const resetUrl = `${process.env.CLIENT_URL}/reset-password/${token}`;
    await sendEmail({
      to: email,
      subject: 'Reset your Gemora Diam password',
      html: `<p>Click <a href="${resetUrl}">here</a> to reset your password. Link expires in 1 hour.</p>`,
    });

    res.json({ success: true, message: 'If that email exists, a reset link has been sent' });
  } catch (err) {
    next(err);
  }
}

export async function resetPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { token } = req.params;
    const { password } = req.body;

    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpiry: { $gt: new Date() },
    }).select('+resetPasswordToken +resetPasswordExpiry');

    if (!user) return next(new AppError('Invalid or expired reset token', 400));

    const passwordHash = await bcrypt.hash(password, 12);
    await User.findByIdAndUpdate(user._id, {
      passwordHash,
      resetPasswordToken: undefined,
      resetPasswordExpiry: undefined,
      refreshToken: undefined,
    });

    res.json({ success: true, message: 'Password reset successfully' });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await User.findById(req.user!.id).populate('wishlist', 'name slug images price');
    if (!user) return next(new AppError('User not found', 404));
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}
