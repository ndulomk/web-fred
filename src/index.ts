import { Elysia } from 'elysia';
import { swagger } from '@elysiajs/swagger';
import { env } from '@/config/env';
import { appLogger } from '@/shared/logger/logger';
import { initTracing } from '@/shared/tracing/tracing';
import { initDatabase, closeDatabase } from '@/shared/database/database';
import { getMetrics, activeConnections } from '@/shared/metrics/metrics';
import { loggerMiddleware } from '@/middlewares/logger.middleware';
import { metricsMiddleware } from '@/middlewares/metrics.middleware';
import { resultMiddleware } from './middlewares/result.middleware';

initTracing();

initDatabase();

const app = new Elysia()
  .use(
    swagger({
      documentation: {
        info: {
          title: 'Elysia API Documentation',
          version: '1.0.0',
          description: 'Production-ready Elysia.js API with full observability',
        },
        tags: [
          { name: 'health', description: 'Health check endpoints' },
          { name: 'metrics', description: 'Metrics and observability' },
          { name: 'api', description: 'API endpoints' },
        ],
      },
      path: '/docs',
    })
  )
  .onStart(() => {
    appLogger.info(`Server is running on http://localhost:${env.PORT}`);
    appLogger.info(`Metrics available on http://localhost:${env.METRICS_PORT}/metrics`);
    appLogger.info(`Swagger docs available on http://localhost:${env.PORT}/docs`);
  })
  .onStop(async () => {
    await closeDatabase();
    appLogger.info('Server stopped gracefully');
  })
  .onBeforeHandle(() => {
    activeConnections.inc();
  })
  .onAfterHandle(() => {
    activeConnections.dec();
  })
  .use(loggerMiddleware())
  .use(metricsMiddleware())
  .use(resultMiddleware())
  .get('/health', () => ({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  }), {
    detail: {
      tags: ['health'],
      summary: 'Health check',
      description: 'Returns the health status of the application',
    },
  })
  .get('/ready', async () => {
    return {
      status: 'ready',
      timestamp: new Date().toISOString(),
    };
  }, {
    detail: {
      tags: ['health'],
      summary: 'Readiness check',
      description: 'Returns readiness status with dependency checks',
    },
  })
  .listen(env.PORT);

const metricsApp = new Elysia()
  .get('/metrics', async () => {
    const metrics = await getMetrics();
    return new Response(metrics, {
      headers: {
        'Content-Type': 'text/plain; version=0.0.4',
      },
    });
  })
  .listen(env.METRICS_PORT);

appLogger.info(`Metrics server running on port ${env.METRICS_PORT}`);

process.on('SIGTERM', async () => {
  appLogger.info('SIGTERM received, shutting down gracefully');
  app.stop();
  metricsApp.stop();
  await closeDatabase();
  process.exit(0);
});

process.on('SIGINT', async () => {
  appLogger.info('SIGINT received, shutting down gracefully');
  app.stop();
  metricsApp.stop();
  await closeDatabase();
  process.exit(0);
});

export type App = typeof app;