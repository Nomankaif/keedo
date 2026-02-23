import mongoose, { Schema, Document } from 'mongoose';

export type PaymentStatus = 'pending' | 'completed' | 'failed' | 'refunded';
export type PayoutStatus = 'pending' | 'processing' | 'paid';

export interface IPayment extends Document {
    bookingId: mongoose.Types.ObjectId;
    bookingType: 'ground' | 'trainer';
    userId: mongoose.Types.ObjectId;
    amount: number;
    status: PaymentStatus;
    gatewayRef?: string;
    commissionRate: number;
    commissionAmount: number;
    netAmount: number;
    createdAt: Date;
    updatedAt: Date;
}

const PaymentSchema = new Schema<IPayment>(
    {
        bookingId: { type: Schema.Types.ObjectId, required: true },
        bookingType: { type: String, enum: ['ground', 'trainer'], required: true },
        userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        amount: { type: Number, required: true },
        status: { type: String, enum: ['pending', 'completed', 'failed', 'refunded'], default: 'pending' },
        gatewayRef: { type: String },
        commissionRate: { type: Number, default: 10 },
        commissionAmount: { type: Number, default: 0 },
        netAmount: { type: Number, default: 0 },
    },
    { timestamps: true }
);

PaymentSchema.index({ bookingId: 1 });
PaymentSchema.index({ userId: 1 });
PaymentSchema.index({ status: 1 });
PaymentSchema.index({ createdAt: -1 });

export const Payment = mongoose.model<IPayment>('Payment', PaymentSchema);

export interface IPayout extends Document {
    partnerId: mongoose.Types.ObjectId;
    partnerType: 'ground' | 'trainer';
    amount: number;
    status: PayoutStatus;
    periodStart: Date;
    periodEnd: Date;
    processedAt?: Date;
    paidAt?: Date;
    notes?: string;
    createdAt: Date;
    updatedAt: Date;
}

const PayoutSchema = new Schema<IPayout>(
    {
        partnerId: { type: Schema.Types.ObjectId, required: true },
        partnerType: { type: String, enum: ['ground', 'trainer'], required: true },
        amount: { type: Number, required: true },
        status: { type: String, enum: ['pending', 'processing', 'paid'], default: 'pending' },
        periodStart: { type: Date, required: true },
        periodEnd: { type: Date, required: true },
        processedAt: { type: Date },
        paidAt: { type: Date },
        notes: { type: String },
    },
    { timestamps: true }
);

PayoutSchema.index({ partnerId: 1 });
PayoutSchema.index({ status: 1 });
PayoutSchema.index({ createdAt: -1 });

export const Payout = mongoose.model<IPayout>('Payout', PayoutSchema);

export interface ICommissionSettings extends Document {
    globalRate: number;
    partnerOverrides: { partnerId: mongoose.Types.ObjectId; rate: number }[];
    updatedBy: mongoose.Types.ObjectId;
    updatedAt: Date;
}

const CommissionSettingsSchema = new Schema<ICommissionSettings>(
    {
        globalRate: { type: Number, default: 10 },
        partnerOverrides: [{ partnerId: { type: Schema.Types.ObjectId, required: true }, rate: { type: Number, required: true } }],
        updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    },
    { timestamps: true }
);

export const CommissionSettings = mongoose.model<ICommissionSettings>('CommissionSettings', CommissionSettingsSchema);
