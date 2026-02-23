import mongoose from 'mongoose';
import { Response } from 'express';

export interface PaginationOptions {
    page?: number;
    limit?: number;
    sort?: string;
}

export interface PaginatedResult<T> {
    data: T[];
    meta: { page: number; limit: number; total: number; totalPages: number; hasNext: boolean; hasPrev: boolean };
}

export const paginate = async <T>(
    model: mongoose.Model<T>,
    filter: Record<string, unknown>,
    options: PaginationOptions,
    populateFields?: string | string[]
): Promise<PaginatedResult<T>> => {
    const page = Math.max(1, options.page || 1);
    const limit = Math.min(100, Math.max(1, options.limit || 20));
    const sort = options.sort || '-createdAt';
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
        model.find(filter).sort(sort as string).skip(skip).limit(limit).populate(populateFields || []) as unknown as Promise<T[]>,
        model.countDocuments(filter),
    ]);

    return {
        data,
        meta: { page, limit, total, totalPages: Math.ceil(total / limit), hasNext: page * limit < total, hasPrev: page > 1 },
    };
};

export const sendSuccess = (res: Response, data: unknown, meta?: unknown, statusCode = 200): void => {
    res.status(statusCode).json({ success: true, data, ...(meta ? { meta } : {}) });
};
