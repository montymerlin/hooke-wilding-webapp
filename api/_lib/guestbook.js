import { createHmac, timingSafeEqual } from "node:crypto";

export const LIMITS = {
  name: 60,
  from: 60,
  message: 1500,
  photos: 4,
  photoBytes: 1_500_000,
};

// Spots on the farm a guest can tag. Ids match the Explore map's features.
export const SPOTS = {
  "wildflower-meadow": "Wildflower Meadow",
  "toad-pond": "Toad Pond",
  "old-mill-pond": "Old Mill Pond",
  "orchard": "Orchard",
  "wild-veg-garden": "Wild Veg Garden",
  "standing-stones": "Standing Stones",
  "the-bat-egg": "The Bat Egg",
  "our-sweet-track": "Our Sweet Track",
  "public-bridleway": "Public Bridleway",
  "giant-chair": "Giant Chair",
  "hen-henge": "Hen Henge",
  "mount-scotland": "Mount Scotland",
};
export const SEASONS = ["Spring", "Summer", "Autumn", "Winter"];

export function config() {
  const notify = (process.env.GUESTBOOK_NOTIFY_EMAIL || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return {
    secret: process.env.GUESTBOOK_SECRET || "",
    resendKey: process.env.RESEND_API_KEY || "",
    notify,
    from: process.env.GUESTBOOK_FROM_EMAIL || "Hooke Farm Guestbook <onboarding@resend.dev>",
  };
}

export function missingConfig(storeConfigured) {
  const c = config();
  const missing = [];
  if (!storeConfigured) missing.push("BLOB_READ_WRITE_TOKEN");
  if (!c.secret) missing.push("GUESTBOOK_SECRET");
  if (!c.resendKey && !globalThis.__GUESTBOOK_MAILER__) missing.push("RESEND_API_KEY");
  if (!c.notify.length) missing.push("GUESTBOOK_NOTIFY_EMAIL");
  return missing;
}

// `kind` keeps a link signed for one review page from working on another.
export function sign(id, kind = "guestbook") {
  return createHmac("sha256", config().secret).update(`${kind}:${id}`).digest("base64url");
}

export function verify(id, sig, kind = "guestbook") {
  if (!id || !sig || !config().secret) return false;
  const a = Buffer.from(sign(id, kind));
  const b = Buffer.from(String(sig));
  return a.length === b.length && timingSafeEqual(a, b);
}

export const isId = (id) => /^[a-z0-9]{8,40}$/.test(String(id || ""));

export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

export function clean(value, max) {
  return String(value ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, max);
}

// The public shape of a post: never includes the guest's email.
export function publicEntry(entry) {
  const { id, name, from, message, spot, season, year, photos, approvedAt, createdAt } = entry;
  return { id, name, from, message, spot, season, year, photos: photos.map(({ url, width, height }) => ({ url, width, height })), createdAt, approvedAt };
}

// Removes APP1 (EXIF/XMP, which can hold GPS), APP13 (IPTC) and comment
// segments from a JPEG. The browser already re-encodes photos, which drops
// them; this covers anything sent another way.
export function stripJpegMetadata(input) {
  const buf = Buffer.from(input);
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) throw new Error("not-jpeg");
  const out = [buf.subarray(0, 2)];
  let i = 2;
  while (i + 4 <= buf.length) {
    if (buf[i] !== 0xff) throw new Error("bad-jpeg");
    const marker = buf[i + 1];
    if (marker === 0xda) {
      out.push(buf.subarray(i));
      return Buffer.concat(out);
    }
    if (marker === 0xff) { i += 1; continue; }
    const len = buf.readUInt16BE(i + 2);
    const end = i + 2 + len;
    if (end > buf.length) throw new Error("bad-jpeg");
    const drop = marker === 0xe1 || marker === 0xed || marker === 0xfe;
    if (!drop) out.push(buf.subarray(i, end));
    i = end;
  }
  throw new Error("bad-jpeg");
}

export function jpegSize(buf) {
  let i = 2;
  while (i + 9 < buf.length) {
    if (buf[i] !== 0xff) return null;
    const marker = buf[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    }
    i += 2 + buf.readUInt16BE(i + 2);
  }
  return null;
}

export async function sendEmail({ from, to, subject, html, text, replyTo }) {
  if (globalThis.__GUESTBOOK_MAILER__) return globalThis.__GUESTBOOK_MAILER__({ to, subject, html, text, replyTo });
  const c = config();
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${c.resendKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: from || c.from, to, subject, html, text, ...(replyTo ? { reply_to: replyTo } : {}) }),
  });
  if (!res.ok) throw new Error(`Email failed: ${res.status} ${await res.text()}`);
}

// The plain page that approval links open. `section` is the part of the site it belongs to.
export function reviewPage(title, body, status = 200, section = { name: "Guestbook", href: "/guestbook.html" }) {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><title>${escapeHtml(title)} · Hooke Farm ${escapeHtml(section.name)}</title>
<link rel="icon" type="image/webp" href="/assets/sunflower.webp"><link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/guestbook.css">
</head><body class="page-review"><main class="review">
<a class="farm-brand" href="${section.href}"><img src="/assets/sunflower.webp" width="34" height="34" alt=""><span>Hooke Farm <i>${escapeHtml(section.name)}</i></span></a>
<h1>${escapeHtml(title)}</h1>${body}</main></body></html>`;
  return new Response(html, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex" },
  });
}

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...headers },
  });
}
