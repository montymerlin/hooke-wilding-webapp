/* global window, document */

// Draws the newest eight stories on Discover and the full list on nature-news.html. Stories come from
// data/nature-news.js and from those approved through the weekly email (/api/news).
(async () => {
  const written = window.__HOOKE_NEWS__ || [];
  // If the approved stories are slow or can't be reached, show the ones in the file.
  const approved = await fetch("./api/news", { signal: AbortSignal.timeout(3000) })
    .then(response => (response.ok ? response.json() : { entries: [] }))
    .then(data => data.entries)
    .catch(() => []);
  const seen = new Set(written.map(entry => entry.id));
  const entries = [...written, ...approved.filter(entry => !seen.has(entry.id))].sort((a, b) => b.date.localeCompare(a.date));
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

  function link(text, href) {
    const element = node("a", "", text);
    element.href = href;
    element.target = "_blank";
    element.rel = "noopener noreferrer";
    return element;
  }

  // Our own photos carry only a name; borrowed ones link to the original and its licence.
  function picture(photo) {
    const figure = node("figure", "news-item__photo");
    const image = node("img");
    image.src = photo.src;
    image.alt = photo.alt;
    image.loading = "lazy";
    image.decoding = "async";
    const caption = node("figcaption", "", photo.caption + ". Photo: ");
    caption.append(photo.sourceUrl ? link(photo.artist, photo.sourceUrl) : photo.artist);
    if (photo.license) caption.append(", ", link(photo.license, photo.licenseUrl));
    figure.append(image, caption);
    return figure;
  }

  function story(entry, heading) {
    const item = node("li", "news-item");
    const meta = node("p", "news-item__meta");
    const time = node("time", "", format(entry.date, { day: "numeric", month: "long" }));
    time.dateTime = entry.date;
    meta.append(node("span", "news-item__topic", entry.topic), time);
    const body = node("div", "news-item__body");
    const source = link(entry.source + " ↗", entry.url);
    source.className = "news-item__source";
    source.setAttribute("aria-label", entry.source + ": " + entry.title + " (opens in a new tab)");
    body.append(node(heading, "news-item__title", entry.title), node("p", "news-item__summary", entry.summary), source);
    item.append(picture(entry.photo), meta, body);
    return item;
  }

  if (latest) latest.append(...entries.slice(0, 8).map(entry => story(entry, "h3")));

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
