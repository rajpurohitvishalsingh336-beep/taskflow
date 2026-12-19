import 'dotenv/config';
import mongoose from 'mongoose';
import { createApp } from './app.js';
import { connectDB } from './config/db.js';

const PORT = Number(process.env.PORT) || 5000;
const app = createApp();

async function startServer() {
  try {
    await connectDB(process.env.MONGODB_URI);
  } catch (error) {
    console.error(`[Startup] MongoDB initial connection failed: ${error.message}`);
    console.warn('[Startup] Server starting in degraded mode; API routes will return 503 until MongoDB connects.');
  }

  const server = app.listen(PORT, () => {
    console.log(`[TaskFlow API] Listening on http://localhost:${PORT}`);
  });

  const shutdown = async (signal) => {
    console.log(`\n[Shutdown] Received ${signal}, closing server...`);
    server.close(async () => {
      await mongoose.connection.close();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer();
