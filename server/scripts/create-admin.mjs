import pg from 'pg';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)), quiet: true });

const databaseUrl = process.env.DATABASE_URL;
const fullName = process.env.ADMIN_NAME?.trim();
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;

if (!databaseUrl) throw new Error('Set DATABASE_URL to the target PostgreSQL database.');
if (!fullName || fullName.length > 100) throw new Error('Set ADMIN_NAME (1–100 characters).');
if (!email || email.length > 254 || !email.includes('@')) throw new Error('Set a valid ADMIN_EMAIL.');
if (!password || password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
  throw new Error('Set ADMIN_PASSWORD to 8–72 bytes.');
}

const db = new pg.Client({ connectionString: databaseUrl });
try {
  await db.connect();
  const result = await db.query(
    `INSERT INTO users(full_name, email, password_hash, role)
     VALUES ($1, $2, $3, 'admin')
     RETURNING user_id`,
    [fullName, email, await bcrypt.hash(password, 12)]
  );
  console.log(`Administrator account created (user ID ${result.rows[0].user_id}).`);
} finally {
  await db.end();
}