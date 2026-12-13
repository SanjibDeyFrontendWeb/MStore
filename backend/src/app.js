import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { notFound, errorHandler } from './middleware/error.js';
import { ApiError } from './utils/ApiError.js';
import {
  authRouter, categoryRouter, productRouter, stockRouter, orderRouter, userRouter, dashboardRouter,
  contactRouter, newsletterRouter, customerRouter, customersAdminRouter, pincodeRouter,
} from './routes/index.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1); // Render / Railway sit behind a proxy — needed for correct rate-limit IPs

  app.use(helmet());

  // CORS: explicit allow-list (never "*" together with credentials)
  const allowed = env.clientUrls;
  app.use(
    cors({
      origin(origin, cb) {
        if (!origin) return cb(null, true); // Postman / curl / server-to-server
        if (allowed.includes(origin.replace(/\/$/, ''))) return cb(null, true);
        return cb(new ApiError(403, `Origin ${origin} is not allowed by CORS`));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      exposedHeaders: ['Content-Disposition'], // lets the browser read the invoice filename
    })
  );

  app.use(express.json({ limit: '1mb' }));
  if (env.nodeEnv !== 'test') app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));

  app.get('/', (_req, res) => res.json({ success: true, name: 'MStore API', docs: '/api/health' }));
  app.get('/api/health', (_req, res) => res.json({ success: true, status: 'ok', uptime: process.uptime(), time: new Date().toISOString() }));

  app.use('/api', apiLimiter);
  app.use('/api/auth', authRouter);
  app.use('/api/categories', categoryRouter);
  app.use('/api/products', productRouter);
  app.use('/api/stock-movements', stockRouter);
  app.use('/api/orders', orderRouter);
  app.use('/api/users', userRouter);
  app.use('/api/dashboard', dashboardRouter);
  app.use('/api/contact', contactRouter);
  app.use('/api/newsletter', newsletterRouter);
  app.use('/api/customer', customerRouter);
  app.use('/api/customers', customersAdminRouter);
  app.use('/api/pincode', pincodeRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
