import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { Ground, GroundSlot, GroundBooking } from '../../models/Ground';
import { authenticate, authorize, AuthRequest } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { upload } from '../../middlewares/upload';
import { paginate, sendSuccess } from '../../utils/paginate';
import { createError } from '../../middlewares/errorHandler';

const router = Router();
router.use(authenticate);

const listSchema = z.object({
    page: z.coerce.number().optional(), limit: z.coerce.number().optional(), sort: z.string().optional(),
    city: z.string().optional(), sport: z.string().optional(), status: z.string().optional(),
});

const groundSchema = z.object({
    name: z.string().min(2), address: z.string().min(5), city: z.string().min(2),
    mapLink: z.string().url().optional(), sports: z.array(z.string()).min(1),
    amenities: z.array(z.string()).optional().default([]), description: z.string().optional(),
});

const slotSchema = z.object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), startTime: z.string().regex(/^\d{2}:\d{2}$/),
    endTime: z.string().regex(/^\d{2}:\d{2}$/), price: z.number().min(0),
});

router.get('/', authorize('SuperAdmin', 'Support', 'GroundOwner'), validate(listSchema, 'query'), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const { page, limit, sort, city, sport, status } = req.query as z.infer<typeof listSchema>;
        const filter: Record<string, unknown> = {};
        if (req.user!.role === 'GroundOwner') filter.ownerId = req.user!._id;
        if (city) filter.city = city;
        if (sport) filter.sports = sport;
        if (status) filter.status = status;
        const result = await paginate(Ground, filter, { page, limit, sort }, 'ownerId');
        sendSuccess(res, result.data, result.meta);
    } catch (err) { next(err); }
});

router.post('/', authorize('GroundOwner', 'SuperAdmin'), upload.array('images', 10), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const parsed = groundSchema.parse(JSON.parse(req.body.data || JSON.stringify(req.body)));
        const files = (req.files as Express.Multer.File[]) || [];
        const images = files.map((f) => `/uploads/${f.filename}`);
        const ground = await Ground.create({ ...parsed, ownerId: req.user!._id, images, status: 'active' });
        sendSuccess(res, ground, undefined, 201);
    } catch (err) { next(err); }
});

router.get('/:id', async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const ground = await Ground.findById(req.params.id).populate('ownerId', 'name email');
        if (!ground) throw createError('Ground not found', 404, 'NOT_FOUND');
        sendSuccess(res, ground);
    } catch (err) { next(err); }
});

router.put('/:id', authorize('GroundOwner', 'SuperAdmin'), upload.array('images', 10), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const ground = await Ground.findById(req.params.id);
        if (!ground) throw createError('Ground not found', 404, 'NOT_FOUND');
        if (req.user!.role === 'GroundOwner' && ground.ownerId.toString() !== req.user!._id.toString()) throw createError('Forbidden', 403, 'FORBIDDEN');
        const parsed = groundSchema.partial().parse(JSON.parse(req.body.data || JSON.stringify(req.body)));
        const files = (req.files as Express.Multer.File[]) || [];
        const newImages = files.map((f) => `/uploads/${f.filename}`);
        const updated = await Ground.findByIdAndUpdate(req.params.id, { ...parsed, ...(newImages.length ? { images: [...ground.images, ...newImages] } : {}) }, { new: true });
        sendSuccess(res, updated);
    } catch (err) { next(err); }
});

router.patch('/:id/status', authorize('SuperAdmin'), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const { status } = z.object({ status: z.enum(['pending', 'active', 'suspended']) }).parse(req.body);
        const ground = await Ground.findByIdAndUpdate(req.params.id, { status }, { new: true });
        if (!ground) throw createError('Ground not found', 404, 'NOT_FOUND');
        sendSuccess(res, ground);
    } catch (err) { next(err); }
});

router.delete('/:id', authorize('SuperAdmin'), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const ground = await Ground.findByIdAndDelete(req.params.id);
        if (!ground) throw createError('Ground not found', 404, 'NOT_FOUND');
        sendSuccess(res, { message: 'Ground deleted' });
    } catch (err) { next(err); }
});

router.post('/:id/slots', authorize('GroundOwner', 'SuperAdmin'), validate(slotSchema), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const ground = await Ground.findById(req.params.id);
        if (!ground) throw createError('Ground not found', 404, 'NOT_FOUND');
        if (req.user!.role === 'GroundOwner' && ground.ownerId.toString() !== req.user!._id.toString()) throw createError('Forbidden', 403, 'FORBIDDEN');
        const { date, startTime, endTime, price } = req.body;
        const slot = await GroundSlot.create({ groundId: ground._id, date, startTime, endTime, price });
        sendSuccess(res, slot, undefined, 201);
    } catch (err) { next(err); }
});

router.get('/:id/slots', async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const { date, startDate, endDate } = req.query as Record<string, string>;
        const filter: Record<string, unknown> = { groundId: req.params.id };
        if (date) filter.date = date;
        if (startDate && endDate) filter.date = { $gte: startDate, $lte: endDate };
        const slots = await GroundSlot.find(filter).sort('date startTime');
        sendSuccess(res, slots);
    } catch (err) { next(err); }
});

router.delete('/:id/slots/:slotId', authorize('GroundOwner', 'SuperAdmin'), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const slot = await GroundSlot.findByIdAndDelete(req.params.slotId);
        if (!slot) throw createError('Slot not found', 404, 'NOT_FOUND');
        sendSuccess(res, { message: 'Slot deleted' });
    } catch (err) { next(err); }
});

router.get('/:id/bookings', authorize('GroundOwner', 'SuperAdmin', 'Support'), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const { page, limit } = req.query as { page?: string; limit?: string };
        const result = await paginate(GroundBooking, { groundId: req.params.id }, { page: Number(page), limit: Number(limit) }, 'userId slotId');
        sendSuccess(res, result.data, result.meta);
    } catch (err) { next(err); }
});

export default router;
