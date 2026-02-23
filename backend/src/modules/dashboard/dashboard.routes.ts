import { Router, Response, NextFunction } from 'express';
import { User } from '../../models/User';
import { Room } from '../../models/Room';
import { Ground, GroundBooking } from '../../models/Ground';
import { Trainer, TrainerBooking } from '../../models/Trainer';
import { Payment } from '../../models/Payment';
import { DisputeTicket } from '../../models/Dispute';
import { authenticate, authorize, AuthRequest } from '../../middlewares/auth';
import { sendSuccess } from '../../utils/paginate';

const router = Router();
router.use(authenticate);

// GET /api/dashboard/kpis
router.get('/kpis', async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const role = req.user!.role;

        // ── GroundOwner: stats for their own grounds ──────────────────────
        if (role === 'GroundOwner') {
            const myGrounds = await Ground.find({ ownerId: req.user!._id }).select('_id');
            const groundIds = myGrounds.map(g => g._id);
            const [totalGrounds, activeBookings, revenueAgg] = await Promise.all([
                myGrounds.length,
                GroundBooking.countDocuments({ groundId: { $in: groundIds }, status: { $in: ['pending', 'confirmed'] } }),
                GroundBooking.aggregate([
                    { $match: { groundId: { $in: groundIds }, status: { $in: ['confirmed', 'completed'] } } },
                    { $group: { _id: null, total: { $sum: '$totalAmount' } } },
                ]),
            ]);
            return sendSuccess(res, { totalGrounds, activeBookings, revenue: revenueAgg[0]?.total || 0 });
        }

        // ── Trainer: stats for their own bookings ─────────────────────────
        if (role === 'Trainer') {
            const myTrainer = await Trainer.findOne({ userId: req.user!._id });
            if (!myTrainer) return sendSuccess(res, { totalBookings: 0, activeBookings: 0, revenue: 0 });
            const [totalBookings, activeBookings, revenueAgg] = await Promise.all([
                TrainerBooking.countDocuments({ trainerId: myTrainer._id }),
                TrainerBooking.countDocuments({ trainerId: myTrainer._id, status: { $in: ['pending', 'confirmed'] } }),
                TrainerBooking.aggregate([
                    { $match: { trainerId: myTrainer._id, status: { $in: ['confirmed', 'completed'] } } },
                    { $group: { _id: null, total: { $sum: '$totalAmount' } } },
                ]),
            ]);
            return sendSuccess(res, { totalBookings, activeBookings, revenue: revenueAgg[0]?.total || 0 });
        }

        // ── User/Player: their booking stats ───────────────────────────
        if (role === 'User') {
            const [groundBookings, trainerBookings] = await Promise.all([
                GroundBooking.countDocuments({ userId: req.user!._id }),
                TrainerBooking.countDocuments({ userId: req.user!._id }),
            ]);
            return sendSuccess(res, { groundBookings, trainerBookings, totalBookings: groundBookings + trainerBookings });
        }

        // ── SuperAdmin / Support: global stats ────────────────────────────
        const [totalUsers, totalRooms, activeGroundBookings, activeTrainerBookings, revenueAgg, cancellations, totalBookings] = await Promise.all([
            User.countDocuments(),
            Room.countDocuments(),
            GroundBooking.countDocuments({ status: { $in: ['pending', 'confirmed'] } }),
            TrainerBooking.countDocuments({ status: { $in: ['pending', 'confirmed'] } }),
            Payment.aggregate([{ $group: { _id: null, total: { $sum: '$amount' } } }]),
            GroundBooking.countDocuments({ status: 'cancelled' }),
            GroundBooking.countDocuments(),
        ]);
        const revenue = revenueAgg[0]?.total || 0;
        const cancellationRate = totalBookings > 0 ? ((cancellations / totalBookings) * 100).toFixed(1) : '0';
        sendSuccess(res, {
            totalUsers, totalRooms,
            activeBookings: activeGroundBookings + activeTrainerBookings,
            revenue, cancellationRate: parseFloat(cancellationRate),
        });
    } catch (err) { next(err); }
});

// GET /api/dashboard/charts/bookings — last 30 days trend
router.get('/charts/bookings', authorize('SuperAdmin', 'Support'), async (_req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        const [groundTrend, trainerTrend] = await Promise.all([
            GroundBooking.aggregate([
                { $match: { createdAt: { $gte: thirtyDaysAgo } } },
                { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
                { $sort: { _id: 1 } },
            ]),
            TrainerBooking.aggregate([
                { $match: { createdAt: { $gte: thirtyDaysAgo } } },
                { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
                { $sort: { _id: 1 } },
            ]),
        ]);
        sendSuccess(res, { groundTrend, trainerTrend });
    } catch (err) { next(err); }
});

// GET /api/dashboard/charts/revenue — last 30 days revenue
router.get('/charts/revenue', authorize('SuperAdmin', 'Support'), async (_req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        const trend = await Payment.aggregate([
            { $match: { createdAt: { $gte: thirtyDaysAgo }, status: 'completed' } },
            { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, revenue: { $sum: '$amount' } } },
            { $sort: { _id: 1 } },
        ]);
        sendSuccess(res, trend);
    } catch (err) { next(err); }
});

// GET /api/dashboard/activity — recent activity feed
router.get('/activity', authorize('SuperAdmin', 'Support'), async (_req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const [latestRooms, latestGroundBookings, latestTrainerBookings, openTickets] = await Promise.all([
            Room.find().sort('-createdAt').limit(5).populate('createdBy', 'name'),
            GroundBooking.find().sort('-createdAt').limit(5).populate('groundId', 'name').populate('userId', 'name'),
            TrainerBooking.find().sort('-createdAt').limit(5).populate('trainerId').populate('userId', 'name'),
            DisputeTicket.find({ status: 'open' }).sort('-createdAt').limit(5).populate('createdBy', 'name'),
        ]);
        sendSuccess(res, { latestRooms, latestGroundBookings, latestTrainerBookings, openTickets });
    } catch (err) { next(err); }
});

export default router;
