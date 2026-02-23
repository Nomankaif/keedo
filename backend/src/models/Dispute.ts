import mongoose, { Schema, Document } from 'mongoose';

export type TicketStatus = 'open' | 'inProgress' | 'resolved' | 'closed';

export interface IDisputeTicket extends Document {
    createdBy: mongoose.Types.ObjectId;
    assignedTo?: mongoose.Types.ObjectId;
    bookingId?: mongoose.Types.ObjectId;
    bookingType?: 'ground' | 'trainer';
    title: string;
    description: string;
    status: TicketStatus;
    priority: 'low' | 'medium' | 'high';
    notes: { content: string; by: mongoose.Types.ObjectId; at: Date }[];
    resolutionAction?: string;
    refundInitiated: boolean;
    refundAmount?: number;
    resolvedAt?: Date;
    createdAt: Date;
    updatedAt: Date;
}

const DisputeTicketSchema = new Schema<IDisputeTicket>(
    {
        createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        assignedTo: { type: Schema.Types.ObjectId, ref: 'User' },
        bookingId: { type: Schema.Types.ObjectId },
        bookingType: { type: String, enum: ['ground', 'trainer'] },
        title: { type: String, required: true },
        description: { type: String, required: true },
        status: { type: String, enum: ['open', 'inProgress', 'resolved', 'closed'], default: 'open' },
        priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
        notes: [{ content: { type: String, required: true }, by: { type: Schema.Types.ObjectId, ref: 'User', required: true }, at: { type: Date, default: Date.now } }],
        resolutionAction: { type: String },
        refundInitiated: { type: Boolean, default: false },
        refundAmount: { type: Number },
        resolvedAt: { type: Date },
    },
    { timestamps: true }
);

DisputeTicketSchema.index({ status: 1 });
DisputeTicketSchema.index({ createdBy: 1 });
DisputeTicketSchema.index({ bookingId: 1 });
DisputeTicketSchema.index({ priority: 1 });
DisputeTicketSchema.index({ createdAt: -1 });

export const DisputeTicket = mongoose.model<IDisputeTicket>('DisputeTicket', DisputeTicketSchema);

export interface IReview extends Document {
    targetId: mongoose.Types.ObjectId;
    targetType: 'ground' | 'trainer';
    userId: mongoose.Types.ObjectId;
    rating: number;
    comment?: string;
    isApproved: boolean;
    createdAt: Date;
}

const ReviewSchema = new Schema<IReview>(
    {
        targetId: { type: Schema.Types.ObjectId, required: true },
        targetType: { type: String, enum: ['ground', 'trainer'], required: true },
        userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        rating: { type: Number, required: true, min: 1, max: 5 },
        comment: { type: String },
        isApproved: { type: Boolean, default: false },
    },
    { timestamps: true }
);

ReviewSchema.index({ targetId: 1, targetType: 1 });
ReviewSchema.index({ userId: 1 });

export const Review = mongoose.model<IReview>('Review', ReviewSchema);

export interface IAuditLog extends Document {
    actorId: mongoose.Types.ObjectId;
    action: string;
    targetModel: string;
    targetId: mongoose.Types.ObjectId;
    changes?: Record<string, unknown>;
    ip?: string;
    createdAt: Date;
}

const AuditLogSchema = new Schema<IAuditLog>(
    {
        actorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        action: { type: String, required: true },
        targetModel: { type: String, required: true },
        targetId: { type: Schema.Types.ObjectId, required: true },
        changes: { type: Schema.Types.Mixed },
        ip: { type: String },
    },
    { timestamps: true }
);

AuditLogSchema.index({ actorId: 1 });
AuditLogSchema.index({ targetModel: 1, targetId: 1 });
AuditLogSchema.index({ createdAt: -1 });

export const AuditLog = mongoose.model<IAuditLog>('AuditLog', AuditLogSchema);
