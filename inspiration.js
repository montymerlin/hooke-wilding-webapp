/* global window, document */

// Draws the reel on Discover and the shelves on the library page from data/inspiration-data.js.
// Every picture opens a detail view with the trailer or cover and the key takeaway.
(() => {
  const entries = window.__HOOKE_INSPIRATION__ || [];
  const reel = document.getElementById("inspirationReel");
  const films = document.getElementById("inspirationFilms");
  const books = document.getElementById("inspirationBooks");

  function node(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  }

  function link(className, href, text) {
    const element = node("a", className, text);
    element.href = href;
    if (/^https?:/.test(href)) {
      element.target = "_blank";
      element.rel = "noopener noreferrer";
    }
    return element;
  }

  function button(className, label, onClick) {
    const element = node("button", className);
    element.type = "button";
    element.setAttribute("aria-label", label);
    element.addEventListener("click", onClick);
    return element;
  }

  function picture(entry, lazy) {
    const image = node("img");
    image.alt = "";
    image.decoding = "async";
    if (lazy) image.loading = "lazy";
    image.src = "./assets/inspiration/" + entry.id + ".webp";
    return image;
  }

  function playBadge() {
    const badge = node("span", "pick__play", "▶");
    badge.setAttribute("aria-hidden", "true");
    return badge;
  }

  function pick(entry) {
    const item = node("li", "pick pick--" + entry.kind);
    if (entry.coverRatio) item.style.setProperty("--cover-ratio", entry.coverRatio);
    const cover = button("pick__cover", entry.title + ", " + entry.kind + ": open details", () => openDetail(entry));
    cover.append(picture(entry, true));
    if (entry.video) cover.append(playBadge());
    item.append(cover, node("h3", "pick__title", entry.title), node("p", "pick__credit", entry.credit));
    return item;
  }

  function trailer(entry) {
    const stage = node("div", "detail__media detail__media--film");
    const play = button("detail__play", (entry.playLabel || "Play the trailer") + ": " + entry.title, () => {
      // YouTube refuses to embed in pages opened straight from disk.
      if (window.location.protocol === "file:") {
        window.open("https://www.youtube.com/watch?v=" + entry.video, "_blank", "noopener");
        return;
      }
      const frame = node("iframe");
      frame.title = entry.title + " on YouTube";
      frame.allow = "autoplay; encrypted-media; picture-in-picture";
      frame.allowFullscreen = true;
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      frame.src = "https://www.youtube-nocookie.com/embed/" + entry.video + "?autoplay=1&rel=0&playsinline=1";
      stage.replaceChildren(frame);
      frame.focus();
    });
    play.append(picture(entry), playBadge());
    stage.append(play);
    return stage;
  }

  let dialog;
  function openDetail(entry) {
    if (!dialog) {
      dialog = node("dialog", "detail");
      dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });
      // Emptying the dialog stops a trailer that is still playing.
      dialog.addEventListener("close", () => { if (!dialog.open) dialog.replaceChildren(); });
      document.body.append(dialog);
    }
    let media;
    if (entry.video) {
      media = trailer(entry);
    } else {
      media = node("div", "detail__media detail__media--book");
      media.append(picture(entry));
    }
    const text = node("div", "detail__text");
    const title = node("h2", "detail__title", entry.title);
    title.id = "detailTitle";
    dialog.setAttribute("aria-labelledby", title.id);
    const takeaway = node("div", "detail__takeaway");
    takeaway.append(node("h3", "", "Key takeaway"), node("p", "", entry.takeaway));
    text.append(title, node("p", "detail__credit", entry.credit), takeaway, node("p", "detail__summary", entry.summary));
    if (entry.note) {
      const note = node("p", "detail__note", "“" + entry.note + "” ");
      note.append(link("", entry.noteSource, "Julia Hailes"));
      text.append(note);
    }
    text.append(link("detail__link", entry.url, (entry.linkLabel || (entry.kind === "film" ? "Find the film" : "Find the book")) + " ↗"));
    const close = button("detail__close", "Close", () => dialog.close());
    close.textContent = "×";
    dialog.className = "detail detail--" + entry.kind;
    dialog.replaceChildren(close, media, text);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }

  if (reel) {
    reel.append(...entries.filter(entry => entry.reel).map(pick));
    const previous = document.getElementById("reelPrevious");
    const next = document.getElementById("reelNext");
    const move = direction => reel.scrollBy({
      left: direction * reel.clientWidth * 0.7,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
    const updateArrows = () => {
      previous.disabled = reel.scrollLeft < 4;
      next.disabled = reel.scrollLeft + reel.clientWidth > reel.scrollWidth - 4;
    };
    previous.addEventListener("click", () => move(-1));
    next.addEventListener("click", () => move(1));
    reel.addEventListener("scroll", updateArrows, { passive: true });
    window.addEventListener("resize", updateArrows);
    updateArrows();
  }
  if (films) films.append(...entries.filter(entry => entry.kind === "film").map(pick));
  if (books) books.append(...entries.filter(entry => entry.kind === "book").map(pick));
})();
