/* global window, document, URL, Intl */

// Draws the farm stories from data/content-data.js: the featured film and the first reel on Discover,
// and the grouped, searchable page at farm-stories.html. It also makes the film and article cards for events.html. Films play in a dialog and articles open on their own site.
(() => {
  const data = window.__HOOKE_CONTENT__;
  const stories = [data.featured, ...data.items];
  const monthYear = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

  function node(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  }

  const isFilm = story => story.type === "youtube";
  const storyTitle = story => story.displayTitle || story.title;

  function youtubeId(url) {
    const { hostname, pathname, searchParams } = new URL(url);
    return hostname === "youtu.be" ? pathname.slice(1) : searchParams.get("v");
  }

  // One picture with its title, as a link. A credit, a summary and a play button are added when given.
  function card(entry, href, { credit, summary, play } = {}) {
    const item = node("li", "pick pick--story");
    const link = node("a", "story-card");
    link.href = href;
    const cover = node("span", "pick__cover");
    const image = node("img");
    image.alt = "";
    image.decoding = "async";
    image.loading = "lazy";
    image.src = entry.cover;
    cover.append(image);
    if (play) {
      const badge = node("span", "pick__play", "▶");
      badge.setAttribute("aria-hidden", "true");
      cover.append(badge);
    }
    const text = node("div", "story-card__text");
    text.append(node("h3", "pick__title", storyTitle(entry)));
    if (credit) text.append(node("p", "pick__credit", credit));
    if (summary) text.append(node("p", "story-card__summary", summary));
    link.append(cover, text);
    item.append(link);
    return item;
  }

  function storyCard(story, { lead, summary } = {}) {
    const film = isFilm(story);
    const item = card(story, story.url, {
      credit: (film ? "Film" : "Article") + " · " + monthYear.format(new Date(story.date)),
      summary: (lead || summary) && story.summary,
      play: film,
    });
    if (lead) item.classList.add("pick--lead");
    const link = item.firstElementChild;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    if (film) playsInDialog(link, story);
    return item;
  }

  const placeCard = place => card(place, "./?feature=" + place.id, { summary: place.summary });

  // Films
  const modal = document.getElementById("videoModal");
  const frame = document.getElementById("videoFrame");

  function playsInDialog(link, story) {
    link.addEventListener("click", event => {
      // Pages opened straight from disk can't embed YouTube, so the link opens it there instead.
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || window.location.protocol === "file:") return;
      event.preventDefault();
      document.getElementById("videoModalTitle").textContent = storyTitle(story);
      document.getElementById("videoModalMeta").textContent = [story.author, monthYear.format(new Date(story.date))].join(" · ");
      document.getElementById("videoModalOpen").href = story.url;
      frame.src = "https://www.youtube.com/embed/" + youtubeId(story.url) + "?autoplay=1&rel=0&playsinline=1&origin=" +
        encodeURIComponent(window.location.origin);
      modal.showModal();
    });
  }

  document.getElementById("videoModalClose").addEventListener("click", () => modal.close());
  modal.addEventListener("click", event => { if (event.target === modal) modal.close(); });
  // Clearing the frame stops the film. A film opened straight after closing another must keep playing.
  modal.addEventListener("close", () => { if (!modal.open) frame.src = "about:blank"; });

  // The events page puts films and articles beside the event they belong to.
  window.hookeStoryCard = id => storyCard(stories.find(story => story.id === id));

  // Discover
  const featured = document.getElementById("featuredCard");
  if (featured) playsInDialog(featured, data.featured);
  const reel = document.getElementById("farmReel");
  if (reel) reel.append(...data.reel.map(id => storyCard(stories.find(story => story.id === id), { summary: true })));

  // The full page
  const groups = document.getElementById("storyGroups");
  if (!groups) return;
  const search = document.getElementById("storySearch");
  const status = document.getElementById("storySearchStatus");

  function shelf(title, accent, cards) {
    const section = node("section", "shelf");
    const heading = node("h2", "", title + " ");
    heading.append(node("i", "", accent));
    const list = node("ul", "shelf__stories");
    list.append(...cards);
    section.append(heading, list);
    return section;
  }

  function draw() {
    const words = search.value.toLowerCase().split(/\s+/).filter(Boolean);
    const matches = entry => {
      const kind = entry.type ? (isFilm(entry) ? "film" : "article") : "place";
      const text = [entry.title, entry.displayTitle, entry.summary, kind, ...(entry.tags || [])].join(" ").toLowerCase();
      return words.every(word => text.includes(word));
    };
    let found = 0;
    const sections = [];
    for (const group of data.groups) {
      const shown = stories.filter(story => story.group === group.id && matches(story));
      found += shown.length;
      if (shown.length) sections.push(shelf(group.title, group.accent, shown.map((story, index) => storyCard(story, { lead: group.lead && !words.length && index === 0 }))));
    }
    const places = data.places.filter(matches);
    found += places.length;
    if (places.length) {
      const section = shelf("Places to", "find", places.map(placeCard));
      const more = node("p", "reel__more shelf__more");
      const link = node("a", "", "See every place on the map →");
      link.href = "./";
      more.append(link);
      section.append(more);
      sections.push(section);
    }
    groups.replaceChildren(...sections);
    status.textContent = !words.length ? "" : found ? found + (found === 1 ? " match" : " matches") : "Nothing found. Try another word.";
  }

  search.addEventListener("input", draw);
  draw();
})();
