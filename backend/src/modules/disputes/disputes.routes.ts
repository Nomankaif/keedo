import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { DisputeTicket } from '../../models/Dispute';
import { Payment } from '../../models/Payment';
import { authenticate, authorize, AuthRequest } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { paginate, sendSuccess } from '../../utils/paginate';
import { createError } from '../../middlewares/errorHandler';

const router = Router();
router.use(authenticate, authorize('SuperAdmin', 'Support'));

const listSchema = z.object({
    page: z.coerce.number().optional(),
    limit: z.coerce.number().optional(),
    sort: z.string().optional(),
    status: z.string().optional(),
    priority: z.string().optional(),
});

const createTicketSchema = z.object({
    bookingId: z.string().optional(),
    bookingType: z.enum(['ground', 'trainer']).optional(),
    title: z.string().min(3),
    description: z.string().min(10),
    priority: z.enum(['low', 'medium', 'high']).default('medium'),
    assignedTo: z.string().optional(),
});

// GET /api/disputes
router.get('/', validate(listSchema, 'query'), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const { page, limit, sort, status, priority } = req.query as z.infer<typeof listSchema>;
        const filter: Record<string, unknown> = {};
        if (status) filter.status = status;
        if (priority) filter.priority = priority;
        const result = await paginate(DisputeTicket, filter, { page, limit, sort }, 'createdBy assignedTo');
        sendSuccess(res, result.data, result.meta);
    } catch (err) { next(err); }
});

// POST /api/disputes
router.post('/', validate(createTicketSchema), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const ticket = await DisputeTicket.create({ ...req.body, createdBy: req.user!._id });
        sendSuccess(res, ticket, undefined, 201);
    } catch (err) { next(err); }
});

// GET /api/disputes/:id
router.get('/:id', async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const ticket = await DisputeTicket.findById(req.params.id)
            .populate('createdBy', 'name email')
            .populate('assignedTo', 'name email');
        if (!ticket) throw createError('Ticket not found', 404, 'NOT_FOUND');
        sendSuccess(res, ticket);
    } catch (err) { next(err); }
});

// PATCH /api/disputes/:id
router.patch('/:id', async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const updateSchema = z.object({
            status: z.enum(['open', 'inProgress', 'resolved', 'closed']).optional(),
            assignedTo: z.string().optional(),
            resolutionAction: z.string().optional(),
            note: z.string().optional(),
        });
        const { note, ...rest } = updateSchema.parse(req.body);
        const updateData: Record<string, unknown> = { ...rest };
        if (note) {
            updateData.$push = { notes: { content: note, by: req.user!._id, at: new Date() } };
        }
        if (rest.status === 'resolved') updateData.resolvedAt = new Date();
        const ticket = await DisputeTicket.findByIdAndUpdate(req.params.id, updateData, { new: true });
        if (!ticket) throw createError('Ticket not found', 404, 'NOT_FOUND');
        sendSuccess(res, ticket);
    } catch (err) { next(err); }
});

// POST /api/disputes/:id/refund — SuperAdmin only
router.post('/:id/refund', authorize('SuperAdmin'), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const { refundAmount } = z.object({ refundAmount: z.number().min(0) }).parse(req.body);
        const ticket = await DisputeTicket.findByIdAndUpdate(
            req.params.id,
            { refundInitiated: true, refundAmount },
            { new: true }
        );
        if (!ticket) throw createError('Ticket not found', 404, 'NOT_FOUND');
        // Update payment status if linked
        if (ticket.bookingId) {
            await Payment.findOneAndUpdate({ bookingId: ticket.bookingId }, { status: 'refunded' });
        }
        sendSuccess(res, ticket);
    } catch (err) { next(err); }
});

export default router;
