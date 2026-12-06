import { pino } from 'pino';
import { createApp } from './app';
import { loadConfig } from './config';
import { createStore, seedIfEmpty } from './store';

async function main(): Promise<void> {
  const config = loadConfig();
  const logger = pino({ level: config.logLevel });
  const store = await createStore(config.mongoUri);
  logger.info({ store: store.kind }, 'store ready');

  if (config.seedOnEmpty && (await seedIfEmpty(store))) {
    logger.info('store was empty — seeded demo data (demo@demo.com / agent@demo.com, password demo1234)');
  }

  const app = createApp(store, { config, logger });
  const server = app.listen(config.port, () => {
    logger.info(`Aqar API listening on http://localhost:${config.port}/api`);
  });

  const shutdown = (signal: string) => {
    logger.info({ signal }, 'shutting down');
    server.close(() => {
      void store.close().finally(() => process.exit(0));
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err: unknown) => {
  console.error('[aqar] failed to start:', err instanceof Error ? err.message : err);
  process.exit(1);
});
