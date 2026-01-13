import postgres, { type Sql } from 'postgres';
import { env } from '@/config/env';
import { logger } from '@/shared/logger/logger';
import { databaseConnectionPool } from '@/shared/metrics/metrics';

let db: Sql | null = null;

export function initDatabase(): Sql {
  if (db) {
    return db;
  }

  db = postgres(env.DATABASE_URL, {
    max: 10,
    idle_timeout: 20,
    connect_timeout: 10,
    onnotice: (notice) => {
      logger.debug({ notice }, 'PostgreSQL notice');
    },
    debug: (connection, query, parameters) => {
      if (env.NODE_ENV === 'development') {
        logger.debug({ connection, query, parameters }, 'PostgreSQL query');
      }
    },
    transform: {
      column: {
        to: postgres.toCamel,
        from: postgres.fromCamel,
      },
    },
  });

  setInterval(() => {
    const stats = db?.options;
    if (stats) {
      databaseConnectionPool.set({ status: 'max' }, stats.max || 0);
    }
  }, 15000);

  logger.info('Database connection initialized');

  return db;
}

export function getDatabase(): Sql {
  if (!db) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }
  return db;
}

export async function closeDatabase(): Promise<void> {
  if (db) {
    await db.end();
    db = null;
    logger.info('Database connection closed');
  }
}