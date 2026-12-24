// The page the weekly email links to.
// GET  lists that week's stories with a tick box each.
// POST puts the ticked ones on the site and takes the rest off. Opening the link changes nothing, so email
// link scanners can't publish anything by visiting it.
import { store, readApproved, updateApproved, briefPath, NEWS_PATH } from "./_lib/store.js";
import { escapeHtml as e, isId, reviewPage, verify } from "./_lib/guestbook.js";
import { formatDay } from "./_lib/news.js";

const page = (title, body, status) => reviewPage(title, body, status, { name: "Nature news", href: "/nature-news.html" });

export async function GET(request) {
  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  const sig = url.searchParams.get("sig");
  const { brief, error } = await load(id, sig);
  if (error) return error;
  try {
    const { data } = await readApproved(NEWS_PATH);
    const live = new Set((data.entries || []).map((story) => story.id));
    return page("Choose this week's news", form(brief, sig, live));
  } catch (err) {
    console.error("news review failed", err);
    return page("Something went wrong", "<p>That didn't load just now. Please try again in a minute.</p>", 502);
  }
}

export async function POST(request) {
  let sent;
  try {
    sent = await request.formData();
  } catch {
    return page("Something went wrong", "<p>That didn't come through. Please go back and try again.</p>", 400);
  }
  const id = sent.get("id");
  const sig = sent.get("sig");
  const { brief, error } = await load(id, sig);
  if (error) return error;

  const ticked = new Set(sent.getAll("story"));
  const offered = new Set(brief.stories.map((story) => story.id));
  const chosen = brief.stories.filter((story) => ticked.has(story.id));
  try {
    await updateApproved((list) => [...chosen, ...list.filter((story) => !offered.has(story.id))].sort((a, b) => b.date.localeCompare(a.date)), NEWS_PATH);
  } catch (err) {
    console.error("news review failed", err);
    return page("Something went wrong", "<p>That didn't work just now. Please try the button again in a minute.</p>", 502);
  }
  const result = chosen.length
    ? `<p class="lead">Thank you. ${chosen.length === 1 ? "One story is" : `${chosen.length} stories are`} on the site.</p><p>It can take a minute to show up. <a href="/nature-news.html">See the news page</a>.</p>`
    : `<p class="lead">None of this week's stories are on the site.</p>`;
  return page("Saved", `${result}<p><a href="/api/news-review?id=${e(id)}&amp;sig=${e(sig)}">Change what's on the site</a></p>`);
}

async function load(id, sig) {
  if (!isId(id) || !verify(id, sig, "news")) {
    return { error: page("Link not recognised", "<p>This link isn't valid. Please use the button in the weekly email.</p>", 403) };
  }
  const found = await store().readJson(briefPath(id)).catch(() => null);
  if (!found) return { error: page("Stories not found", "<p>This week's stories couldn't be found. Please try again in a minute.</p>", 404) };
  return { brief: found.data };
}

function form(brief, sig, live) {
  const liveCount = brief.stories.filter((story) => live.has(story.id)).length;
  const status = liveCount
    ? `${liveCount} of these ${brief.stories.length} ${liveCount === 1 ? "is" : "are"} on the site. Tick or untick to change that.`
    : "None of these are on the site yet. Untick anything you'd rather leave off.";
  const story = (entry) => {
    const src = /^https?:/.test(entry.photo.src) ? entry.photo.src : "/" + entry.photo.src;
    return `<li class="note news-choice"><label>
  <input type="checkbox" name="story" value="${e(entry.id)}"${!liveCount || live.has(entry.id) ? " checked" : ""}>
  <span><img src="${e(src)}" alt="${e(entry.photo.alt)}"><span class="where">${e(entry.topic)} · ${formatDay(entry.date)}</span><strong>${e(entry.title)}</strong>${e(entry.summary)}</span>
</label><a href="${e(entry.url)}" target="_blank" rel="noopener">${e(entry.source)} ↗</a></li>`;
  };
  return `<p class="status">${status}</p>
<form method="post"><input type="hidden" name="id" value="${e(brief.id)}"><input type="hidden" name="sig" value="${e(sig)}">
<ul class="news-choices">${brief.stories.map(story).join("\n")}</ul>
<div class="actions"><button class="btn btn--go">${liveCount ? "Save changes" : "Put the ticked stories on the site"}</button></div></form>`;
}
