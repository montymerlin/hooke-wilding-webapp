/* global window, document, ResizeObserver */

// Draws the events page from data/events-data.js. Films and articles come from data/content-data.js, through content.js.
(() => {
  const events = window.HOOKE_EVENTS;

  function node(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  }

  function picture(photo, className, lazy) {
    const figure = node("figure", className);
    const image = node("img");
    image.width = photo.width;
    image.height = photo.height;
    image.alt = photo.alt;
    image.decoding = "async";
    if (lazy) image.loading = "lazy";
    image.src = photo.src;
    figure.append(image);
    if (photo.caption) figure.append(node("figcaption", "", photo.caption));
    return figure;
  }

  function quote({ text, by, url }) {
    const figure = node("figure", "event__quote");
    const source = node("figcaption");
    const link = node("a", "", by);
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    source.append(link);
    figure.append(node("blockquote", "", "“" + text + "”"), source);
    return figure;
  }

  function programme(lists) {
    const grid = node("div", "event__programme");
    for (const { title, items } of lists) {
      const part = node("div");
      const list = node("ul");
      for (const [name, detail] of items) {
        const item = node("li");
        item.append(node("span", "", name));
        if (detail) item.append(node("small", "", detail));
        list.append(item);
      }
      part.append(node("h3", "", title), list);
      grid.append(part);
    }
    return grid;
  }

  function strip(photos, name) {
    const list = node("ul", "event__strip");
    list.tabIndex = 0; // So the strip can be scrolled with the arrow keys.
    list.setAttribute("aria-label", "Photographs from the " + name);
    for (const photo of photos) {
      const item = node("li");
      item.style.setProperty("--shape", photo.width / photo.height);
      item.append(picture(photo, "", true));
      list.append(item);
    }
    // Arrows for people using a mouse. Everyone else can swipe, or use the arrow keys.
    const wrap = node("div", "event__photos");
    const arrows = [[-1, "←", "Back through the photographs"], [1, "→", "More photographs"]].map(([direction, sign, label]) => {
      const button = node("button", "event__arrow", sign);
      button.type = "button";
      button.setAttribute("aria-label", label);
      button.addEventListener("click", () => list.scrollBy({
        left: direction * list.clientWidth * .7,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      }));
      return button;
    });
    const update = () => {
      arrows[0].hidden = list.scrollLeft < 4;
      arrows[1].hidden = list.scrollLeft + list.clientWidth > list.scrollWidth - 4;
    };
    list.addEventListener("scroll", update, { passive: true });
    new ResizeObserver(update).observe(list);
    wrap.append(list, ...arrows);
    return wrap;
  }

  function section(event, index) {
    const element = node("section", "event");
    element.id = event.id;
    element.setAttribute("aria-labelledby", event.id + "-title");

    const top = node("div", "event__top");
    const story = node("div", "event__story");
    const heading = node("h2", "", event.title + " ");
    heading.id = event.id + "-title";
    heading.append(node("i", "", event.accent));
    story.append(node("p", "event__date", event.date), heading, node("p", "event__lead", event.lead));
    story.append(...(event.more || []).map(text => node("p", "", text)));
    const facts = node("dl", "event__facts");
    for (const [label, text] of event.facts || []) facts.append(node("dt", "", label), node("dd", "", text));
    if (facts.childElementCount) story.append(facts);
    const side = node("div", "event__side");
    side.append(picture(event.photo, "event__photo", index > 0));
    if (event.quote) side.append(quote(event.quote));
    top.append(story, side);
    element.append(top);

    if (event.photos && event.photos.length) element.append(strip(event.photos, event.name));
    if (event.programme) element.append(programme(event.programme));
    if (event.stories) {
      const films = node("ul", "event__films");
      films.append(...event.stories.map(window.hookeStoryCard));
      element.append(films);
    }
    return element;
  }

  document.getElementById("eventList").append(...events.map(section));
  document.getElementById("eventIndex").append(...events.map(event => {
    const item = node("li");
    const link = node("a");
    link.href = "#" + event.id;
    link.append(node("span", "", event.name), node("small", "", event.short));
    item.append(link);
    return item;
  }));

  // The events are drawn after the page loads, so a link straight to one has to be followed again.
  if (window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView();

  // Bunting like the strings across the yard at the Wilding Weekends, which were made from striped kikoy cloth.
  const bunting = document.getElementById("bunting");
  const SVG = "http://www.w3.org/2000/svg";
  const cloths = [
    ["#b5364b", "#f0c9a0", "#7b2440"], ["#1f5f78", "#e9e2c8", "#123a55"], ["#d9683c", "#f6d58b", "#a63d2b"],
    ["#2f8a86", "#f3e8cf", "#1c5a5c"], ["#c9527c", "#f8dcc8", "#7d2a56"], ["#2b3d6b", "#d8a24a", "#1a2648"],
  ];
  const draw = (tag, attributes) => {
    const element = document.createElementNS(SVG, tag);
    for (const name in attributes) element.setAttribute(name, attributes[name]);
    return element;
  };

  function hang() {
    const width = bunting.clientWidth;
    const height = bunting.clientHeight;
    const svg = draw("svg", { width, height, viewBox: `0 0 ${width} ${height}` });
    const size = Math.max(26, Math.min(40, width / 26));
    const defs = draw("defs", {});
    cloths.forEach(([base, stripe, edge], index) => {
      const pattern = draw("pattern", { id: "cloth" + index, width: size, height: size * 2, patternUnits: "userSpaceOnUse", x: -size / 2 });
      pattern.append(draw("rect", { width: size, height: size * 2, fill: base }));
      for (const [x, w, fill] of [[.08, .1, edge], [.27, .05, stripe], [.42, .16, edge], [.48, .04, stripe], [.68, .05, stripe], [.82, .1, edge]]) {
        pattern.append(draw("rect", { x: x * size, width: w * size, height: size * 2, fill }));
      }
      defs.append(pattern);
    });
    svg.append(defs);
    // Each string sags between two points, given as shares of the width and height.
    const strings = [[-.02, .02, .56, .1, .5, 2], [.4, -.05, 1.03, .3, .42, 0]];
    for (const [x1, y1, x2, y2, sag, start] of strings) {
      const at = t => [(x1 + (x2 - x1) * t) * width, (y1 + (y2 - y1) * t + 4 * sag * t * (1 - t)) * height * .8];
      const points = Array.from({ length: 41 }, (_, i) => at(i / 40).map(n => n.toFixed(1)).join(" "));
      svg.append(draw("path", { d: "M" + points.join("L"), fill: "none", stroke: "#6d6a58", "stroke-width": 1.2 }));
      const count = Math.floor((x2 - x1) * width / (size * 1.42));
      for (let i = 0; i < count; i += 1) {
        const t = (i + .5) / count;
        const [x, y] = at(t);
        const [ax, ay] = at(t + .01);
        const place = draw("g", { transform: `translate(${x} ${y}) rotate(${Math.atan2(ay - y, ax - x) * 180 / Math.PI * .8})` });
        const flag = draw("path", { d: `M${-size / 2} 0H${size / 2}L0 ${size * 1.35}Z`, fill: `url(#cloth${(i * 5 + start) % cloths.length})`, class: "bunting__flag" });
        flag.style.animationDelay = -(i * .37 % 4) + "s";
        place.append(flag);
        svg.append(place);
      }
    }
    bunting.replaceChildren(svg);
  }
  hang();
  let hungAt = bunting.clientWidth;
  window.addEventListener("resize", () => {
    if (bunting.clientWidth === hungAt) return;
    hungAt = bunting.clientWidth;
    hang();
  });
})();
