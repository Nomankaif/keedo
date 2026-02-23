import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import { GroundBooking, GroundSlot, Ground } from '../../models/Ground';
import { TrainerBooking, TrainerAvailability, Trainer } from '../../models/Trainer';
import { Payment } from '../../models/Payment';
import { authenticate, authorize, AuthRequest } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { paginate, sendSuccess } from '../../utils/paginate';
import { createError } from '../../middlewares/errorHandler';

const router = Router();
router.use(authenticate);

const listSchema = z.object({
    page: z.coerce.number().optional(),
    limit: z.coerce.number().optional(),
    sort: z.string().optional(),
    status: z.string().optional(),
    city: z.string().optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
});

// ─── Ground Bookings ──────────────────────────────────────────────────────────

// GET /api/bookings/grounds
router.get('/grounds', authorize('SuperAdmin', 'Support', 'GroundOwner', 'User'), validate(listSchema, 'query'), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const { page, limit, sort, status, startDate, endDate } = req.query as z.infer<typeof listSchema>;
        const filter: Record<string, unknown> = {};
        if (status) filter.status = status;
        if (startDate && endDate) filter.createdAt = { $gte: new Date(startDate), $lte: new Date(endDate) };
        // GroundOwner: only their own grounds' bookings
        if (req.user!.role === 'GroundOwner') {
            const myGrounds = await Ground.find({ ownerId: req.user!._id }).select('_id');
            filter.groundId = { $in: myGrounds.map(g => g._id) };
        }
        // User: only their own bookings
        if (req.user!.role === 'User') {
            filter.userId = req.user!._id;
        }
        const result = await paginate(GroundBooking, filter, { page, limit, sort }, 'groundId userId slotId');
        sendSuccess(res, result.data, result.meta);
    } catch (err) { next(err); }
});

// POST /api/bookings/grounds — atomic slot booking with conflict check
const createGroundBookingSchema = z.object({
    groundId: z.string(),
    slotId: z.string(),
});

router.post('/grounds', authorize('SuperAdmin', 'User'), validate(createGroundBookingSchema), async (req: AuthRequest, res: Response, next: NextFunction) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const { groundId, slotId } = req.body;
        const ground = await Ground.findById(groundId).session(session);
        if (!ground || ground.status !== 'active') throw createError('Ground not available', 400, 'GROUND_UNAVAILABLE');

        // Atomic: find and lock slot if not already booked
        const slot = await GroundSlot.findOneAndUpdate(
            { _id: slotId, groundId, isBooked: false, isBlocked: false },
            { isBooked: true },
            { new: true, session }
        );
        if (!slot) throw createError('Slot is already booked or unavailable', 409, 'SLOT_CONFLICT');

        // Create payment record (mock)
        const payment = await Payment.create([{
            bookingId: new mongoose.Types.ObjectId(),
            bookingType: 'ground',
            userId: req.user!._id,
            amount: slot.price,
            status: 'completed',
            gatewayRef: `MOCK-${Date.now()}`,
            commissionRate: 10,
            commissionAmount: slot.price * 0.1,
            netAmount: slot.price * 0.9,
        }], { session });

        const booking = await GroundBooking.create([{
            groundId,
            slotId,
            userId: req.user!._id,
            status: 'confirmed',
            totalAmount: slot.price,
            paymentId: payment[0]._id,
            timeline: [{ action: 'booking_created', at: new Date(), by: req.user!._id }],
        }], { session });

        // Update payment bookingId
        await Payment.findByIdAndUpdate(payment[0]._id, { bookingId: booking[0]._id }, { session });

        await session.commitTransaction();
        sendSuccess(res, booking[0], undefined, 201);
    } catch (err) {
        await session.abortTransaction();
        next(err);
    } finally {
        session.endSession();
    }
});

// GET /api/bookings/grounds/:id
router.get('/grounds/:id', async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const booking = await GroundBooking.findById(req.params.id)
            .populate('groundId', 'name address city')
            .populate('slotId')
            .populate('userId', 'name email phone');
        if (!booking) throw createError('Booking not found', 404, 'NOT_FOUND');
        sendSuccess(res, booking);
    } catch (err) { next(err); }
});

// PATCH /api/bookings/grounds/:id/status
router.patch('/grounds/:id/status', authorize('SuperAdmin', 'Support', 'GroundOwner'), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const { status, cancelReason } = z.object({
            status: z.enum(['confirmed', 'completed', 'cancelled', 'refunded']),
            cancelReason: z.string().optional(),
        }).parse(req.body);

        const booking = await GroundBooking.findById(req.params.id);
        if (!booking) throw createError('Booking not found', 404, 'NOT_FOUND');

        const updateData: Record<string, unknown> = {
            status,
            $push: { timeline: { action: `status_changed_to_${status}`, at: new Date(), by: req.user!._id } },
        };
        if (status === 'cancelled') {
            updateData.cancelledAt = new Date();
            updateData.cancelReason = cancelReason;
            await GroundSlot.findByIdAndUpdate(booking.slotId, { isBooked: false });
        }
        const updated = await GroundBooking.findByIdAndUpdate(req.params.id, updateData, { new: true });
        sendSuccess(res, updated);
    } catch (err) { next(err); }
});

// ─── Trainer Bookings ─────────────────────────────────────────────────────────

// GET /api/bookings/trainers
router.get('/trainers', authorize('SuperAdmin', 'Support', 'Trainer', 'User'), validate(listSchema, 'query'), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const { page, limit, sort, status, startDate, endDate } = req.query as z.infer<typeof listSchema>;
        const filter: Record<string, unknown> = {};
        if (status) filter.status = status;
        if (startDate && endDate) filter.createdAt = { $gte: new Date(startDate), $lte: new Date(endDate) };
        // Trainer: only their own bookings
        if (req.user!.role === 'Trainer') {
            const myTrainer = await Trainer.findOne({ userId: req.user!._id });
            if (myTrainer) filter.trainerId = myTrainer._id;
        }
        // User: only their own bookings
        if (req.user!.role === 'User') {
            filter.userId = req.user!._id;
        }
        const result = await paginate(TrainerBooking, filter, { page, limit, sort }, 'trainerId userId');
        sendSuccess(res, result.data, result.meta);
    } catch (err) { next(err); }
});

// POST /api/bookings/trainers — overlap conflict check
const createTrainerBookingSchema = z.object({
    trainerId: z.string(),
    availabilityId: z.string(),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    startTime: z.string().regex(/^\d{2}:\d{2}$/),
    endTime: z.string().regex(/^\d{2}:\d{2}$/),
});

router.post('/trainers', authorize('SuperAdmin', 'User'), validate(createTrainerBookingSchema), async (req: AuthRequest, res: Response, next: NextFunction) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const { trainerId, availabilityId, date, startTime, endTime } = req.body;

        // Lock availability atomically
        const availability = await TrainerAvailability.findOneAndUpdate(
            { _id: availabilityId, trainerId, isBooked: false },
            { isBooked: true },
            { new: true, session }
        );
        if (!availability) throw createError('Availability slot already booked', 409, 'SLOT_CONFLICT');

        // Extra overlap check for same trainer/date
        const overlap = await TrainerBooking.findOne({
            trainerId,
            date,
            status: { $in: ['pending', 'confirmed'] },
            $or: [
                { startTime: { $lt: endTime }, endTime: { $gt: startTime } },
            ],
        }).session(session);
        if (overlap) throw createError('Time slot overlaps with existing booking', 409, 'OVERLAP_CONFLICT');

        const trainer = await Trainer.findById(trainerId).session(session);
        if (!trainer || trainer.status !== 'active') throw createError('Trainer not available', 400, 'TRAINER_UNAVAILABLE');

        const totalAmount = trainer.hourlyRate * (trainer.sessionDuration / 60);
        const payment = await Payment.create([{
            bookingId: new mongoose.Types.ObjectId(),
            bookingType: 'trainer',
            userId: req.user!._id,
            amount: totalAmount,
            status: 'completed',
            gatewayRef: `MOCK-${Date.now()}`,
            commissionRate: 10,
            commissionAmount: totalAmount * 0.1,
            netAmount: totalAmount * 0.9,
        }], { session });

        const booking = await TrainerBooking.create([{
            trainerId,
            availabilityId,
            userId: req.user!._id,
            date,
            startTime,
            endTime,
            status: 'confirmed',
            totalAmount,
            paymentId: payment[0]._id,
            timeline: [{ action: 'booking_created', at: new Date(), by: req.user!._id }],
        }], { session });

        await Payment.findByIdAndUpdate(payment[0]._id, { bookingId: booking[0]._id }, { session });
        await session.commitTransaction();
        sendSuccess(res, booking[0], undefined, 201);
    } catch (err) {
        await session.abortTransaction();
        next(err);
    } finally {
        session.endSession();
    }
});

// GET /api/bookings/trainers/:id
router.get('/trainers/:id', async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const booking = await TrainerBooking.findById(req.params.id)
            .populate({ path: 'trainerId', populate: { path: 'userId', select: 'name email avatar' } })
            .populate('userId', 'name email phone');
        if (!booking) throw createError('Booking not found', 404, 'NOT_FOUND');
        sendSuccess(res, booking);
    } catch (err) { next(err); }
});

// PATCH /api/bookings/trainers/:id/status
router.patch('/trainers/:id/status', authorize('SuperAdmin', 'Support', 'Trainer'), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const { status, cancelReason } = z.object({
            status: z.enum(['confirmed', 'completed', 'cancelled', 'refunded']),
            cancelReason: z.string().optional(),
        }).parse(req.body);

        const booking = await TrainerBooking.findById(req.params.id);
        if (!booking) throw createError('Booking not found', 404, 'NOT_FOUND');

        const updateData: Record<string, unknown> = {
            status,
            $push: { timeline: { action: `status_changed_to_${status}`, at: new Date(), by: req.user!._id } },
        };
        if (status === 'cancelled') {
            updateData.cancelledAt = new Date();
            updateData.cancelReason = cancelReason;
            await TrainerAvailability.findByIdAndUpdate(booking.availabilityId, { isBooked: false });
        }
        const updated = await TrainerBooking.findByIdAndUpdate(req.params.id, updateData, { new: true });
        sendSuccess(res, updated);
    } catch (err) { next(err); }
});

export default router;
