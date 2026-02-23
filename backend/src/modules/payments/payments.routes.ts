import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { Payment, Payout, CommissionSettings } from '../../models/Payment';
import { authenticate, authorize, AuthRequest } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { paginate, sendSuccess } from '../../utils/paginate';
import { createError } from '../../middlewares/errorHandler';
import { Parser } from 'json2csv';

const router = Router();
router.use(authenticate, authorize('SuperAdmin'));

const listSchema = z.object({
    page: z.coerce.number().optional(),
    limit: z.coerce.number().optional(),
    sort: z.string().optional(),
    status: z.string().optional(),
    bookingType: z.string().optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
});

// GET /api/payments
router.get('/', validate(listSchema, 'query'), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const { page, limit, sort, status, bookingType, startDate, endDate } = req.query as z.infer<typeof listSchema>;
        const filter: Record<string, unknown> = {};
        if (status) filter.status = status;
        if (bookingType) filter.bookingType = bookingType;
        if (startDate && endDate) filter.createdAt = { $gte: new Date(startDate), $lte: new Date(endDate) };
        const result = await paginate(Payment, filter, { page, limit, sort }, 'userId');
        sendSuccess(res, result.data, result.meta);
    } catch (err) { next(err); }
});

// GET /api/payments/payouts
router.get('/payouts', validate(listSchema, 'query'), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const { page, limit, sort, status } = req.query as z.infer<typeof listSchema>;
        const filter: Record<string, unknown> = {};
        if (status) filter.status = status;
        const result = await paginate(Payout, filter, { page, limit, sort });
        sendSuccess(res, result.data, result.meta);
    } catch (err) { next(err); }
});

// POST /api/payments/payouts/:id/process
router.post('/payouts/:id/process', async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const payout = await Payout.findByIdAndUpdate(req.params.id, { status: 'processing', processedAt: new Date() }, { new: true });
        if (!payout) throw createError('Payout not found', 404, 'NOT_FOUND');
        sendSuccess(res, payout);
    } catch (err) { next(err); }
});

// POST /api/payments/payouts/:id/complete
router.post('/payouts/:id/complete', async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const payout = await Payout.findByIdAndUpdate(req.params.id, { status: 'paid', paidAt: new Date() }, { new: true });
        if (!payout) throw createError('Payout not found', 404, 'NOT_FOUND');
        sendSuccess(res, payout);
    } catch (err) { next(err); }
});

// GET /api/payments/payouts/export — CSV download
router.get('/payouts/export', async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const payouts = await Payout.find({}).lean();
        const parser = new Parser({ fields: ['partnerId', 'partnerType', 'amount', 'status', 'periodStart', 'periodEnd', 'paidAt'] });
        const csv = parser.parse(payouts);
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=payouts.csv');
        res.send(csv);
    } catch (err) { next(err); }
});

// GET /api/payments/commission
router.get('/commission', async (_req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        let settings = await CommissionSettings.findOne();
        if (!settings) settings = await CommissionSettings.create({ globalRate: 10, partnerOverrides: [] });
        sendSuccess(res, settings);
    } catch (err) { next(err); }
});

// PUT /api/payments/commission
router.put('/commission', async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const { globalRate, partnerOverrides } = z.object({
            globalRate: z.number().min(0).max(100),
            partnerOverrides: z.array(z.object({ partnerId: z.string(), rate: z.number() })).optional(),
        }).parse(req.body);
        let settings = await CommissionSettings.findOne();
        if (!settings) {
            settings = await CommissionSettings.create({ globalRate, partnerOverrides: partnerOverrides || [], updatedBy: req.user!._id });
        } else {
            settings = await CommissionSettings.findOneAndUpdate(
                {}, { globalRate, ...(partnerOverrides ? { partnerOverrides } : {}), updatedBy: req.user!._id }, { new: true }
            );
        }
        sendSuccess(res, settings);
    } catch (err) { next(err); }
});

export default router;
