import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool, type PoolConfig } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

const getConnectionString = (): string | undefined => {
  const raw = process.env['DATABASE_URL']?.trim();
  if (!raw) return undefined;
  const unquoted =
    (raw.startsWith('"') && raw.endsWith('"')) || (raw.startsWith("'") && raw.endsWith("'"))
      ? raw.slice(1, -1).trim()
      : raw;
  return unquoted || undefined;
};

export const isDatabaseConfigured = (): boolean =>
  Boolean(
    getConnectionString() ||
      (process.env['SQL_HOST'] &&
        process.env['SQL_USER'] &&
        process.env['SQL_PASSWORD'] &&
        process.env['SQL_DB_NAME']),
  );

function buildPoolConfig(): PoolConfig {
  const max = process.env['VERCEL'] ? 5 : 10;
  const rawUrl = getConnectionString();

  if (rawUrl) {
    let cleanedUrl = rawUrl;
    let isLocalHost = false;
    let sslDisabled = false;

    try {
      const parsed = new URL(rawUrl);
      isLocalHost =
        parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
      sslDisabled = parsed.searchParams.get('sslmode') === 'disable';
      // Strip sslmode so node-postgres uses our explicit ssl configuration consistently
      parsed.searchParams.delete('sslmode');
      cleanedUrl = parsed.toString();
    } catch {
      // Keep raw URL if URL parsing fails
    }

    const caCert = process.env['DATABASE_SSL_CERT']?.trim();
    const strictSsl =
      process.env['DATABASE_SSL_REJECT_UNAUTHORIZED'] === 'true';

    const ssl: PoolConfig['ssl'] =
      isLocalHost || sslDisabled
        ? false
        : caCert
          ? { ca: caCert.replace(/\\n/g, '\n'), rejectUnauthorized: true }
          : { rejectUnauthorized: strictSsl };

    return {
      connectionString: cleanedUrl,
      ssl,
      max,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 15000,
    };
  }

  return {
    host: process.env['SQL_HOST'],
    user: process.env['SQL_USER'],
    password: process.env['SQL_PASSWORD'],
    database: process.env['SQL_DB_NAME'],
    max,
    connectionTimeoutMillis: 15000,
  };
}

export const createPool = (): Pool => {
  if (!global._postgresPool) {
    global._postgresPool = new Pool(buildPoolConfig());

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
};

const pool = createPool();
export const db = drizzle(pool, { schema });
