import mongoose, { Schema, Document } from 'mongoose';

export type GroundStatus = 'pending' | 'active' | 'suspended';

export interface IGround extends Document {
    ownerId: mongoose.Types.ObjectId;
    name: string;
    address: string;
    city: string;
    mapLink?: string;
    sports: string[];
    amenities: string[];
    images: string[];
    status: GroundStatus;
    description?: string;
    createdAt: Date;
    updatedAt: Date;
}

const GroundSchema = new Schema<IGround>(
    {
        ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        name: { type: String, required: true, trim: true },
        address: { type: String, required: true },
        city: { type: String, required: true },
        mapLink: { type: String },
        sports: [{ type: String }],
        amenities: [{ type: String }],
        images: [{ type: String }],
        status: { type: String, enum: ['pending', 'active', 'suspended'], default: 'pending' },
        description: { type: String },
    },
    { timestamps: true }
);

GroundSchema.index({ city: 1 });
GroundSchema.index({ sports: 1 });
GroundSchema.index({ status: 1 });
GroundSchema.index({ ownerId: 1 });
GroundSchema.index({ name: 'text', city: 'text' });

export const Ground = mongoose.model<IGround>('Ground', GroundSchema);

export interface IGroundSlot extends Document {
    groundId: mongoose.Types.ObjectId;
    date: string;
    startTime: string;
    endTime: string;
    price: number;
    isBooked: boolean;
    isBlocked: boolean;
    createdAt: Date;
}

const GroundSlotSchema = new Schema<IGroundSlot>(
    {
        groundId: { type: Schema.Types.ObjectId, ref: 'Ground', required: true },
        date: { type: String, required: true },
        startTime: { type: String, required: true },
        endTime: { type: String, required: true },
        price: { type: Number, required: true, min: 0 },
        isBooked: { type: Boolean, default: false },
        isBlocked: { type: Boolean, default: false },
    },
    { timestamps: true }
);

GroundSlotSchema.index({ groundId: 1, date: 1, startTime: 1 }, { unique: true });
GroundSlotSchema.index({ date: 1 });
GroundSlotSchema.index({ isBooked: 1 });

export const GroundSlot = mongoose.model<IGroundSlot>('GroundSlot', GroundSlotSchema);

export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'refunded';

export interface IGroundBooking extends Document {
    groundId: mongoose.Types.ObjectId;
    slotId: mongoose.Types.ObjectId;
    userId: mongoose.Types.ObjectId;
    status: BookingStatus;
    totalAmount: number;
    paymentId?: mongoose.Types.ObjectId;
    notes?: string;
    cancelledAt?: Date;
    cancelReason?: string;
    timeline: { action: string; at: Date; by?: mongoose.Types.ObjectId }[];
    createdAt: Date;
    updatedAt: Date;
}

const GroundBookingSchema = new Schema<IGroundBooking>(
    {
        groundId: { type: Schema.Types.ObjectId, ref: 'Ground', required: true },
        slotId: { type: Schema.Types.ObjectId, ref: 'GroundSlot', required: true },
        userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        status: {
            type: String,
            enum: ['pending', 'confirmed', 'completed', 'cancelled', 'refunded'],
            default: 'pending',
        },
        totalAmount: { type: Number, required: true },
        paymentId: { type: Schema.Types.ObjectId, ref: 'Payment' },
        notes: { type: String },
        cancelledAt: { type: Date },
        cancelReason: { type: String },
        timeline: [
            {
                action: { type: String, required: true },
                at: { type: Date, default: Date.now },
                by: { type: Schema.Types.ObjectId, ref: 'User' },
            },
        ],
    },
    { timestamps: true }
);

GroundBookingSchema.index({ groundId: 1 });
GroundBookingSchema.index({ userId: 1 });
GroundBookingSchema.index({ status: 1 });
GroundBookingSchema.index({ slotId: 1 });
GroundBookingSchema.index({ createdAt: -1 });

export const GroundBooking = mongoose.model<IGroundBooking>('GroundBooking', GroundBookingSchema);
