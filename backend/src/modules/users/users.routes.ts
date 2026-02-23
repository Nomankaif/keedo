import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { User } from '../../models/User';
import { GroundBooking } from '../../models/Ground';
import { TrainerBooking } from '../../models/Trainer';
import { Room } from '../../models/Room';
import { authenticate, authorize, AuthRequest } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { paginate, sendSuccess } from '../../utils/paginate';
import { createError } from '../../middlewares/errorHandler';

const router = Router();
router.use(authenticate);

const listSchema = z.object({
    page: z.coerce.number().optional(), limit: z.coerce.number().optional(), sort: z.string().optional(),
    role: z.string().optional(), status: z.string().optional(), city: z.string().optional(), search: z.string().optional(),
});

router.get('/', authorize('SuperAdmin', 'Support'), validate(listSchema, 'query'), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const { page, limit, sort, role, status, city, search } = req.query as z.infer<typeof listSchema>;
        const filter: Record<string, unknown> = {};
        if (role) filter.role = role;
        if (status) filter.status = status;
        if (city) filter.city = city;
        if (search) filter.$text = { $search: search };
        const result = await paginate(User, filter, { page, limit, sort });
        sendSuccess(res, result.data, result.meta);
    } catch (err) { next(err); }
});

router.get('/:id', authorize('SuperAdmin', 'Support'), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const user = await User.findById(req.params.id).select('-passwordHash');
        if (!user) throw createError('User not found', 404, 'NOT_FOUND');
        sendSuccess(res, user);
    } catch (err) { next(err); }
});

router.patch('/:id/block', authorize('SuperAdmin'), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const user = await User.findByIdAndUpdate(req.params.id, { status: 'blocked' }, { new: true }).select('-passwordHash');
        if (!user) throw createError('User not found', 404, 'NOT_FOUND');
        sendSuccess(res, user);
    } catch (err) { next(err); }
});

router.patch('/:id/unblock', authorize('SuperAdmin'), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const user = await User.findByIdAndUpdate(req.params.id, { status: 'active' }, { new: true }).select('-passwordHash');
        if (!user) throw createError('User not found', 404, 'NOT_FOUND');
        sendSuccess(res, user);
    } catch (err) { next(err); }
});

router.get('/:id/bookings', authorize('SuperAdmin', 'Support'), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const [groundBookings, trainerBookings] = await Promise.all([
            GroundBooking.find({ userId: req.params.id }).populate('groundId', 'name city').sort('-createdAt').limit(20),
            TrainerBooking.find({ userId: req.params.id }).populate('trainerId', 'userId').sort('-createdAt').limit(20),
        ]);
        sendSuccess(res, { groundBookings, trainerBookings });
    } catch (err) { next(err); }
});

router.get('/:id/rooms', authorize('SuperAdmin', 'Support'), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const rooms = await Room.find({ createdBy: req.params.id }).sort('-createdAt').limit(20);
        sendSuccess(res, rooms);
    } catch (err) { next(err); }
});

export default router;
