import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { pino, type Logger } from 'pino';
import { pinoHttp } from 'pino-http';
import { loadConfig, type Config } from './config';
import { createTokenSigner, requireAuth } from './middleware/auth';
import { errorHandler, notFoundHandler } from './middleware/errors';
import { limiter } from './middleware/rate-limit';
import { authRoutes } from './routes/auth';
import { brokerageRoutes } from './routes/brokerage';
import type { Deps } from './routes/deps';
import { leadRoutes } from './routes/leads';
import { listingRoutes } from './routes/listings';
import { publicRoutes } from './routes/public';
import { statsRoutes } from './routes/stats';
import { userRoutes } from './routes/users';
import { viewingRoutes } from './routes/viewings';
import type { Store } from './store';

export interface AppOptions {
  config?: Config;
  logger?: Logger;
  /** Requests per window; defaults: auth 30 / 15 min, public 60 / min. */
  rateLimits?: { auth?: number; public?: number };
}

export function createApp(store: Store, options: AppOptions = {}): Express {
  const config = options.config ?? loadConfig();
  const logger = options.logger ?? pino({ level: config.logLevel });
  const tokens = createTokenSigner(config.jwtSecret, config.jwtExpiresIn);

  const deps: Deps = {
    store,
    tokens,
    auth: requireAuth(store, tokens),
    authLimiter: limiter(options.rateLimits?.auth ?? 30, 15 * 60_000),
    publicLimiter: limiter(options.rateLimits?.public ?? 60, 60_000),
  };

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(
    pinoHttp({
      logger,
      autoLogging: { ignore: (req) => req.url === '/api/health' },
      serializers: {
        req: (req: { id: unknown; method: string; url: string }) => ({ id: req.id, method: req.method, url: req.url }),
        res: (res: { statusCode: number }) => ({ statusCode: res.statusCode }),
      },
    }),
  );
  app.use(helmet());
  app.use(cors({ origin: config.corsOrigin, maxAge: 600 }));
  app.use(express.json({ limit: '100kb' }));

  const api = express.Router();
  api.get('/health', (_req, res) => {
    res.json({ ok: true });
  });
  api.use('/auth', authRoutes(deps));
  api.use('/brokerage', brokerageRoutes(deps));
  api.use('/users', userRoutes(deps));
  api.use('/listings', listingRoutes(deps));
  api.use('/public', publicRoutes(deps));
  api.use('/leads', leadRoutes(deps));
  api.use('/viewings', viewingRoutes(deps));
  api.use('/stats', statsRoutes(deps));

  app.use('/api', api);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
