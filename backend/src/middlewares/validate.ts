import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';

export const validate =
    (schema: ZodSchema, source: 'body' | 'query' | 'params' = 'body') =>
        (req: Request, res: Response, next: NextFunction): void => {
            try {
                const parsed = schema.parse(req[source]);
                req[source] = parsed;
                next();
            } catch (err) {
                if (err instanceof ZodError) {
                    res.status(422).json({
                        success: false,
                        error: {
                            code: 'VALIDATION_ERROR',
                            message: 'Validation failed',
                            details: err.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
                        },
                    });
                    return;
                }
                next(err);
            }
        };
