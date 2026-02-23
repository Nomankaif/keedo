import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { Trainer, TrainerAvailability, TrainerBooking } from '../../models/Trainer';
import { authenticate, authorize, AuthRequest } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { upload } from '../../middlewares/upload';
import { paginate, sendSuccess } from '../../utils/paginate';
import { createError } from '../../middlewares/errorHandler';

const router = Router();
router.use(authenticate);

const listSchema = z.object({
    page: z.coerce.number().optional(), limit: z.coerce.number().optional(), sort: z.string().optional(),
    status: z.string().optional(), specialty: z.string().optional(), area: z.string().optional(),
});

const trainerSchema = z.object({
    bio: z.string().min(10), specialties: z.array(z.string()).min(1), hourlyRate: z.number().min(0),
    sessionDuration: z.number().min(30).max(480).optional(), serviceAreas: z.array(z.string()).min(1),
    payoutPrefs: z.object({ method: z.string().optional(), accountDetails: z.string().optional() }).optional(),
});

const availabilitySchema = z.object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), startTime: z.string().regex(/^\d{2}:\d{2}$/), endTime: z.string().regex(/^\d{2}:\d{2}$/),
});

router.get('/', authorize('SuperAdmin', 'Support', 'Trainer'), validate(listSchema, 'query'), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const { page, limit, sort, status, specialty, area } = req.query as z.infer<typeof listSchema>;
        const filter: Record<string, unknown> = {};
        if (req.user!.role === 'Trainer') filter.userId = req.user!._id;
        if (status) filter.status = status;
        if (specialty) filter.specialties = specialty;
        if (area) filter.serviceAreas = area;
        const result = await paginate(Trainer, filter, { page, limit, sort }, 'userId');
        sendSuccess(res, result.data, result.meta);
    } catch (err) { next(err); }
});

router.post('/', authorize('Trainer', 'SuperAdmin'), upload.array('certDocs', 5), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const existing = await Trainer.findOne({ userId: req.user!._id });
        if (existing) throw createError('Trainer profile already exists', 409, 'CONFLICT');
        const parsed = trainerSchema.parse(JSON.parse(req.body.data || JSON.stringify(req.body)));
        const files = (req.files as Express.Multer.File[]) || [];
        const certDocs = files.map((f) => `/uploads/${f.filename}`);
        const trainer = await Trainer.create({ ...parsed, userId: req.user!._id, certDocs });
        sendSuccess(res, trainer, undefined, 201);
    } catch (err) { next(err); }
});

router.get('/:id', async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const trainer = await Trainer.findById(req.params.id).populate('userId', 'name email avatar city');
        if (!trainer) throw createError('Trainer not found', 404, 'NOT_FOUND');
        sendSuccess(res, trainer);
    } catch (err) { next(err); }
});

router.put('/:id', authorize('Trainer', 'SuperAdmin'), upload.array('certDocs', 5), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const trainer = await Trainer.findById(req.params.id);
        if (!trainer) throw createError('Trainer not found', 404, 'NOT_FOUND');
        if (req.user!.role === 'Trainer' && trainer.userId.toString() !== req.user!._id.toString()) throw createError('Forbidden', 403, 'FORBIDDEN');
        const parsed = trainerSchema.partial().parse(JSON.parse(req.body.data || JSON.stringify(req.body)));
        const files = (req.files as Express.Multer.File[]) || [];
        const newDocs = files.map((f) => `/uploads/${f.filename}`);
        const updated = await Trainer.findByIdAndUpdate(req.params.id, { ...parsed, ...(newDocs.length ? { certDocs: [...trainer.certDocs, ...newDocs] } : {}) }, { new: true });
        sendSuccess(res, updated);
    } catch (err) { next(err); }
});

router.patch('/:id/status', authorize('SuperAdmin'), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const { status } = z.object({ status: z.enum(['pending', 'active', 'suspended']) }).parse(req.body);
        const trainer = await Trainer.findByIdAndUpdate(req.params.id, { status }, { new: true });
        if (!trainer) throw createError('Trainer not found', 404, 'NOT_FOUND');
        sendSuccess(res, trainer);
    } catch (err) { next(err); }
});

router.post('/:id/availability', authorize('Trainer', 'SuperAdmin'), validate(availabilitySchema), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const { date, startTime, endTime } = req.body;
        const slot = await TrainerAvailability.create({ trainerId: req.params.id, date, startTime, endTime });
        sendSuccess(res, slot, undefined, 201);
    } catch (err) { next(err); }
});

router.get('/:id/availability', async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const { startDate, endDate } = req.query as Record<string, string>;
        const filter: Record<string, unknown> = { trainerId: req.params.id };
        if (startDate && endDate) filter.date = { $gte: startDate, $lte: endDate };
        const slots = await TrainerAvailability.find(filter).sort('date startTime');
        sendSuccess(res, slots);
    } catch (err) { next(err); }
});

router.delete('/:id/availability/:avId', authorize('Trainer', 'SuperAdmin'), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const av = await TrainerAvailability.findByIdAndDelete(req.params.avId);
        if (!av) throw createError('Availability not found', 404, 'NOT_FOUND');
        sendSuccess(res, { message: 'Availability deleted' });
    } catch (err) { next(err); }
});

router.get('/:id/bookings', authorize('Trainer', 'SuperAdmin', 'Support'), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const { page, limit } = req.query as { page?: string; limit?: string };
        const result = await paginate(TrainerBooking, { trainerId: req.params.id }, { page: Number(page), limit: Number(limit) }, 'userId availabilityId');
        sendSuccess(res, result.data, result.meta);
    } catch (err) { next(err); }
});

export default router;
