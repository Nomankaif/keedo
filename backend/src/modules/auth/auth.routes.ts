import { Router, Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import crypto from 'crypto';
import { User, RefreshToken } from '../../models/User';
import { env } from '../../config/env';
import { validate } from '../../middlewares/validate';
import { authenticate, AuthRequest } from '../../middlewares/auth';
import { sendSuccess } from '../../utils/paginate';
import { createError } from '../../middlewares/errorHandler';

import { Trainer } from '../../models/Trainer';

const router = Router();

const generateTokens = (userId: string, role: string) => {
    const accessToken = jwt.sign({ userId, role }, env.JWT_ACCESS_SECRET, { expiresIn: env.JWT_ACCESS_EXPIRES_IN as string });
    const refreshToken = crypto.randomBytes(64).toString('hex');
    return { accessToken, refreshToken };
};

const loginSchema = z.object({ email: z.string().email(), password: z.string().min(6) });

// ─── Register ──────────────────────────────────────────────────────────────────
const registerSchema = z.object({
    name: z.string().min(2).max(100),
    email: z.string().email(),
    password: z.string().min(6),
    phone: z.string().optional(),
    city: z.string().optional(),
    role: z.enum(['User', 'GroundOwner', 'Trainer']).default('User'),
});

router.post('/register', validate(registerSchema), async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { name, email, password, phone, city, role } = req.body;
        const existing = await User.findOne({ email });
        if (existing) throw createError('Email already registered', 409, 'EMAIL_EXISTS');
        const user = await User.create({ name, email, passwordHash: password, role, phone, city });

        // Auto-create blank Trainer profile when signing up as Trainer
        if (role === 'Trainer') {
            await Trainer.create({
                userId: user._id,
                bio: `Hi, I'm ${name}`,
                specialties: ['General Fitness'],
                hourlyRate: 0,
                sessionDuration: 60,
                serviceAreas: [city || 'TBD'],
                status: 'active',
            });
        }

        const { accessToken, refreshToken } = generateTokens(user._id.toString(), user.role);
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        await RefreshToken.create({ userId: user._id, token: refreshToken, expiresAt });
        sendSuccess(res, {
            accessToken,
            refreshToken,
            user: { _id: user._id, name: user.name, email: user.email, role: user.role, avatar: user.avatar },
        }, undefined, 201);
    } catch (err) { next(err); }
});

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Login and get tokens
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email: { type: string }
 *               password: { type: string }
 *     responses:
 *       200: { description: Login successful }
 *       401: { description: Invalid credentials }
 */
router.post('/login', validate(loginSchema), async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email });
        if (!user) throw createError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
        if (user.status === 'blocked') throw createError('Account is blocked', 403, 'ACCOUNT_BLOCKED');
        const isMatch = await user.comparePassword(password);
        if (!isMatch) throw createError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
        const { accessToken, refreshToken } = generateTokens(user._id.toString(), user.role);
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        await RefreshToken.create({ userId: user._id, token: refreshToken, expiresAt });
        sendSuccess(res, { accessToken, refreshToken, user: { _id: user._id, name: user.name, email: user.email, role: user.role, avatar: user.avatar } });
    } catch (err) { next(err); }
});

const refreshSchema = z.object({ refreshToken: z.string() });

router.post('/refresh', validate(refreshSchema), async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { refreshToken } = req.body;
        const stored = await RefreshToken.findOne({ token: refreshToken });
        if (!stored || stored.expiresAt < new Date()) throw createError('Invalid or expired refresh token', 401, 'INVALID_REFRESH_TOKEN');
        const user = await User.findById(stored.userId);
        if (!user || user.status === 'blocked') throw createError('User not found or blocked', 401, 'UNAUTHORIZED');
        const tokens = generateTokens(user._id.toString(), user.role);
        await RefreshToken.deleteOne({ _id: stored._id });
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        await RefreshToken.create({ userId: user._id, token: tokens.refreshToken, expiresAt });
        sendSuccess(res, tokens);
    } catch (err) { next(err); }
});

router.post('/logout', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const { refreshToken } = req.body;
        if (refreshToken) await RefreshToken.deleteOne({ token: refreshToken });
        sendSuccess(res, { message: 'Logged out successfully' });
    } catch (err) { next(err); }
});

router.get('/me', authenticate, async (req: AuthRequest, res: Response) => {
    sendSuccess(res, req.user);
});

export default router;
