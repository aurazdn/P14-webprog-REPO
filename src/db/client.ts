import { drizzle } from 'drizzle-orm/mysql2';
import * as schema from './schema';
const connection = process.env.DATABASE_URL;
if (!connection) throw new Error('DATABASE_URL belum disetel. Salin .env.example menjadi .env');
export const db = drizzle(connection, { schema, mode: 'default' });
