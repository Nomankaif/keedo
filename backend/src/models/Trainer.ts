import mongoose, { Schema, Document } from 'mongoose';
import { BookingStatus } from './Ground';

export type TrainerStatus = 'pending' | 'active' | 'suspended';

export interface ITrainer extends Document {
    userId: mongoose.Types.ObjectId;
    bio: string;
    specialties: string[];
    certDocs: string[];
    hourlyRate: number;
    sessionDuration: number;
    serviceAreas: string[];
    status: TrainerStatus;
    payoutPrefs: { method?: string; accountDetails?: string };
    createdAt: Date;
    updatedAt: Date;
}

const TrainerSchema = new Schema<ITrainer>(
    {
        userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
        bio: { type: String, required: true },
        specialties: [{ type: String }],
        certDocs: [{ type: String }],
        hourlyRate: { type: Number, required: true, min: 0 },
        sessionDuration: { type: Number, default: 60 },
        serviceAreas: [{ type: String }],
        status: { type: String, enum: ['pending', 'active', 'suspended'], default: 'pending' },
        payoutPrefs: { method: { type: String }, accountDetails: { type: String } },
    },
    { timestamps: true }
);

TrainerSchema.index({ userId: 1 }, { unique: true });
TrainerSchema.index({ serviceAreas: 1 });
TrainerSchema.index({ status: 1 });
TrainerSchema.index({ specialties: 1 });

export const Trainer = mongoose.model<ITrainer>('Trainer', TrainerSchema);

export interface ITrainerAvailability extends Document {
    trainerId: mongoose.Types.ObjectId;
    date: string;
    startTime: string;
    endTime: string;
    isBooked: boolean;
    createdAt: Date;
}

const TrainerAvailabilitySchema = new Schema<ITrainerAvailability>(
    {
        trainerId: { type: Schema.Types.ObjectId, ref: 'Trainer', required: true },
        date: { type: String, required: true },
        startTime: { type: String, required: true },
        endTime: { type: String, required: true },
        isBooked: { type: Boolean, default: false },
    },
    { timestamps: true }
);

TrainerAvailabilitySchema.index({ trainerId: 1, date: 1, startTime: 1 }, { unique: true });
TrainerAvailabilitySchema.index({ date: 1 });

export const TrainerAvailability = mongoose.model<ITrainerAvailability>('TrainerAvailability', TrainerAvailabilitySchema);

export interface ITrainerBooking extends Document {
    trainerId: mongoose.Types.ObjectId;
    availabilityId: mongoose.Types.ObjectId;
    userId: mongoose.Types.ObjectId;
    date: string;
    startTime: string;
    endTime: string;
    status: BookingStatus;
    totalAmount: number;
    paymentId?: mongoose.Types.ObjectId;
    notes?: string;
    cancelReason?: string;
    cancelledAt?: Date;
    timeline: { action: string; at: Date; by?: mongoose.Types.ObjectId }[];
    createdAt: Date;
    updatedAt: Date;
}

const TrainerBookingSchema = new Schema<ITrainerBooking>(
    {
        trainerId: { type: Schema.Types.ObjectId, ref: 'Trainer', required: true },
        availabilityId: { type: Schema.Types.ObjectId, ref: 'TrainerAvailability', required: true },
        userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        date: { type: String, required: true },
        startTime: { type: String, required: true },
        endTime: { type: String, required: true },
        status: { type: String, enum: ['pending', 'confirmed', 'completed', 'cancelled', 'refunded'], default: 'pending' },
        totalAmount: { type: Number, required: true },
        paymentId: { type: Schema.Types.ObjectId, ref: 'Payment' },
        notes: { type: String },
        cancelReason: { type: String },
        cancelledAt: { type: Date },
        timeline: [{ action: { type: String, required: true }, at: { type: Date, default: Date.now }, by: { type: Schema.Types.ObjectId, ref: 'User' } }],
    },
    { timestamps: true }
);

TrainerBookingSchema.index({ trainerId: 1 });
TrainerBookingSchema.index({ userId: 1 });
TrainerBookingSchema.index({ status: 1 });
TrainerBookingSchema.index({ date: 1 });
TrainerBookingSchema.index({ createdAt: -1 });

export const TrainerBooking = mongoose.model<ITrainerBooking>('TrainerBooking', TrainerBookingSchema);
