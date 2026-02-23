import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { connectDB } from './config/db';
import { User } from './models/User';
import { Ground, GroundSlot } from './models/Ground';
import { Trainer, TrainerAvailability } from './models/Trainer';
import { Room, RoomMember } from './models/Room';
import { Payment, Payout, CommissionSettings } from './models/Payment';
import { DisputeTicket } from './models/Dispute';

const seed = async () => {
    await connectDB();
    await mongoose.connection.dropDatabase();
    console.log('🗑️  Dropped existing database');

    const passwordHash = await bcrypt.hash('Admin@123', 12);

    const [superAdmin, support, groundOwner1, trainerUser, regularUser] = await User.create([
        { name: 'Super Admin', email: 'superadmin@sports.com', passwordHash, role: 'SuperAdmin', status: 'active', city: 'Mumbai' },
        { name: 'Support Agent', email: 'support@sports.com', passwordHash, role: 'Support', status: 'active', city: 'Delhi' },
        { name: 'Ground Owner One', email: 'groundowner@sports.com', passwordHash, role: 'GroundOwner', status: 'active', city: 'Bangalore' },
        { name: 'Trainer Pro', email: 'trainer@sports.com', passwordHash, role: 'Trainer', status: 'active', city: 'Hyderabad' },
        { name: 'Regular User', email: 'user@sports.com', passwordHash, role: 'User', status: 'active', city: 'Chennai' },
    ]);
    console.log('✅ Users created');

    const [ground1, ground2] = await Ground.create([
        {
            ownerId: groundOwner1._id, name: 'Champions Arena', address: '12 MG Road, Bangalore',
            city: 'Bangalore', mapLink: 'https://maps.google.com', sports: ['football', 'cricket'],
            amenities: ['Parking', 'Floodlights', 'Changing Rooms'], images: [], status: 'active',
            description: 'Premium multi-sport arena with floodlights',
        },
        {
            ownerId: groundOwner1._id, name: 'Ace Badminton Club', address: '45 Koramangala, Bangalore',
            city: 'Bangalore', mapLink: 'https://maps.google.com', sports: ['badminton'],
            amenities: ['AC', 'Cafeteria'], images: [], status: 'active',
            description: 'Premium indoor badminton courts',
        },
    ]);
    console.log('✅ Grounds created');

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dateStr = tomorrow.toISOString().split('T')[0];

    await GroundSlot.create([
        { groundId: ground1._id, date: dateStr, startTime: '06:00', endTime: '07:00', price: 500 },
        { groundId: ground1._id, date: dateStr, startTime: '07:00', endTime: '08:00', price: 500 },
        { groundId: ground1._id, date: dateStr, startTime: '18:00', endTime: '19:00', price: 700 },
        { groundId: ground2._id, date: dateStr, startTime: '08:00', endTime: '09:00', price: 300 },
        { groundId: ground2._id, date: dateStr, startTime: '09:00', endTime: '10:00', price: 300 },
    ]);
    console.log('✅ Ground slots created');

    const trainer = await Trainer.create({
        userId: trainerUser._id,
        bio: 'Certified fitness trainer with 5+ years of experience in football and cricket conditioning.',
        specialties: ['Football Conditioning', 'Cricket Fitness', 'Strength Training'],
        certDocs: [], hourlyRate: 800, sessionDuration: 60,
        serviceAreas: ['Hyderabad', 'Bangalore'], status: 'active',
        payoutPrefs: { method: 'bank_transfer', accountDetails: 'XXXX-XXXX' },
    });
    console.log('✅ Trainer created');

    await TrainerAvailability.create([
        { trainerId: trainer._id, date: dateStr, startTime: '06:00', endTime: '07:00' },
        { trainerId: trainer._id, date: dateStr, startTime: '07:00', endTime: '08:00' },
        { trainerId: trainer._id, date: dateStr, startTime: '17:00', endTime: '18:00' },
    ]);
    console.log('✅ Trainer availability created');

    const room = await Room.create({
        createdBy: regularUser._id, sport: 'football', city: 'Bangalore',
        description: 'Looking for 4 more players for a friendly 7-a-side match!',
        maxPlayers: 7, currentPlayers: 3, status: 'open',
        proposedTimes: [{ dateTime: tomorrow, proposedBy: regularUser._id, votes: [regularUser._id] }],
    });
    await RoomMember.create({ roomId: room._id, userId: regularUser._id });
    console.log('✅ Room created');

    await CommissionSettings.create({ globalRate: 10, partnerOverrides: [], updatedBy: superAdmin._id });

    const bookingId = new mongoose.Types.ObjectId();
    await Payment.create({
        bookingId, bookingType: 'ground', userId: regularUser._id, amount: 500, status: 'completed',
        gatewayRef: 'MOCK-SEED-001', commissionRate: 10, commissionAmount: 50, netAmount: 450,
    });

    const periodStart = new Date();
    periodStart.setDate(1);
    await Payout.create({
        partnerId: ground1._id, partnerType: 'ground', amount: 4500,
        status: 'pending', periodStart, periodEnd: new Date(),
    });
    console.log('✅ Payments and payouts created');

    await DisputeTicket.create({
        createdBy: support._id, assignedTo: support._id, bookingId, bookingType: 'ground',
        title: 'Ground not available at booked time',
        description: 'User reports the ground was locked when they arrived. Requesting investigation and refund.',
        status: 'open', priority: 'high', notes: [], refundInitiated: false,
    });
    console.log('✅ Dispute ticket created');

    console.log('\n🎉 Seed complete!');
    console.log('─────────────────────────────────────');
    console.log('🔑 Login credentials (password: Admin@123):');
    console.log('  SuperAdmin:   superadmin@sports.com');
    console.log('  Support:      support@sports.com');
    console.log('  GroundOwner:  groundowner@sports.com');
    console.log('  Trainer:      trainer@sports.com');
    console.log('  User:         user@sports.com');
    console.log('─────────────────────────────────────');

    process.exit(0);
};

seed().catch((err) => { console.error('❌ Seed failed:', err); process.exit(1); });
