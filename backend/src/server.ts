import app from './app';
import { connectDB } from './config/db';
import { env } from './config/env';

const start = async () => {
    await connectDB();
    app.listen(parseInt(env.PORT), () => {
        console.log(`🚀 Server running on http://localhost:${env.PORT}`);
        console.log(`📚 Swagger docs: http://localhost:${env.PORT}/api-docs`);
    });
};

start();
