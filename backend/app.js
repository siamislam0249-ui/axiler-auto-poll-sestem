import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { getCorsOptions } from './config/cors.js';
import { apiLimiter } from './middleware/rateLimiter.js';
import { errorHandler } from './middleware/error.js';
import authRoutes from './routes/auth.js';
import employeeRoutes from './routes/employees.js';
import pollRoutes from './routes/polls.js';
import publicPollRoutes from './routes/publicPolls.js';
import settingsRoutes from './routes/settings.js';

const app = express();

if (process.env.TRUST_PROXY) {
  app.set('trust proxy', Number(process.env.TRUST_PROXY) || 1);
}

app.use(helmet());
app.use(cors(getCorsOptions()));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use('/api', apiLimiter);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/polls', pollRoutes);
app.use('/api/public/polls', publicPollRoutes);
app.use('/api/settings', settingsRoutes);

app.use(errorHandler);

export default app;
