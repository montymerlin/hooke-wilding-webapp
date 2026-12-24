/* global window, document */

// Draws the newest three stories on Discover and the full list on nature-news.html from data/nature-news.js.
(() => {
  const entries = [...(window.__HOOKE_NEWS__ || [])].sort((a, b) => b.date.localeCompare(a.date));
  const latest = document.getElementById("newsLatest");
  const archive = document.getElementById("newsArchive");

  function node(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  }

  // Dates have no time, so format them as UTC to stop them slipping a day in other time zones.
  function format(date, options) {
    return new Date(date + "T00:00:00Z").toLocaleDateString("en-GB", { timeZone: "UTC", ...options });
  }

  function story(entry, heading) {
    const item = node("li", "news-item");
    const meta = node("p", "news-item__meta");
    const time = node("time", "", format(entry.date, { day: "numeric", month: "long" }));
    time.dateTime = entry.date;
    meta.append(node("span", "news-item__topic", entry.topic), time);
    const body = node("div", "news-item__body");
    const source = node("a", "news-item__source", entry.source + " ↗");
    source.href = entry.url;
    source.target = "_blank";
    source.rel = "noopener noreferrer";
    source.setAttribute("aria-label", entry.source + ": " + entry.title + " (opens in a new tab)");
    body.append(node(heading, "news-item__title", entry.title), node("p", "news-item__summary", entry.summary), source);
    item.append(meta, body);
    return item;
  }

  if (latest) latest.append(...entries.slice(0, 3).map(entry => story(entry, "h3")));

  if (archive) {
    const months = new Map();
    entries.forEach(entry => {
      const month = entry.date.slice(0, 7);
      if (!months.has(month)) months.set(month, []);
      months.get(month).push(entry);
    });
    months.forEach((stories, month) => {
      const section = node("section", "news-month");
      const heading = node("h2", "", format(month + "-01", { month: "long", year: "numeric" }));
      heading.id = "news-" + month;
      section.setAttribute("aria-labelledby", heading.id);
      const list = node("ul", "news-list");
      list.append(...stories.map(entry => story(entry, "h3")));
      section.append(heading, list);
      archive.append(section);
    });
  }
})();
