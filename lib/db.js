import { neon } from "@neondatabase/serverless";

let sqlClient = null;
let ready = null;

async function createTables(sql) {
  await sql`
    CREATE TABLE IF NOT EXISTS sites (
      id SERIAL PRIMARY KEY,
      url TEXT UNIQUE NOT NULL,
      created_at TIMESTAMPTZ DEFAULT now()
    )`;
  await sql`
    CREATE TABLE IF NOT EXISTS checks (
      id SERIAL PRIMARY KEY,
      site_id INT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
      status TEXT NOT NULL,
      status_code INT,
      response_ms INT,
      error_code TEXT,
      error_message TEXT,
      ai_explanation TEXT,
      checked_at TIMESTAMPTZ DEFAULT now()
    )`;
  await sql`
    CREATE INDEX IF NOT EXISTS checks_site_time
    ON checks (site_id, checked_at DESC)`;
}

export async function getDb() {
  if (!sqlClient) sqlClient = neon(process.env.DATABASE_URL);
  if (!ready) {
    ready = createTables(sqlClient).catch((err) => {
      ready = null;
      throw err;
    });
  }
  await ready;
  return sqlClient;
}