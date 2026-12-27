const BASELINE = 11140;
const HEADERS = {"Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"};
const answer = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: HEADERS });

async function increment(db) {
  const update = () => db.prepare("UPDATE sdg_pageviews SET views = views + 1 WHERE id = 1 RETURNING views").first("views");
  let value;
  try { value = await update(); } catch (error) {
    if (!/no such table|does not exist/i.test(String(error))) throw error;
    value = null;
  }
  if (value !== null && value !== undefined) return value;
  // Safe on first use and under concurrent requests. Never reset an existing counter.
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS sdg_pageviews (id INTEGER PRIMARY KEY CHECK(id = 1), views INTEGER NOT NULL CHECK(views >= 0))"),
    db.prepare("INSERT OR IGNORE INTO sdg_pageviews(id, views) VALUES(1, ?)").bind(BASELINE)
  ]);
  return await update();
}

export async function onRequest({request, env}) {
  const url = new URL(request.url);
  if (!["www.sidsdesign.de", "sidsdesign.de"].includes(url.hostname)) return answer({error:"Not found"}, 404);
  if (!["GET", "POST"].includes(request.method)) return answer({error:"Method not allowed"}, 405);
  const db = env.SDG_VIEWS;
  if (!db) return answer({error:"Counter not configured"}, 503);
  try {
    let views;
    if (request.method === "GET") {
      views = await db.prepare("SELECT views FROM sdg_pageviews WHERE id = 1").first("views");
    } else {
      const o = request.headers.get("Origin");
      const site = request.headers.get("Sec-Fetch-Site");
      const type = request.headers.get("Content-Type") || "";
      const ua = request.headers.get("User-Agent") || "";
      if (o !== url.origin || (site && site !== "same-origin") ||
          !/^application\/json(?:\s*;|$)/i.test(type) || !ua || /bot\b|crawler|spider|headless|curl\b/i.test(ua)) return answer({error:"Forbidden"}, 403);
      views = await increment(db);
    }
    if (!Number.isSafeInteger(views) || views < BASELINE) return answer({error:"Counter not ready"}, 503);
    return answer({views});
  } catch (_) {
    return answer({error:"Counter unavailable"}, 503);
  }
}
