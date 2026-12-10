// GET  /api/guestbook  → approved posts, newest first
// POST /api/guestbook  → a new post (multipart form), held until approved by email
import { randomBytes } from "node:crypto";
import { store, readApproved, entryPath } from "./_lib/store.js";
import {
  LIMITS, SPOTS, SEASONS, clean, escapeHtml, json, jpegSize, missingConfig,
  sendEmail, sign, stripJpegMetadata, config,
} from "./_lib/guestbook.js";

export async function GET() {
  if (!store().configured()) return json({ entries: [], configured: false });
  try {
    const { data } = await readApproved();
    return json({ entries: data.entries || [], configured: true }, 200, {
      "Cache-Control": "public, s-maxage=30, stale-while-revalidate=300",
    });
  } catch (err) {
    console.error("guestbook list failed", err);
    return json({ error: "Couldn't load the guestbook just now." }, 502);
  }
}

export async function POST(request) {
  const missing = missingConfig(store().configured());
  if (missing.length) {
    console.warn("guestbook not configured, missing:", missing.join(", "));
    return json({ error: "The guestbook isn't open for new notes yet. Please try again soon." }, 503);
  }

  let form;
  try {
    form = await request.formData();
  } catch {
    return json({ error: "That didn't come through properly. Please try again." }, 400);
  }

  // Spam traps: a hidden field people never fill, and a form sent implausibly fast.
  const startedAt = Number(form.get("startedAt"));
  if (clean(form.get("website"), 200) || (startedAt && Date.now() - startedAt < 3000)) {
    return json({ ok: true }, 202);
  }

  const entry = {
    name: clean(form.get("name"), LIMITS.name),
    from: clean(form.get("from"), LIMITS.from),
    message: clean(form.get("message"), LIMITS.message),
    email: clean(form.get("email"), 120),
    spot: SPOTS[form.get("spot")] ? String(form.get("spot")) : "",
    season: SEASONS.includes(form.get("season")) ? String(form.get("season")) : "",
    year: /^20\d\d$/.test(String(form.get("year"))) ? Number(form.get("year")) : null,
  };
  const files = form.getAll("photos").filter((f) => f && typeof f === "object" && f.size > 0);

  if (!entry.name) return json({ error: "Please add your name." }, 400);
  if (entry.message.length < 2 && !files.length) return json({ error: "Please write a message or add a photo." }, 400);
  if (entry.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(entry.email)) return json({ error: "That email address doesn't look right." }, 400);
  if ((entry.message.match(/https?:\/\//g) || []).length > 2) return json({ error: "Please keep links to a minimum." }, 400);
  if (files.length > LIMITS.photos) return json({ error: `Please share up to ${LIMITS.photos} photos.` }, 400);
  if (files.length && form.get("photoConsent") !== "yes") {
    return json({ error: "Please tick the box to confirm you're happy for your photos to be shared." }, 400);
  }

  const id = Date.now().toString(36) + randomBytes(6).toString("hex");
  const photos = [];
  try {
    for (const [n, file] of files.entries()) {
      if (file.size > LIMITS.photoBytes) return json({ error: "One of the photos is too large. Please try a smaller one." }, 400);
      let bytes;
      try {
        bytes = stripJpegMetadata(Buffer.from(await file.arrayBuffer()));
      } catch {
        return json({ error: "One of the photos couldn't be read. JPEG or iPhone photos work best." }, 400);
      }
      const size = jpegSize(bytes) || {};
      const url = await store().putPhoto(`guestbook/photos/${id}-${n + 1}.jpg`, bytes);
      photos.push({ url, width: size.width || null, height: size.height || null });
    }

    const record = { id, status: "pending", ...entry, photos, createdAt: new Date().toISOString() };
    await store().writeJson(entryPath(id), record);
    await notifyModerators(record, new URL(request.url).origin);
  } catch (err) {
    console.error("guestbook post failed", err);
    return json({ error: "Something went wrong sending your note. Please try again in a moment." }, 502);
  }

  return json({ ok: true }, 202);
}

async function notifyModerators(entry, origin) {
  const review = `${origin}/api/guestbook-review?id=${entry.id}&sig=${sign(entry.id)}`;
  const where = [entry.spot && SPOTS[entry.spot], entry.season && `${entry.season}${entry.year ? " " + entry.year : ""}`].filter(Boolean).join(" · ");
  const photosHtml = entry.photos.map((p) => `<img src="${escapeHtml(p.url)}" alt="" width="260" style="width:260px;max-width:100%;height:auto;border-radius:6px;margin:0 8px 8px 0;vertical-align:top" />`).join("");
  const button = (label, bg, color) => `<a href="${review}" style="display:inline-block;padding:12px 22px;margin:0 8px 8px 0;border-radius:8px;background:${bg};color:${color};font:600 15px/1 Arial,sans-serif;text-decoration:none">${label}</a>`;

  const html = `<!doctype html><html><body style="margin:0;background:#f7f6ee;padding:24px;font:15px/1.55 Georgia,serif;color:#203e31">
<div style="max-width:600px;margin:auto;background:#fffef8;border:1px solid #d1d5c7;border-radius:10px;padding:26px">
<p style="margin:0 0 4px;font:13px Arial,sans-serif;color:#55665a">A new note for the Hooke Farm guestbook</p>
<h1 style="margin:0 0 18px;font:400 28px/1.2 Georgia,serif">From ${escapeHtml(entry.name)}${entry.from ? `, ${escapeHtml(entry.from)}` : ""}</h1>
${entry.message ? `<p style="margin:0 0 18px;white-space:pre-wrap;font-size:18px;font-style:italic">${escapeHtml(entry.message)}</p>` : ""}
${where ? `<p style="margin:0 0 18px;font:13px Arial,sans-serif;color:#55665a">${escapeHtml(where)}</p>` : ""}
${photosHtml ? `<div style="margin:0 0 18px">${photosHtml}</div>` : ""}
<p style="margin:0 0 14px;font:14px Arial,sans-serif">It won't appear on the site until you approve it.</p>
${button("Review and approve", "#496446", "#ffffff")}
<p style="margin:18px 0 0;font:12px Arial,sans-serif;color:#55665a">${entry.email ? `They left an email address, so you can reply to this message to write back to them. ` : ""}Keep this email: the same link lets you take the note down later.</p>
</div></body></html>`;

  const text = `A new note for the Hooke Farm guestbook\n\nFrom ${entry.name}${entry.from ? ", " + entry.from : ""}\n\n${entry.message}\n\n${where}\n${entry.photos.length} photo(s)\n\nReview and approve: ${review}`;

  await sendEmail({
    to: config().notify,
    subject: `New guestbook note from ${entry.name}`,
    html,
    text,
    replyTo: entry.email || undefined,
  });
}

