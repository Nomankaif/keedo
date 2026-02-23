import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { Room, RoomMember } from '../../models/Room';
import { Ground, GroundSlot, GroundBooking } from '../../models/Ground';
import { authenticate, authorize, AuthRequest } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { paginate, sendSuccess } from '../../utils/paginate';
import { createError } from '../../middlewares/errorHandler';

const router = Router();
router.use(authenticate);

const listSchema = z.object({
    page: z.coerce.number().optional(), limit: z.coerce.number().optional(), sort: z.string().optional(),
    sport: z.string().optional(), city: z.string().optional(), status: z.string().optional(),
});

// ─── Admin: list all rooms ───────────────────────────────────────────────────
router.get('/', authorize('SuperAdmin', 'Support', 'User'), validate(listSchema, 'query'), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const { page, limit, sort, sport, city, status } = req.query as z.infer<typeof listSchema>;
        const filter: Record<string, unknown> = {};
        if (sport) filter.sport = sport;
        if (city) filter.city = city;
        if (status) filter.status = status;
        const result = await paginate(Room, filter, { page, limit, sort }, 'createdBy');
        sendSuccess(res, result.data, result.meta);
    } catch (err) { next(err); }
});

// ─── Get my rooms (rooms I created or joined) ────────────────────────────────
router.get('/me/list', authorize('User'), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const memberOf = await RoomMember.find({ userId: req.user!._id }).select('roomId');
        const roomIds = memberOf.map(m => m.roomId);
        const rooms = await Room.find({ _id: { $in: roomIds } }).populate('createdBy', 'name email avatar').sort('-createdAt');
        sendSuccess(res, rooms);
    } catch (err) { next(err); }
});

// ─── Get single room with members ────────────────────────────────────────────
router.get('/:id', async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const room = await Room.findById(req.params.id).populate('createdBy', 'name email avatar');
        if (!room) throw createError('Room not found', 404, 'NOT_FOUND');
        const members = await RoomMember.find({ roomId: room._id }).populate('userId', 'name email avatar');
        sendSuccess(res, { room, members });
    } catch (err) { next(err); }
});

// ─── Create room (any logged-in user) ────────────────────────────────────────
const createSchema = z.object({
    sport: z.string().min(2),
    city: z.string().min(2),
    description: z.string().optional(),
    maxPlayers: z.number().min(2).max(50),
});

router.post('/', authorize('SuperAdmin', 'User'), validate(createSchema), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const { sport, city, description, maxPlayers } = req.body;
        const room = await Room.create({
            createdBy: req.user!._id,
            sport,
            city,
            description,
            maxPlayers,
            currentPlayers: 1,
            status: 'open',
        });
        // Auto-add creator as first member
        await RoomMember.create({ roomId: room._id, userId: req.user!._id });
        sendSuccess(res, room, undefined, 201);
    } catch (err) { next(err); }
});

// ─── Join room ───────────────────────────────────────────────────────────────
router.post('/:id/join', authorize('SuperAdmin', 'User'), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const room = await Room.findById(req.params.id);
        if (!room) throw createError('Room not found', 404, 'NOT_FOUND');
        if (room.status !== 'open') throw createError('Room is no longer open', 400, 'ROOM_CLOSED');

        // Check if already a member
        const existing = await RoomMember.findOne({ roomId: room._id, userId: req.user!._id });
        if (existing) throw createError('You have already joined this room', 400, 'ALREADY_JOINED');

        // Check capacity
        if (room.currentPlayers >= room.maxPlayers) throw createError('Room is full', 400, 'ROOM_FULL');

        await RoomMember.create({ roomId: room._id, userId: req.user!._id });
        room.currentPlayers += 1;
        if (room.currentPlayers >= room.maxPlayers) room.status = 'full';
        await room.save();

        sendSuccess(res, room);
    } catch (err) { next(err); }
});

// ─── Leave room ──────────────────────────────────────────────────────────────
router.post('/:id/leave', authorize('SuperAdmin', 'User'), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const room = await Room.findById(req.params.id);
        if (!room) throw createError('Room not found', 404, 'NOT_FOUND');
        if (room.createdBy.toString() === req.user!._id.toString()) {
            throw createError('Room creator cannot leave. Cancel the room instead.', 400, 'CREATOR_CANNOT_LEAVE');
        }

        const member = await RoomMember.findOneAndDelete({ roomId: room._id, userId: req.user!._id });
        if (!member) throw createError('You are not a member of this room', 400, 'NOT_MEMBER');

        room.currentPlayers = Math.max(1, room.currentPlayers - 1);
        if (room.status === 'full') room.status = 'open';
        await room.save();

        sendSuccess(res, { message: 'Left room' });
    } catch (err) { next(err); }
});

// ─── Cancel room (creator or admin) ──────────────────────────────────────────
router.patch('/:id/close', authorize('SuperAdmin', 'User'), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const room = await Room.findById(req.params.id);
        if (!room) throw createError('Room not found', 404, 'NOT_FOUND');
        if (req.user!.role === 'User' && room.createdBy.toString() !== req.user!._id.toString()) {
            throw createError('Only the room creator can cancel', 403, 'FORBIDDEN');
        }
        room.status = 'cancelled';
        await room.save();
        sendSuccess(res, room);
    } catch (err) { next(err); }
});

// ─── Flag room (admin) ──────────────────────────────────────────────────────
const flagSchema = z.object({ reason: z.string().min(1) });
router.patch('/:id/flag', authorize('SuperAdmin', 'Support'), validate(flagSchema), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const room = await Room.findByIdAndUpdate(req.params.id, { isFlagged: true, flagReason: req.body.reason }, { new: true });
        if (!room) throw createError('Room not found', 404, 'NOT_FOUND');
        sendSuccess(res, room);
    } catch (err) { next(err); }
});


// ─── Link ground booking to room (host only) ────────────────────────────────
const linkGroundSchema = z.object({
    groundId: z.string(),
    slotId: z.string(),
});

router.post('/:id/link-ground', authorize('SuperAdmin', 'User'), validate(linkGroundSchema), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const room = await Room.findById(req.params.id);
        if (!room) throw createError('Room not found', 404, 'NOT_FOUND');
        if (room.createdBy.toString() !== req.user!._id.toString()) {
            throw createError('Only the room host can book a ground', 403, 'FORBIDDEN');
        }
        if (room.linkedGround?.groundId) {
            throw createError('A ground is already linked to this room', 400, 'ALREADY_LINKED');
        }

        const { groundId, slotId } = req.body;

        const ground = await Ground.findById(groundId);
        if (!ground) throw createError('Ground not found', 404, 'NOT_FOUND');

        // Book the slot atomically
        const slot = await GroundSlot.findOneAndUpdate(
            { _id: slotId, groundId, isBooked: false, isBlocked: false },
            { isBooked: true },
            { new: true }
        );
        if (!slot) throw createError('Slot not available', 400, 'SLOT_UNAVAILABLE');

        // Create ground booking
        await GroundBooking.create({
            groundId, slotId, userId: req.user!._id,
            date: slot.date, startTime: slot.startTime, endTime: slot.endTime,
            status: 'confirmed', totalAmount: slot.price || 0,
            timeline: [{ action: 'booked_via_room', at: new Date(), by: req.user!._id }],
        });

        // Link ground to room
        room.linkedGround = {
            groundId: ground._id,
            groundName: ground.name,
            slotId: slot._id,
            date: slot.date,
            startTime: slot.startTime,
            endTime: slot.endTime,
        };
        await room.save();

        sendSuccess(res, room);
    } catch (err) { next(err); }
});

export default router;
