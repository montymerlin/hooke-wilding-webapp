// GET  /api/news  → nature news stories approved from the weekly email, newest first
// POST /api/news  → sends the weekly email (JSON, needs NEWS_BRIEF_KEY). Its stories stay off the site until approved.
import { store, readApproved, briefPath, NEWS_PATH } from "./_lib/store.js";
import { config, json, sendEmail, sign, stripJpegMetadata } from "./_lib/guestbook.js";
import { LIMITS, briefId, briefProblems, hasKey, newsConfig, weeklyEmail } from "./_lib/news.js";

export async function GET() {
  if (!store().configured()) return json({ entries: [] });
  try {
    const { data } = await readApproved(NEWS_PATH);
    return json({ entries: data.entries || [] }, 200, { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=300" });
  } catch (err) {
    console.error("news list failed", err);
    return json({ error: "Couldn't load the news just now." }, 502);
  }
}

export async function POST(request) {
  if (!hasKey(request)) return json({ error: "Not allowed." }, 401);
  const settings = newsConfig();
  if (!store().configured() || !config().secret || !settings.approvers.length) return json({ error: "The weekly email isn't set up yet." }, 503);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Send the brief as JSON." }, 400);
  }
  const { week, intro, stories = [], actions = [], dates = [], again = false } = body;

  // A photo is either already on the site (`src`) or sent along as a base64 JPEG (`jpeg`).
  const uploads = new Map();
  try {
    for (const story of stories) {
      const { jpeg, ...photo } = story.photo || {};
      if (jpeg) {
        const bytes = stripJpegMetadata(Buffer.from(jpeg, "base64"));
        if (bytes.length > LIMITS.photoBytes) return json({ error: `${story.id}: photo is over ${LIMITS.photoBytes / 1000} KB` }, 400);
        uploads.set(story, bytes);
        photo.src = "upload";
      } else if (!/^assets\/[\w./-]+$/.test(photo.src || "")) {
        return json({ error: `${story.id}: photo should be a file in assets/ or sent as jpeg` }, 400);
      }
      story.photo = photo;
    }
  } catch {
    return json({ error: "One of the photos couldn't be read as a JPEG." }, 400);
  }
  const problems = briefProblems({ week, intro, stories, actions, dates });
  if (problems.length) return json({ error: problems.join("; ") }, 400);

  const id = briefId(week);
  const origin = new URL(request.url).origin;
  try {
    if (!again && (await store().readJson(briefPath(id)))) return json({ error: "This week's email has already gone out." }, 409);
    for (const [story, bytes] of uploads) story.photo.src = await store().putPhoto(`news/photos/${story.id}.jpg`, bytes);
    // Only the stories are kept. The suggested actions are for the family, so they exist only in the email.
    await store().writeJson(briefPath(id), { id, week, stories, createdAt: new Date().toISOString() });
    const review = `${origin}/api/news-review?id=${id}&sig=${sign(id, "news")}`;
    const send = (to, link) => sendEmail({ from: settings.from, to, replyTo: settings.replyTo, ...weeklyEmail({ week, intro, stories, actions, dates }, { origin, review: link }) });
    await send(settings.approvers, review);
    if (settings.readers.length) await send(settings.readers);
  } catch (err) {
    console.error("weekly email failed", err);
    return json({ error: "The weekly email couldn't be sent. Try again with \"again\": true." }, 502);
  }
  return json({ ok: true, stories: stories.length, actions: actions.length }, 202);
}
