import { Router } from 'express';
import { register, login, refreshToken, logout, forgotPassword, resetPassword, getMe } from '../controllers/auth.controller';
import { authenticate } from '../middleware/authenticate';
import { validate } from '../middleware/validate';
import { registerSchema, loginSchema, forgotPasswordSchema } from '../../../shared/validators/auth.schema';

const router = Router();

router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.post('/refresh', refreshToken);
router.post('/logout', authenticate, logout);
router.post('/forgot-password', validate(forgotPasswordSchema), forgotPassword);
router.post('/reset-password/:token', resetPassword);
router.get('/me', authenticate, getMe);

export default router;
