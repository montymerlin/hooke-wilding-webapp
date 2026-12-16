// The page the approval email links to.
// GET  shows the note with Approve / Decline (or Remove, once it is live).
// POST carries out the choice. Opening the link changes nothing, so email
// link scanners can't approve anything by visiting it.
import { store, entryPath, readApproved, updateApproved } from "./_lib/store.js";
import { SPOTS, escapeHtml, isId, publicEntry, verify } from "./_lib/guestbook.js";

export async function GET(request) {
  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  const sig = url.searchParams.get("sig");
  const found = await load(id, sig);
  if (found.error) return page(found.error.title, `<p>${found.error.body}</p>`, found.error.status);
  let listed = true;
  if (found.entry.status === "approved") {
    const { data } = await readApproved().catch(() => ({ data: { entries: [] } }));
    listed = (data.entries || []).some((e) => e.id === found.entry.id);
  }
  return page("Review a guestbook note", reviewBody(found.entry, sig, listed));
}

export async function POST(request) {
  let form;
  try {
    form = await request.formData();
  } catch {
    return page("Something went wrong", "<p>That didn't come through. Please go back and try again.</p>", 400);
  }
  const id = form.get("id");
  const sig = form.get("sig");
  const action = form.get("action");
  const found = await load(id, sig);
  if (found.error) return page(found.error.title, `<p>${found.error.body}</p>`, found.error.status);
  const entry = found.entry;
  const now = new Date().toISOString();

  try {
    if (action === "approve" && (entry.status === "pending" || entry.status === "approved")) {
      // Publish to the public list first, then mark the note approved, so a
      // failure part-way never leaves a note marked live that isn't on the site.
      // Approving again is safe: it just puts the note back on the list.
      entry.status = "approved";
      entry.approvedAt = entry.approvedAt || now;
      await updateApproved((list) => [publicEntry(entry), ...list.filter((e) => e.id !== id)]);
      await store().writeJson(entryPath(id), entry);
      return page("Approved", `<p class="lead">Thank you. ${escapeHtml(entry.name)}'s note is now on the guestbook.</p><p>It can take a minute to show up. <a href="/guestbook.html#note-${id}">See it on the site</a>.</p>${undo(id, sig)}`);
    }
    if (action === "decline" || action === "remove") {
      const wasLive = entry.status === "approved";
      if (wasLive) await updateApproved((list) => list.filter((e) => e.id !== id));
      await store().remove(entry.photos.map((p) => p.url));
      entry.status = wasLive ? "removed" : "declined";
      entry.photos = [];
      entry.message = "";
      entry.email = "";
      entry.closedAt = now;
      await store().writeJson(entryPath(id), entry);
      return page(wasLive ? "Taken down" : "Declined", `<p class="lead">${wasLive ? "The note has been taken off the guestbook" : "The note won't be published"}, and its photos have been deleted.</p>`);
    }
  } catch (err) {
    console.error("guestbook review failed", err);
    return page("Something went wrong", "<p>That didn't work just now. Please try the button again in a minute.</p>", 502);
  }
  return page("Review a guestbook note", reviewBody(entry, sig));
}

async function load(id, sig) {
  if (!isId(id) || !verify(id, sig)) {
    return { error: { status: 403, title: "Link not recognised", body: "This review link isn't valid. Please use the button in the guestbook email." } };
  }
  const found = await store().readJson(entryPath(id)).catch(() => null);
  if (!found) return { error: { status: 404, title: "Note not found", body: "This note couldn't be found. It may already have been removed." } };
  return { entry: found.data };
}

function undo(id, sig) {
  return `<form method="post" class="actions actions--quiet"><input type="hidden" name="id" value="${escapeHtml(id)}"><input type="hidden" name="sig" value="${escapeHtml(sig)}"><button name="action" value="remove" class="btn btn--ghost">Changed your mind? Take it down</button></form>`;
}

function reviewBody(entry, sig, listed = true) {
  const where = [SPOTS[entry.spot], entry.season && `${entry.season}${entry.year ? " " + entry.year : ""}`].filter(Boolean).join(" · ");
  let status = {
    pending: "Waiting for approval. Nobody else can see this yet.",
    approved: "This note is live on the guestbook.",
    declined: "This note was declined.",
    removed: "This note was taken down.",
  }[entry.status];
  const hidden = `<input type="hidden" name="id" value="${escapeHtml(entry.id)}"><input type="hidden" name="sig" value="${escapeHtml(sig)}">`;
  let actions = "";
  if (entry.status === "pending") {
    actions = `<form method="post" class="actions">${hidden}<button name="action" value="approve" class="btn btn--go">Approve and publish</button><button name="action" value="decline" class="btn btn--ghost">Decline</button></form>`;
  } else if (entry.status === "approved" && !listed) {
    status = "This note was approved but isn't showing on the guestbook yet. Publish it again to put it up.";
    actions = `<form method="post" class="actions">${hidden}<button name="action" value="approve" class="btn btn--go">Publish it again</button><button name="action" value="remove" class="btn btn--ghost">Take it down</button></form>`;
  } else if (entry.status === "approved") {
    actions = `<form method="post" class="actions">${hidden}<button name="action" value="remove" class="btn btn--ghost">Take it down</button></form>`;
  }
  return `<p class="status">${status}</p>
<article class="note">
  ${entry.photos.length ? `<div class="photos">${entry.photos.map((p) => `<a href="${escapeHtml(p.url)}" target="_blank" rel="noopener"><img src="${escapeHtml(p.url)}" alt=""></a>`).join("")}</div>` : ""}
  ${entry.message ? `<p class="message">${escapeHtml(entry.message)}</p>` : ""}
  <p class="sig">${escapeHtml(entry.name)}${entry.from ? `, ${escapeHtml(entry.from)}` : ""}</p>
  ${where ? `<p class="where">${escapeHtml(where)}</p>` : ""}
  ${entry.email ? `<p class="private">Their email (private, never shown): <a href="mailto:${escapeHtml(entry.email)}">${escapeHtml(entry.email)}</a></p>` : ""}
</article>
${actions}`;
}

function page(title, body, status = 200) {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><title>${escapeHtml(title)} · Hooke Farm guestbook</title>
<link rel="icon" type="image/webp" href="/assets/sunflower.webp"><link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/guestbook.css">
</head><body class="page-review"><main class="review">
<a class="farm-brand" href="/guestbook.html"><img src="/assets/sunflower.webp" width="34" height="34" alt=""><span>Hooke Farm <i>Guestbook</i></span></a>
<h1>${escapeHtml(title)}</h1>${body}</main></body></html>`;
  return new Response(html, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex" },
  });
}
