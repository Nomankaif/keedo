import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { Ground, GroundSlot } from '../../models/Ground';
import { Trainer, TrainerAvailability } from '../../models/Trainer';
import { Room } from '../../models/Room';
import { paginate, sendSuccess } from '../../utils/paginate';

const router = Router();

// ─── Public Grounds (active only) ─────────────────────────────────────────────
const listSchema = z.object({
    page: z.coerce.number().optional(),
    limit: z.coerce.number().optional(),
    sort: z.string().optional(),
    city: z.string().optional(),
    sport: z.string().optional(),
    status: z.string().optional(),
});

router.get('/grounds', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { page, limit, sort, city, sport } = listSchema.parse(req.query);
        const filter: Record<string, unknown> = { status: 'active' };
        if (city) filter.city = city;
        if (sport) filter.sports = sport;
        const result = await paginate(Ground, filter, { page, limit, sort }, 'ownerId');
        sendSuccess(res, result.data, result.meta);
    } catch (err) { next(err); }
});

// ─── Public Ground Slots (available only) ─────────────────────────────────────
router.get('/grounds/:id/slots', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { date } = req.query as { date?: string };
        const filter: Record<string, unknown> = { groundId: req.params.id, isBooked: false, isBlocked: false };
        if (date) filter.date = date;
        const slots = await GroundSlot.find(filter).sort('date startTime');
        sendSuccess(res, slots);
    } catch (err) { next(err); }
});

// ─── Public Trainers (active only) ────────────────────────────────────────────
router.get('/trainers', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { page, limit, sort } = listSchema.parse(req.query);
        const filter: Record<string, unknown> = { status: 'active' };
        const result = await paginate(Trainer, filter, { page, limit, sort }, 'userId');
        sendSuccess(res, result.data, result.meta);
    } catch (err) { next(err); }
});

// ─── Public Trainer Availability (free only) ─────────────────────────────────
router.get('/trainers/:id/availability', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { date } = req.query as { date?: string };
        const filter: Record<string, unknown> = { trainerId: req.params.id, isBooked: false };
        if (date) filter.date = date;
        const slots = await TrainerAvailability.find(filter).sort('date startTime');
        sendSuccess(res, slots);
    } catch (err) { next(err); }
});

// ─── Public Rooms (open only) ─────────────────────────────────────────────────
router.get('/rooms', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { page, limit, sort, city, sport } = listSchema.parse(req.query);
        const filter: Record<string, unknown> = { status: 'open' };
        if (city) filter.city = city;
        if (sport) filter.sport = sport;
        const result = await paginate(Room, filter, { page, limit, sort }, 'createdBy');
        sendSuccess(res, result.data, result.meta);
    } catch (err) { next(err); }
});

export default router;
