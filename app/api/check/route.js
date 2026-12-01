import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { checkSiteAndSave } from "@/lib/monitor";


export const maxDuration = 60;

const MIN_GAP_SECONDS = 50; // don't re-check a site more often than this

async function runChecks(request) {
  const force = new URL(request.url).searchParams.get("force") === "1";
  const sql = await getDb();

  const sites = await sql`
    SELECT s.id, s.url,
      (SELECT MAX(checked_at) FROM checks c WHERE c.site_id = s.id) AS last_checked
    FROM sites s`;

  const due = sites.filter(
    (s) =>
      force ||
      !s.last_checked ||
      Date.now() - new Date(s.last_checked).getTime() > MIN_GAP_SECONDS * 1000
  );

  await Promise.allSettled(due.map((s) => checkSiteAndSave(s)));

  return NextResponse.json({
    checked: due.length,
    skipped: sites.length - due.length,
  });
}

export async function GET(request) {
  return runChecks(request);
}
export async function POST(request) {
  return runChecks(request);
}