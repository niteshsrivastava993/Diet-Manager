import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { connectDB, getDatabaseStatus, closeDB } from './server/config/db';
import authRoutes from './server/routes/authRoutes';
import foodRoutes from './server/routes/foodRoutes';
import mealRoutes from './server/routes/mealRoutes';
import weightRoutes from './server/routes/weightRoutes';
import goalRoutes from './server/routes/goalRoutes';
import waterRoutes from './server/routes/waterRoutes';
import exerciseRoutes from './server/routes/exerciseRoutes';
import reportRoutes from './server/routes/reportRoutes';
import { FoodModel } from './server/models/Food';
import { errorHandler } from './server/middleware/errorHandler';
import { openBrowser } from './server/utils/openBrowser';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:3000';

  // Body parser middleware
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // CORS configuration for local MERN frontend development
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin) {
      if (
        origin === clientUrl ||
        clientUrl === '*' ||
        origin.startsWith('http://localhost:') ||
        origin.startsWith('http://127.0.0.1:')
      ) {
        res.setHeader('Access-Control-Allow-Origin', origin);
      } else {
        res.setHeader('Access-Control-Allow-Origin', clientUrl);
      }
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Credentials', 'true');

    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
    next();
  });

  // Connect Database (MongoDB or embedded offline fallback)
  await connectDB();

  // Ensure initial food catalog dataset is available
  await FoodModel.seedInitialFoods();

  // Health check endpoint with database connection status
  app.get('/api/health', (_req, res) => {
    const dbStatus = getDatabaseStatus();
    res.json({
      success: true,
      message: 'Diet Manager API is running',
      database: dbStatus.status,
      dbName: dbStatus.dbName,
      timestamp: new Date().toISOString(),
    });
  });

  // API Routes (FIRST)
  app.use('/api/auth', authRoutes);
  app.use('/api/foods', foodRoutes);
  app.use('/api/meals', mealRoutes);
  app.use('/api/weights', weightRoutes);
  app.use('/api/goals', goalRoutes);
  app.use('/api/water', waterRoutes);
  app.use('/api/exercises', exerciseRoutes);
  app.use('/api/reports', reportRoutes);

  // Centralized Error Handling Middleware (must be after routes)
  app.use(errorHandler);

  // Vite middleware for development vs static build in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const localUrl = `http://localhost:${PORT}`;
  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Diet Manager running at ${localUrl}`);
    openBrowser(localUrl);
  });

  // Graceful shutdown handling
  const shutdown = async () => {
    console.log('\n🛑 Gracefully shutting down Diet Manager server...');
    server.close(async () => {
      await closeDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
});
