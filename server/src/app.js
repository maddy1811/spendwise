import cors from 'cors';
import express from 'express';
import mongoose from 'mongoose';
import { CATEGORIES } from './constants/categories.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import expenseRoutes from './routes/expenseRoutes.js';

/**
 * Builds the Express app without starting a server or connecting to MongoDB,
 * so tests can import it and drive it with supertest.
 */
export function createApp() {
  const app = express();

  const origins = (process.env.CLIENT_ORIGIN || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  app.use(cors({ origin: origins.length ? origins : true }));
  app.use(express.json({ limit: '10kb' }));

  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    });
  });

  app.get('/api/categories', (req, res) => res.json(CATEGORIES));
  app.use('/api/expenses', expenseRoutes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
