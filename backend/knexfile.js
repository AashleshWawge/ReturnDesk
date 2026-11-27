const path = require('path');
const dotenv = require('dotenv');

// Load Neon root .env.local first, then backend/.env as fallback
dotenv.config({ path: path.resolve(__dirname, '../.env.local') });
dotenv.config({ path: path.resolve(__dirname, '.env') });

function buildConnection(connectionString) {
  if (!connectionString) {
    return {
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT) || 5432,
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres',
      database: process.env.DB_NAME || 'returndesk',
    };
  }

  const requiresSsl =
    connectionString.includes('sslmode=require') ||
    connectionString.includes('neon.tech') ||
    process.env.DB_SSL === 'true';

  return {
    connectionString,
    ssl: requiresSsl ? { rejectUnauthorized: false } : false,
  };
}

// App traffic uses pooled DATABASE_URL; migrations use direct DATABASE_URL_UNPOOLED per Neon best practices
const appConnection = buildConnection(process.env.DATABASE_URL);
const migrationConnection = buildConnection(
  process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL
);

const isKnexCli =
  process.argv.some((arg) => arg.includes('knex')) ||
  process.env.KNEX_MIGRATION === 'true';

module.exports = {
  development: {
    client: 'pg',
    connection: isKnexCli ? migrationConnection : appConnection,
    pool: {
      min: 0,
      max: 10,
    },
    migrations: {
      directory: './db/migrations',
    },
    seeds: {
      directory: './db/seeds',
    },
  },
  production: {
    client: 'pg',
    connection: isKnexCli ? migrationConnection : appConnection,
    pool: {
      min: 2,
      max: 10,
    },
    migrations: {
      directory: './db/migrations',
    },
    seeds: {
      directory: './db/seeds',
    },
  },
};
