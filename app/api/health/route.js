import { Pool } from 'pg';

export const dynamic = 'force-dynamic';

let pool;

export async function GET() {
  if (!process.env.DATABASE_URL) {
    return Response.json({ ok: true, db: 'not configured' });
  }
  pool ??= new Pool({ connectionString: process.env.DATABASE_URL, max: 2 });
  try {
    await pool.query('select 1');
    return Response.json({ ok: true, db: 'connected' });
  } catch (err) {
    return Response.json({ ok: false, db: 'error', message: err.message }, { status: 500 });
  }
}
