import { NextResponse, connection } from "next/server";
import { getDb } from "@/lib/db";
import { normalizeUrl } from "@/lib/url";
import { checkSiteAndSave } from "@/lib/monitor";


export const maxDuration = 60;
export async function GET() {

  await connection(); // tells Next.js: run this at request time, never pre-build it
  const sql = await getDb();
  const [sites, stats, history] = await Promise.all([
    
    sql`SELECT id, url, created_at FROM sites ORDER BY id`,
    sql`SELECT site_id,
               COUNT(*)::int AS total,
               COUNT(*) FILTER (WHERE status <> 'DOWN')::int AS up
        FROM checks
        WHERE checked_at > now() - interval '24 hours'
        GROUP BY site_id`,
    sql`SELECT * FROM (
          SELECT site_id, status, status_code, response_ms, error_code,
                 ai_explanation, checked_at,
                 ROW_NUMBER() OVER (PARTITION BY site_id ORDER BY checked_at DESC) AS rn
          FROM checks
        ) t
        WHERE rn <= 60
        ORDER BY checked_at ASC`,
  ]);

  const result = sites.map((site) => {
    const checks = history.filter((c) => c.site_id === site.id);
    const stat = stats.find((s) => s.site_id === site.id);
    return {
      id: site.id,
      url: site.url,
      latest: checks.length ? checks[checks.length - 1] : null,
      uptime: stat ? Math.round((stat.up / stat.total) * 1000) / 10 : null,
      checks: checks.map((c) => ({
        status: c.status,
        responseMs: c.response_ms,
        checkedAt: c.checked_at,
      })),
    };
  });

  return NextResponse.json(result);
}

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const { url, error } = normalizeUrl(body.url);
  if (error) return NextResponse.json({ error }, { status: 400 });

  const sql = await getDb();
  const rows = await sql`
    INSERT INTO sites (url) VALUES (${url})
    ON CONFLICT (url) DO NOTHING
    RETURNING id, url`;

  if (rows.length === 0) {
    return NextResponse.json(
      { error: "That website is already being monitored." },
      { status: 409 }
    );
  }

  await checkSiteAndSave(rows[0]); // first check right away
  return NextResponse.json({ ok: true }, { status: 201 });
}