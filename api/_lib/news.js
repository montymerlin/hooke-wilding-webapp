// Nature news: the rules each story must meet, and the weekly email that offers stories and suggests actions.
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { config, escapeHtml } from "./guestbook.js";

const TOPICS = ["Rivers", "Wildlife", "Farming", "Council"];
const FIELDS = ["id", "date", "topic", "title", "summary", "source", "url"];
const PHOTO_FIELDS = ["src", "alt", "caption", "artist"];
const LICENCE_FIELDS = ["license", "licenseUrl", "sourceUrl"];
const MAX_TITLE = 80;
const MAX_SUMMARY = 300;
export const LIMITS = { stories: 5, actions: 3, dates: 5, photoBytes: 500_000 };

const isText = (value) => typeof value === "string" && value.trim() !== "";
const isLink = (value) => isText(value) && value.startsWith("https://");

export function isDay(value) {
  const parsed = new Date(value + "T00:00:00Z");
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

// What is wrong with one story, as a list of short phrases. Shared by the weekly email and tools/check_nature_news.js.
export function storyProblems(story) {
  const problems = [];
  FIELDS.forEach((field) => { if (!isText(story[field])) problems.push("missing " + field); });
  Object.keys(story).forEach((field) => { if (field !== "photo" && !FIELDS.includes(field)) problems.push("unknown field " + field); });

  // Every story has a photo. Ours carry the first four fields; borrowed ones need the licence fields too.
  const photo = story.photo || {};
  const borrowed = LICENCE_FIELDS.some((field) => photo[field]);
  [...PHOTO_FIELDS, ...(borrowed ? LICENCE_FIELDS : [])].forEach((field) => { if (!isText(photo[field])) problems.push("missing photo " + field); });
  Object.keys(photo).forEach((field) => { if (![...PHOTO_FIELDS, ...LICENCE_FIELDS].includes(field)) problems.push("unknown photo field " + field); });
  ["licenseUrl", "sourceUrl"].forEach((field) => { if (photo[field] && !isLink(photo[field])) problems.push("photo " + field + " should start with https://"); });
  if (problems.length) return problems;

  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(story.id)) problems.push("id should be lowercase words joined by hyphens");
  if (!isDay(story.date)) problems.push("date should be a real day, as YYYY-MM-DD");
  else if (story.date > new Date().toISOString().slice(0, 10)) problems.push("date is in the future");
  if (!TOPICS.includes(story.topic)) problems.push("topic should be one of " + TOPICS.join(", "));
  if (story.title.length > MAX_TITLE) problems.push("title is over " + MAX_TITLE + " characters");
  if (story.summary.length > MAX_SUMMARY) problems.push("summary is over " + MAX_SUMMARY + " characters");
  if (!isLink(story.url)) problems.push("url should start with https://");
  return problems;
}

export function briefProblems({ week, intro, stories, actions, dates }) {
  const problems = [];
  if (!isDay(week)) problems.push("week should be a real day, as YYYY-MM-DD");
  if (intro !== undefined && !isText(intro)) problems.push("intro should be text");
  const lists = { stories, actions, dates };
  for (const [name, list] of Object.entries(lists)) {
    if (!Array.isArray(list)) problems.push(name + " should be a list");
    else if (list.length > LIMITS[name]) problems.push(`more than ${LIMITS[name]} ${name}`);
  }
  if (problems.length) return problems;

  if (!stories.length && !actions.length) problems.push("nothing to send");
  stories.forEach((story) => storyProblems(story).forEach((text) => problems.push(`${story.id || "story"}: ${text}`)));
  if (new Set(stories.map((story) => story.id)).size !== stories.length) problems.push("two stories share an id");
  actions.forEach((action, n) => {
    ["title", "why", "effort", "offer"].forEach((field) => { if (!isText(action[field])) problems.push(`action ${n + 1}: missing ${field}`); });
    if (action.url && !isLink(action.url)) problems.push(`action ${n + 1}: url should start with https://`);
  });
  dates.forEach((date, n) => {
    ["when", "what"].forEach((field) => { if (!isText(date[field])) problems.push(`date ${n + 1}: missing ${field}`); });
    if (date.url && !isLink(date.url)) problems.push(`date ${n + 1}: url should start with https://`);
  });
  return problems;
}

const addresses = (value) => (value || "").split(",").map((address) => address.trim()).filter(Boolean);

// Approvers get the button that puts stories on the site. Readers get the same email without it.
export function newsConfig() {
  const approvers = addresses(process.env.NEWS_APPROVE_EMAIL);
  const approving = new Set(approvers.map((address) => address.toLowerCase()));
  return {
    key: (process.env.NEWS_BRIEF_KEY || "").trim(),
    approvers,
    readers: addresses(process.env.NEWS_NOTIFY_EMAIL).filter((address) => !approving.has(address.toLowerCase())),
    from: process.env.NEWS_FROM_EMAIL || config().from,
    replyTo: process.env.NEWS_REPLY_TO || undefined,
  };
}

// Only whoever holds NEWS_BRIEF_KEY can send the weekly email.
export function hasKey(request) {
  const { key } = newsConfig();
  const given = (request.headers.get("authorization") || "").replace(/^Bearer /, "");
  const digest = (value) => createHash("sha256").update(value).digest();
  return Boolean(key) && timingSafeEqual(digest(key), digest(given));
}

// The same week always gets the same id, so a repeated run can't send twice, but nobody can guess it.
export function briefId(week) {
  return createHmac("sha256", config().secret).update(`news-brief:${week}`).digest("hex").slice(0, 32);
}

export const formatDay = (day) => new Date(day + "T00:00:00Z").toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "long" });

const count = (n, one, many) => (n ? `${n} ${n === 1 ? one : many}` : "");

// Leave out `review` for the readers' version, which has no button.
export function weeklyEmail({ week, intro, stories, actions, dates }, { origin, review }) {
  const e = escapeHtml;
  const sans = "Arial,sans-serif";
  const muted = "color:#55665a";
  const photoUrl = (photo) => new URL(photo.src, origin).href;
  const heading = (text) => `<h2 style="margin:34px 0 6px;font:400 25px/1.2 Georgia,serif">${text}</h2>`;
  const link = (href, text) => `<a href="${e(href)}" style="color:#203e31;font:600 14px ${sans}">${e(text)}</a>`;

  // Two inline blocks sit side by side in a wide email and stack on a phone, without relying on the style tag.
  const storyHtml = (story) => `<div style="margin:18px 0 0;padding:18px 0 0;border-top:1px solid #d1d5c7;font-size:0">
<div class="photo" style="display:inline-block;width:150px;margin:0 18px 12px 0;vertical-align:top"><img src="${e(photoUrl(story.photo))}" alt="${e(story.photo.alt)}" width="150" style="display:block;width:100%;height:auto;border-radius:6px"></div>
<div style="display:inline-block;width:100%;max-width:375px;vertical-align:top">
<p style="margin:0 0 4px;font:13px ${sans};${muted}">${e(story.topic)} · ${formatDay(story.date)}</p>
<h3 style="margin:0 0 6px;font:400 20px/1.25 Georgia,serif">${e(story.title)}</h3>
<p style="margin:0 0 8px;font:15px/1.5 ${sans}">${e(story.summary)}</p>
${link(story.url, story.source)}
<p style="margin:8px 0 0;font:12px ${sans};${muted}">Photo: ${e(story.photo.artist)}${story.photo.license ? `, ${e(story.photo.license)}` : ""}</p>
</div></div>`;

  const actionHtml = (action, n) => `<div style="margin:18px 0 0;padding:18px;border-radius:8px;background:#e0e9d6">
<h3 style="margin:0 0 6px;font:400 20px/1.25 Georgia,serif">${n + 1}. ${e(action.title)}</h3>
<p style="margin:0 0 8px;font:15px/1.5 ${sans}">${e(action.why)}</p>
<p style="margin:0 0 8px;font:14px/1.5 ${sans}"><b>${action.deadline ? `${e(action.deadline)}. ` : ""}${e(action.effort)}.</b> ${e(action.offer)}</p>
${action.url ? link(action.url, "Read more") : ""}
</div>`;

  const dateHtml = (date) => `<p style="margin:10px 0 0;font:15px/1.5 ${sans}"><b>${e(date.when)}:</b> ${date.url ? `<a href="${e(date.url)}" style="color:#203e31">${e(date.what)}</a>` : e(date.what)}</p>`;

  const words = review ? {
    actions: ["thing you could do", "things you could do"],
    actionsHeading: "What you could do",
    stories: "Nothing goes on the site until you pick it.",
    reply: "Reply to this email with the number, such as “yes to 1”, and you'll get a draft to check. Nothing is sent in your name without your yes.",
  } : {
    actions: ["suggested action", "suggested actions"],
    actionsHeading: "Suggested actions",
    stories: "These have been suggested for the site. Whoever approves the news picks which ones go on it.",
    reply: "These are written to whoever approves the news, so “you” means them. Reply to this email if you'd like to help with one.",
  };
  const summary = [count(stories.length, "story", "stories"), count(actions.length, ...words.actions)].filter(Boolean).join(" and ");
  const footer = "This email is written by Hooke's wilding agent, an AI assistant. It checks each story against the page it links to, but please read that page before quoting it.";

  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>@media (max-width:560px){.photo{width:100%!important;margin-right:0!important}}</style></head><body style="margin:0;background:#f7f6ee;padding:20px 12px;color:#203e31">
<div style="max-width:600px;margin:auto;background:#fffef8;border:1px solid #d1d5c7;border-radius:10px;padding:26px">
<p style="margin:0 0 4px;font:13px ${sans};${muted}">Hooke weekly · ${formatDay(week)}</p>
<h1 style="margin:0;font:400 31px/1.15 Georgia,serif">${summary}</h1>
${intro ? `<p style="margin:12px 0 0;font:16px/1.55 ${sans}">${e(intro)}</p>` : ""}
${stories.length ? `${heading("News for the site")}<p style="margin:0;font:14px/1.5 ${sans};${muted}">${words.stories}</p>
${stories.map(storyHtml).join("\n")}
${review ? `<p style="margin:24px 0 0"><a href="${e(review)}" style="display:inline-block;padding:14px 22px;border-radius:8px;background:#496446;color:#ffffff;font:600 15px/1 ${sans};text-decoration:none">Choose what goes on the site</a></p>` : ""}` : ""}
${actions.length ? `${heading(words.actionsHeading)}<p style="margin:0;font:14px/1.5 ${sans};${muted}">${words.reply}</p>
${actions.map(actionHtml).join("\n")}` : ""}
${dates.length ? `${heading("Coming up")}${dates.map(dateHtml).join("\n")}` : ""}
<p style="margin:32px 0 0;padding-top:16px;border-top:1px solid #d1d5c7;font:12px/1.5 ${sans};${muted}">${footer}</p>
</div></body></html>`;

  const text = [
    `Hooke weekly, ${formatDay(week)}: ${summary}`,
    intro,
    stories.length && ["NEWS FOR THE SITE", words.stories, ...stories.map((s) => `${s.title}\n${s.topic}, ${formatDay(s.date)}\n${s.summary}\n${s.source}: ${s.url}`), review && `Choose what goes on the site: ${review}`].filter(Boolean).join("\n\n"),
    actions.length && [words.actionsHeading.toUpperCase(), words.reply, ...actions.map((a, n) => `${n + 1}. ${a.title}\n${a.why}\n${a.deadline ? a.deadline + ". " : ""}${a.effort}. ${a.offer}${a.url ? "\n" + a.url : ""}`)].join("\n\n"),
    dates.length && ["COMING UP", ...dates.map((d) => `${d.when}: ${d.what}${d.url ? " " + d.url : ""}`)].join("\n"),
    footer,
  ].filter(Boolean).join("\n\n");

  return { subject: `Hooke weekly: ${summary}`, html, text };
}
