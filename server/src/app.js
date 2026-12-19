import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import session from 'express-session';
import { rateLimit } from 'express-rate-limit';
import authRoutes from './routes/auth.routes.js';
import internshipsRoutes from './routes/internships.routes.js';
import applicationsRoutes from './routes/applications.routes.js';
import { getSessionCookieOptions, SESSION_COOKIE_NAME } from './utils/cookies.js';

function parseAllowedOrigins() {
  const raw = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
  return raw
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

export function createApp({ sessionStore } = {}) {
  const app = express();
  const isProd = process.env.NODE_ENV === 'production';
  const isTest = process.env.NODE_ENV === 'test';
  const allowedOrigins = parseAllowedOrigins();

  if (isProd) {
    app.set('trust proxy', 1);
  }

  app.use(helmet());
  app.use(
    cors((req, callback) => {
      const origin = req.headers.origin;
      if (!origin) {
        return callback(null, { origin: true, credentials: true });
      }
      const normalized = origin.replace(/\/+$/, '');
      let sameHost = false;
      try {
        sameHost = new URL(origin).host === req.headers.host;
      } catch {
        sameHost = false;
      }
      if (sameHost || allowedOrigins.includes(normalized)) {
        return callback(null, { origin: true, credentials: true });
      }
      return callback(new Error(`Origin ${origin} is not allowed by CORS`));
    })
  );
  app.use(express.json({ limit: '100kb' }));

  const sessionSecret = process.env.SESSION_SECRET || (isProd ? '' : 'dev_session_secret_change_me');
  if (isProd && !sessionSecret) {
    throw new Error('SESSION_SECRET environment variable must be set in production.');
  }

  const sessionConfig = {
    name: SESSION_COOKIE_NAME,
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: getSessionCookieOptions(),
  };

  if (sessionStore) {
    sessionConfig.store = sessionStore;
  }

  app.use(session(sessionConfig));

  if (!isTest) {
    const authLimiter = rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 100,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: 'Too many authentication requests. Please try again later.' },
    });
    app.use('/api/auth', authLimiter);
  }

  app.get('/api/health', (req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'internhub-api',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api', (req, res) => {
    res.status(200).json({
      name: 'InternHub REST API',
      version: '1.0.0',
      endpoints: [
        'GET    /api/health',
        'POST   /api/auth/register',
        'POST   /api/auth/login',
        'POST   /api/auth/logout',
        'GET    /api/auth/me',
        'PATCH  /api/auth/me',
        'GET    /api/internships?q=&type=&eligibleOnly=&sort=',
        'GET    /api/internships/summary',
        'GET    /api/internships/:id',
        'POST   /api/internships (org, admin)',
        'PUT    /api/internships/:id (owner, admin)',
        'DELETE /api/internships/:id (owner, admin)',
        'POST   /api/applications (student)',
        'GET    /api/applications/mine?status= (auth)',
        'PATCH  /api/applications/:id/status (owner org, admin)',
        'DELETE /api/applications/:id (student owner)',
      ],
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/internships', internshipsRoutes);
  app.use('/api/applications', applicationsRoutes);

  app.use((req, res) => {
    res.status(404).json({ error: `Route ${req.method} ${req.originalUrl} not found.` });
  });

  app.use((err, req, res, _next) => {
    if (err?.type === 'entity.parse.failed' || err instanceof SyntaxError) {
      return res.status(400).json({ error: 'Invalid JSON payload.' });
    }
    if (err?.message?.includes('not allowed by CORS')) {
      return res.status(403).json({ error: 'CORS origin denied.' });
    }
    if (err?.name === 'CastError') {
      return res.status(400).json({ error: 'Invalid identifier format.' });
    }
    if (err?.name === 'ValidationError') {
      return res.status(422).json({ error: err.message });
    }
    if (err?.code === 11000) {
      return res.status(409).json({ error: 'Duplicate record already exists.' });
    }

    console.error('[API Error]', err);
    return res.status(500).json({
      error: isProd ? 'Internal server error.' : err.message || 'Internal server error.',
    });
  });

  return app;
}

const defaultApp = createApp();
export default defaultApp;
