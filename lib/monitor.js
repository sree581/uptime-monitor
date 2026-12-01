import { getDb } from "@/lib/db";
import { checkUrl } from "@/lib/checker";
import { explainProblem } from "@/lib/explain";

export async function checkSiteAndSave(site) {
  const sql = await getDb();
  const result = await checkUrl(site.url);

  let explanation = null;
  if (result.status !== "UP") {
    // reuse the old explanation if it's the same ongoing problem
    const prev = await sql`
      SELECT status, error_code, ai_explanation FROM checks
      WHERE site_id = ${site.id}
      ORDER BY checked_at DESC LIMIT 1`;
    const last = prev[0];
    if (
      last &&
      last.status === result.status &&
      last.error_code === result.errorCode &&
      last.ai_explanation
    ) {
      explanation = last.ai_explanation;
    } else {
      explanation = await explainProblem(site.url, result);
    }
  }

  await sql`
    INSERT INTO checks
      (site_id, status, status_code, response_ms, error_code, error_message, ai_explanation)
    VALUES
      (${site.id}, ${result.status}, ${result.statusCode}, ${result.responseMs},
       ${result.errorCode}, ${result.errorMessage}, ${explanation})`;

  return { siteId: site.id, status: result.status };
}