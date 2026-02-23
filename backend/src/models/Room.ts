import mongoose, { Schema, Document } from 'mongoose';

export type RoomStatus = 'open' | 'full' | 'finalized' | 'cancelled' | 'completed';

export interface IProposedTime {
    dateTime: Date;
    proposedBy: mongoose.Types.ObjectId;
    votes: mongoose.Types.ObjectId[];
}

export interface IRoom extends Document {
    createdBy: mongoose.Types.ObjectId;
    sport: string;
    city: string;
    description?: string;
    maxPlayers: number;
    currentPlayers: number;
    status: RoomStatus;
    proposedTimes: IProposedTime[];
    finalizedTime?: Date;
    finalizedLocation?: string;
    linkedGround?: {
        groundId: mongoose.Types.ObjectId;
        groundName: string;
        slotId: mongoose.Types.ObjectId;
        date: string;
        startTime: string;
        endTime: string;
    };
    isFlagged: boolean;
    flagReason?: string;
    createdAt: Date;
    updatedAt: Date;
}

const RoomSchema = new Schema<IRoom>(
    {
        createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        sport: { type: String, required: true },
        city: { type: String, required: true },
        description: { type: String },
        maxPlayers: { type: Number, required: true, min: 2 },
        currentPlayers: { type: Number, default: 1 },
        status: {
            type: String,
            enum: ['open', 'full', 'finalized', 'cancelled', 'completed'],
            default: 'open',
        },
        proposedTimes: [
            {
                dateTime: { type: Date, required: true },
                proposedBy: { type: Schema.Types.ObjectId, ref: 'User' },
                votes: [{ type: Schema.Types.ObjectId, ref: 'User' }],
            },
        ],
        finalizedTime: { type: Date },
        finalizedLocation: { type: String },
        linkedGround: {
            groundId: { type: Schema.Types.ObjectId, ref: 'Ground' },
            groundName: { type: String },
            slotId: { type: Schema.Types.ObjectId, ref: 'GroundSlot' },
            date: { type: String },
            startTime: { type: String },
            endTime: { type: String },
        },
        isFlagged: { type: Boolean, default: false },
        flagReason: { type: String },
    },
    { timestamps: true }
);

RoomSchema.index({ sport: 1 });
RoomSchema.index({ city: 1 });
RoomSchema.index({ status: 1 });
RoomSchema.index({ createdBy: 1 });
RoomSchema.index({ createdAt: -1 });

export const Room = mongoose.model<IRoom>('Room', RoomSchema);

export interface IRoomMember extends Document {
    roomId: mongoose.Types.ObjectId;
    userId: mongoose.Types.ObjectId;
    joinedAt: Date;
}

const RoomMemberSchema = new Schema<IRoomMember>({
    roomId: { type: Schema.Types.ObjectId, ref: 'Room', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    joinedAt: { type: Date, default: Date.now },
});

RoomMemberSchema.index({ roomId: 1, userId: 1 }, { unique: true });

export const RoomMember = mongoose.model<IRoomMember>('RoomMember', RoomMemberSchema);
