// Tests the weekly email and its approval page with storage and email held in memory. Nothing is sent.
// Usage: npm install, then node tools/test_nature_news.mjs
import assert from "node:assert/strict";

const files = new Map();
const sent = [];
Object.assign(process.env, { GUESTBOOK_SECRET: "test-secret", NEWS_BRIEF_KEY: "test-key", NEWS_APPROVE_EMAIL: "a@example.com", NEWS_NOTIFY_EMAIL: "A@example.com, b@example.com, c@example.com", NEWS_REPLY_TO: "a@example.com" });
globalThis.__GUESTBOOK_MAILER__ = async (email) => { sent.push(email); };
globalThis.__GUESTBOOK_STORE__ = {
  configured: () => true,
  readJson: async (path) => (files.has(path) ? { data: JSON.parse(files.get(path)) } : null),
  writeJson: async (path, data) => { files.set(path, JSON.stringify(data)); },
  putPhoto: async (path) => "https://store.example.com/" + path,
};

const news = await import("../api/news.js");
const review = await import("../api/news-review.js");
const guestbookReview = await import("../api/guestbook-review.js");

const story = (id, date, extra = {}) => ({
  id, date, topic: "Rivers", title: "Title <b>" + id + "</b>", summary: "What happened.", source: "A council", url: "https://example.com/" + id,
  photo: { src: "assets/news/wareham-forest.webp", alt: "Pines", caption: "Wareham Forest", artist: "Hooke Farm" }, ...extra,
});
const brief = (extra = {}) => ({
  week: "2026-12-07", intro: "Hello.", stories: [story("one", "2026-12-01"), story("two", "2026-12-03")],
  actions: [{ title: "Ask a question", why: "Private reasoning.", effort: "Ten minutes", offer: "I can draft it." }],
  dates: [{ when: "14 January", what: "Planning committee" }], ...extra,
});
const send = (body, key = "test-key") => news.POST(new Request("https://site.example/api/news", { method: "POST", headers: { authorization: "Bearer " + key }, body: JSON.stringify(body) }));
const live = async () => (await (await news.GET()).json()).entries.map((entry) => entry.id);

// Only the key holder can send, and a brief that breaks the rules is refused.
assert.equal((await send(brief(), "wrong")).status, 401);
assert.equal((await send(brief(), "")).status, 401);
for (const bad of [
  { stories: [story("one", "2026-12-01", { photo: undefined })] },
  { stories: [story("one", "2099-01-01")] },
  { stories: [story("one", "2026-12-01", { url: "javascript:alert(1)" })] },
  { stories: [story("one", "2026-12-01", { photo: { src: "https://elsewhere.example/x.jpg", alt: "x", caption: "x", artist: "x" } })] },
  { stories: [story("one", "2026-12-01"), story("one", "2026-12-01")] },
  { actions: [{ title: "No reason given" }] },
  { stories: [], actions: [] },
  { week: "soon" },
]) assert.equal((await send(brief(bad))).status, 400, JSON.stringify(bad));
assert.equal(sent.length, 0);

// A good one goes to everyone, once, and publishes nothing by itself.
assert.equal((await send(brief())).status, 202);
assert.equal((await send(brief())).status, 409);
assert.equal(sent.length, 2);
assert.deepEqual(sent.map((email) => email.to), [["a@example.com"], ["b@example.com", "c@example.com"]]);
assert.equal(sent[0].replyTo, "a@example.com");
assert.equal(sent[0].subject, "Hooke weekly: 2 stories and 1 thing you could do");
assert.ok(sent[0].html.includes("Private reasoning.") && !sent[0].html.includes("<b>one</b>"));
// Only approvers get the link that puts stories on the site.
assert.ok(sent[0].html.includes("news-review") && sent[0].text.includes("news-review"));
assert.ok(!/news-review|Choose what goes/.test(sent[1].html + sent[1].text));
assert.ok(sent[1].html.includes("Private reasoning.") && sent[1].text.includes("What happened."));
assert.equal(sent[1].subject, "Hooke weekly: 2 stories and 1 suggested action");
assert.deepEqual(await live(), []);
assert.ok(![...files.values()].some((text) => text.includes("Private reasoning.")), "suggested actions must not be stored");

// Opening the link changes nothing. Ticking publishes, and unticking takes a story down.
const link = new URL(sent[0].text.match(/https:\/\/site\.example\/api\/news-review\S+/)[0]);
const opened = await (await review.GET(new Request(link))).text();
assert.equal((opened.match(/ checked/g) || []).length, 2);
assert.deepEqual(await live(), []);
const choose = (...ids) => {
  const form = new FormData();
  form.set("id", link.searchParams.get("id"));
  form.set("sig", link.searchParams.get("sig"));
  ids.forEach((id) => form.append("story", id));
  return review.POST(new Request(link, { method: "POST", body: form }));
};
assert.equal((await choose("one", "two", "not-offered")).status, 200);
assert.deepEqual(await live(), ["two", "one"]);
await choose("one");
assert.deepEqual(await live(), ["one"]);
assert.equal((await (await review.GET(new Request(link))).text()).match(/ checked/g).length, 1);
await choose();
assert.deepEqual(await live(), []);

// A changed link is refused, and a news link doesn't open the guestbook's review page.
const forged = new URL(link);
forged.searchParams.set("sig", "x" + link.searchParams.get("sig").slice(1));
if (forged.href !== link.href) assert.equal((await review.GET(new Request(forged))).status, 403);
assert.equal((await guestbookReview.GET(new Request(link))).status, 403);

console.log("Nature news email and approval page: all fine.");
