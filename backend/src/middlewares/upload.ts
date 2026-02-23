import multer from 'multer';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { env } from '../config/env';
import fs from 'fs';

export interface StorageService {
    getUrl(filename: string): string;
    delete(filename: string): Promise<void>;
}

const localStorageService: StorageService = {
    getUrl: (filename: string) => `/uploads/${filename}`,
    delete: async (filename: string) => {
        const filepath = path.join(env.UPLOAD_DIR, filename);
        if (fs.existsSync(filepath)) fs.unlinkSync(filepath);
    },
};

export const storageService = localStorageService;

const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
        const dir = path.resolve(env.UPLOAD_DIR);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        cb(null, dir);
    },
    filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname);
        cb(null, `${uuidv4()}${ext}`);
    },
});

const fileFilter = (_req: Express.Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Only images (JPEG, PNG, WebP) and PDFs are allowed'));
};

export const upload = multer({ storage, fileFilter, limits: { fileSize: parseInt(env.MAX_FILE_SIZE) } });
