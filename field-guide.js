(() => {
  const get = (id) => document.getElementById(id);
  const make = (tag, props = {}, ...children) => {
    const element = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
      if (value == null || value === false) continue;
      if (key === "className") element.className = value;
      else if (key === "text") element.textContent = value;
      else if (key in element && typeof value !== "string") element[key] = value;
      else element.setAttribute(key, value);
    }
    element.append(...children.filter((child) => child != null && child !== false));
    return element;
  };
  const placeholder = "./assets/field-guide/placeholder.svg";
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const data = window.__FIELD_GUIDE__;
  if (!data?.species?.length) {
    get("fgList").hidden = false;
    get("fgEmpty").hidden = false;
    get("fgListTitle").textContent = "Species catalogue unavailable";
    return;
  }

  // ---------- Data ----------
  const birdsong = window.__FIELD_GUIDE_BIRDSONG__ || {};
  const extraPhotos = window.__FIELD_GUIDE_PHOTOS__ || {};
  const groups = new Map(data.groups.map((group) => [group.id, group]));
  const places = new Map(data.places.map((place) => [place.id, place]));
  const featureNames = {
    "dead-hedge": "Dead Hedge", "fallen-tree": "Fallen Tree", "giant-chair": "Giant Chair", "hen-henge": "Hen Henge",
    "green-roof": "Green roof", "barn-owl-box": "Barn Owl Box", "monkey-puzzle": "Monkey Puzzle", "tree-lith": "Tree Lith",
    "toad-pond": "Toad Pond", "old-mill-pond": "Old Mill Pond", "orchard": "Orchard", "public-bridleway": "Public Bridleway",
    "wild-veg-garden": "Wild Veg Garden", "wildflower-meadow": "Wildflower Meadow", "insect-homes": "Insect Homes",
    "rats": "Rats", "standing-stones": "Standing Stones", "wild-bees-birds": "Wild Bees & Birds", "our-sweet-track": "Our Sweet Track",
    "the-bat-egg": "The Bat Egg", "hibernaculum": "Hibernaculum",
  };

  function parseMonths(value) {
    if (Array.isArray(value)) return new Set(value);
    if (!value || value === "all") return new Set(value === "all" ? MONTHS.map((_, i) => i + 1) : []);
    const months = new Set();
    for (const part of String(value).split(",")) {
      const [start, end = start] = part.split("-").map(Number);
      for (let m = start, guard = 0; guard < 12; guard++) {
        months.add(m);
        if (m === end) break;
        m = m % 12 + 1;
      }
    }
    return months;
  }

  const species = data.species.map((item) => {
    const song = birdsong[item.id] || {};
    const own = item.photos || [];
    const extra = extraPhotos[item.id] || [];
    // Farm photos lead; then Commons photos. A few legacy covers (such as a shed larval skin) sit after them.
    const photos = (item.leadWithExtraPhotos ? [...extra, ...own] : [...own, ...extra]).map((photo) => ({ kind: "photo", ...photo }));
    const painting = song.painting || item.painting;
    if (painting) photos.push({ kind: "painting", ...painting });
    const months = parseMonths(item.months);
    const best = item.best ? parseMonths(item.best) : months;
    return { ...item, photos, sound: song.sound, fact: song.fact, monthSet: months, bestSet: best };
  }).sort((a, b) => a.commonName.localeCompare(b.commonName, "en"));
  const byId = new Map(species.map((item) => [item.id, item]));
  // Collections of species that haven't been found living at Hooke. Everything else is local.
  const collections = {
    spot: {
      title: "Can you spot it?",
      kicker: "Not yet recorded at Hooke",
      blurb: "Butterflies and moths that could turn up here but haven't been recorded yet. You might be the first.",
      note: "As far as we know, nobody has recorded any of these at Hooke yet. Some live close by, and others could pass through. If you think you've seen one, take a photo and tell the farm.",
      whereLabel: "Where to look at Hooke",
      seeAll: "See all the species to spot in a grid",
      atHooke: true,
    },
    further: {
      title: "Further afield in Dorset",
      kicker: "Beyond the farm",
      blurb: "Heathland, chalk-down and coastal species from elsewhere in the county.",
      note: "Dorset is home to heathland, chalk-down and coastal species that don't live at Hooke. These are some of the county's specialities.",
      whereLabel: "Where in Dorset",
    },
    lost: {
      title: "Lost and returning",
      kicker: "Then, now and next",
      blurb: "Animals and trees that Dorset has lost, is close to losing, or is getting back.",
      note: "Most of these once belonged to this part of the country. Some have gone, some are hanging on, and some are finding their way back. Each page asks what it would take to see them at Hooke.",
      whereLabel: "Where in Dorset today",
    },
  };
  const STATUSES = { gone: "Gone", "hanging-on": "Hanging on", returning: "Returning", debated: "Up for debate" };
  const local = species.filter((item) => !collections[item.range]);
  for (const [range, collection] of Object.entries(collections)) {
    // A species kept in another collection can be one to spot as well.
    collection.species = species.filter((item) => item.range === range || (range === "spot" && item.spot));
  }
  const thisMonth = new Date().getMonth() + 1;

  const coverOf = (item) => item.photos[0]?.src || placeholder;
  // So that searching for "moth" doesn't bring up every butterfly in the shared group.
  const KIND_WORDS = { butterfly: "butterfly butterflies", moth: "moth moths" };
  const searchText = new Map(species.map((item) => [item.id, [
    item.commonName, item.scientificName, KIND_WORDS[item.kind] || groups.get(item.group)?.name, item.notes, item.identification?.text,
    ...(item.watchFor || []), ...Object.values(item.returning || {}), item.spot?.why, STATUSES[item.returning?.status], ...(item.places || []).map((id) => places.get(id)?.name),
  ].join(" ").toLowerCase()]));

  // ---------- Routing ----------
  function readState() {
    const params = new URLSearchParams(location.search);
    const month = params.get("month");
    return {
      species: params.get("species"),
      group: params.get("group"),
      place: params.get("place"),
      month: month === "now" ? thisMonth : Number(month) || null,
      range: params.get("range"),
      q: params.get("q") || "",
      view: params.get("view") === "spotlight" ? "spotlight" : null,
    };
  }
  let state = readState();

  function urlFor(next) {
    const params = new URLSearchParams();
    for (const key of ["group", "place", "range", "month", "q", "view", "species"]) {
      if (next[key]) params.set(key, next[key] === thisMonth && key === "month" && next.monthIsNow ? "now" : next[key]);
    }
    const query = params.toString();
    return "./field-guide.html" + (query ? "?" + query : "");
  }

  function go(next, { replace = false, focus = true } = {}) {
    const url = urlFor(next);
    history[replace ? "replaceState" : "pushState"]({ fieldGuide: true }, "", url);
    state = readState();
    render();
    if (focus) {
      const target = state.species ? get("fgName") : state.group || state.place || state.month || state.range || state.q ? get("fgListTitle") : null;
      if (target) {
        target.setAttribute("tabindex", "-1");
        target.focus({ preventScroll: true });
      }
      window.scrollTo({ top: state.species || target ? Math.max(0, get("fgCrumbs").offsetTop - 90) : 0, behavior: "auto" });
    }
  }

  // Follow internal guide links without reloading the page.
  document.addEventListener("click", (event) => {
    const link = event.target.closest("a[href]");
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin || !url.pathname.endsWith("/field-guide.html")) return;
    event.preventDefault();
    const stay = link.dataset.stay === "true";
    history[stay ? "replaceState" : "pushState"]({ fieldGuide: true }, "", url.pathname.split("/").pop() + url.search);
    state = readState();
    render();
    if (stay) return;
    const target = state.species ? get("fgName") : get("fgListTitle");
    if (!get("fgHome").hidden) window.scrollTo({ top: 0 });
    else {
      target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
      window.scrollTo({ top: Math.max(0, get("fgCrumbs").offsetTop - 90) });
    }
  });
  window.addEventListener("popstate", () => {
    state = readState();
    render();
  });

  const link = (params, ...children) => make("a", { href: urlFor(params) }, ...children);

  // ---------- Lists ----------
  function listFor(current) {
    let items = collections[current.range]?.species || (current.q ? species : local);
    if (current.group) items = items.filter((item) => item.group === current.group);
    if (current.place) items = items.filter((item) => item.places?.includes(current.place));
    if (current.month) items = items.filter((item) => item.bestSet.has(current.month));
    if (current.q) {
      const words = current.q.toLowerCase().split(/\s+/).filter(Boolean);
      items = items.filter((item) => words.every((word) => searchText.get(item.id).includes(word)));
    }
    return items;
  }

  function listContext(current) {
    const parts = [];
    if (collections[current.range]) parts.push(collections[current.range].title);
    if (current.group) parts.push(groups.get(current.group)?.name);
    if (current.place) parts.push(places.get(current.place)?.name);
    if (current.month) parts.push("Best in " + MONTHS[current.month - 1]);
    if (current.q) parts.push("“" + current.q + "”");
    return parts.filter(Boolean);
  }

  // "4-6,8" becomes "Apr–Jun, Aug".
  const shortMonths = (value) => String(value).split(",").map((part) => part.split("-").map((month) => MONTHS[month - 1].slice(0, 3)).join("–")).join(", ");
  const statusTag = (item) => make("span", { className: "guide-tag guide-tag--" + item.returning.status, text: STATUSES[item.returning.status] });

  function card(item, context) {
    const image = make("img", { src: coverOf(item), alt: "", loading: "lazy", decoding: "async" });
    image.onerror = () => { image.onerror = null; image.src = placeholder; };
    const tags = [];
    if (item.recorded) tags.push(make("span", { className: "guide-tag guide-tag--recorded", text: "Recorded at Hooke" }));
    if (context.range === "spot") tags.push(make("span", { className: "guide-tag", text: shortMonths(item.months) }));
    else if (item.range === "spot") tags.push(make("span", { className: "guide-tag guide-tag--spot", text: "Not yet recorded" }));
    if (item.returning && context.range !== "spot") tags.push(statusTag(item));
    if (item.range === "further") tags.push(make("span", { className: "guide-tag", text: "Further afield" }));
    if (item.kind === "moth") tags.push(make("span", { className: "guide-tag", text: "Moth" }));
    if (item.sound) tags.push(make("span", { className: "guide-tag", text: "Song" }));
    return make("a", { className: "guide-card", href: urlFor({ ...context, species: item.id }) },
      make("span", { className: "guide-card__image" }, image),
      make("span", { className: "guide-card__name", text: item.commonName }),
      make("span", { className: "guide-card__latin", text: item.scientificName }),
      tags.length ? make("span", { className: "guide-card__tags" }, ...tags) : null,
    );
  }

  function tile(href, title, blurb, count, images) {
    const art = make("span", { className: "guide-tile__art" });
    for (const src of images.slice(0, 3)) {
      const image = make("img", { src, alt: "", loading: "lazy", decoding: "async" });
      image.onerror = () => image.remove();
      art.append(image);
    }
    return make("a", { className: "guide-tile", href }, art,
      make("span", { className: "guide-tile__text" },
        make("span", { className: "guide-tile__title", text: title }),
        make("span", { className: "guide-tile__count", text: count + " species" }),
        make("span", { className: "guide-tile__blurb", text: blurb })));
  }

  // Prefer species not already shown on another tile, so each tile looks different.
  const usedOnTiles = new Set();
  const pickImages = (items) => {
    const withPhotos = items.filter((item) => item.photos[0]?.kind === "photo");
    const fresh = withPhotos.filter((item) => !usedOnTiles.has(item.id));
    const chosen = [...fresh, ...withPhotos.filter((item) => usedOnTiles.has(item.id))].slice(0, 3);
    chosen.forEach((item) => usedOnTiles.add(item.id));
    return chosen.map(coverOf);
  };

  // "Around now" drifts slowly sideways. It stops while someone hovers, touches,
  // scrolls or tabs into it, when it is off screen, when the visitor prefers
  // reduced motion, or when they press Pause.
  const nowDrift = (() => {
    const strip = get("fgNowStrip");
    const toggle = get("fgNowToggle");
    const speed = 18; // pixels per second
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let position = 0;
    let last = 0;
    let frame = 0;
    let visible = false;
    let hovering = false;
    let focused = false;
    let pausedByUser = false;
    let restUntil = 0;

    const loopWidth = () => {
      const echo = strip.querySelector(".is-echo");
      return echo ? echo.offsetLeft - strip.firstElementChild.offsetLeft : 0;
    };
    const canLoop = () => {
      const originals = strip.querySelectorAll(".guide-card:not(.is-echo)");
      if (originals.length < 3) return false;
      const lastCard = originals[originals.length - 1];
      return lastCard.offsetLeft + lastCard.offsetWidth - originals[0].offsetLeft > strip.clientWidth + 40;
    };
    const running = () => !reduced.matches && !pausedByUser && visible && !hovering && !focused
      && !document.hidden && !get("fgHome").hidden && canLoop();

    function tick(time) {
      frame = 0;
      if (!running()) { last = 0; return; }
      if (time < restUntil) { last = time; frame = requestAnimationFrame(tick); return; }
      const step = last ? Math.min(time - last, 100) / 1000 : 0;
      last = time;
      position += speed * step;
      const width = loopWidth();
      if (width && position >= width) position -= width;
      strip.scrollLeft = position;
      frame = requestAnimationFrame(tick);
    }
    function update() {
      const motion = !reduced.matches && canLoop();
      toggle.hidden = !motion;
      strip.classList.toggle("is-drifting", motion);
      strip.querySelectorAll(".is-echo").forEach((echo) => { echo.hidden = !motion; });
      if (running() && !frame) frame = requestAnimationFrame(tick);
    }

    strip.addEventListener("scroll", () => {
      if (Math.abs(strip.scrollLeft - position) > 2) {
        position = strip.scrollLeft;
        restUntil = performance.now() + 4000;
      }
    }, { passive: true });
    strip.addEventListener("pointerenter", (event) => { if (event.pointerType === "mouse") { hovering = true; update(); } });
    strip.addEventListener("pointerleave", () => { hovering = false; update(); });
    strip.addEventListener("pointerdown", () => { restUntil = performance.now() + 4000; });
    strip.addEventListener("focusin", () => { focused = true; update(); });
    strip.addEventListener("focusout", () => { focused = false; update(); });
    toggle.addEventListener("click", () => {
      pausedByUser = !pausedByUser;
      toggle.textContent = pausedByUser ? "Play" : "Pause";
      toggle.setAttribute("aria-pressed", String(pausedByUser));
      update();
    });
    document.addEventListener("visibilitychange", update);
    reduced.addEventListener?.("change", update);
    window.addEventListener("resize", update);
    new IntersectionObserver((entries) => { visible = entries[0].isIntersecting; update(); }).observe(strip);

    return {
      reset() { position = 0; strip.scrollLeft = 0; requestAnimationFrame(update); },
    };
  })();

  function renderHome() {
    usedOnTiles.clear();
    get("fgNowTitle").textContent = "Around now · " + MONTHS[thisMonth - 1];
    const now = local.filter((item) => item.bestSet.has(thisMonth) && item.bestSet.size < 12);
    get("fgNowNote").textContent = now.length
      ? "Species at their most noticeable this month, from winter visitors to early flowers."
      : "A quiet month. Browse by group or place below.";
    const nowCards = now.map((item) => card(item, { month: thisMonth, monthIsNow: true }));
    // A second, hidden copy lets the strip loop without a jump back to the start.
    const echoes = now.map((item) => {
      const echo = card(item, { month: thisMonth, monthIsNow: true });
      echo.setAttribute("aria-hidden", "true");
      echo.tabIndex = -1;
      echo.classList.add("is-echo");
      return echo;
    });
    get("fgNowStrip").replaceChildren(...nowCards, ...echoes);
    get("fgNowAll").hidden = !now.length;
    nowDrift.reset();

    const tiles = data.groups.map((group) => {
      const items = local.filter((item) => item.group === group.id);
      return tile(urlFor({ group: group.id }), group.name, group.blurb, items.length, pickImages(items));
    });
    for (const [range, collection] of Object.entries(collections)) {
      tiles.push(tile(urlFor({ range }), collection.title, collection.blurb, collection.species.length, pickImages(collection.species)));
    }
    get("fgGroupTiles").replaceChildren(...tiles);

    get("fgPlaceTiles").replaceChildren(...data.places.map((place) => {
      const items = local.filter((item) => item.places?.includes(place.id));
      return tile(urlFor({ place: place.id }), place.name, place.blurb, items.length, pickImages(items));
    }));
  }

  // The list a page belongs to. A species opened on its own (from the map, say)
  // belongs to its group, so it still gets a strip and filters.
  function contextOf(current) {
    const own = { group: current.group, place: current.place, month: current.month, range: current.range, q: current.q };
    if (listContext(own).length) return own;
    const item = current.species && byId.get(current.species);
    if (!item) return own;
    return collections[item.range] ? { ...own, range: item.range } : { ...own, group: item.group };
  }

  function fillSelect(select, allLabel, options, current, key, ctx) {
    select.replaceChildren(make("option", { value: "", text: allLabel }), ...options.map(([value, label]) => {
      const count = listFor({ ...ctx, [key]: value }).length;
      return make("option", { value: String(value), text: label + (count ? "" : " (none)"), disabled: !count && String(current) !== String(value) });
    }));
    select.value = current ? String(current) : "";
  }

  function renderFilters(ctx) {
    fillSelect(get("fgFilterGroup"), "All groups", data.groups.map((group) => [group.id, group.name]), ctx.group, "group", ctx);
    fillSelect(get("fgFilterPlace"), "Anywhere", data.places.map((place) => [place.id, place.name]), ctx.place, "place", ctx);
    fillSelect(get("fgFilterMonth"), "Any month", MONTHS.map((name, index) => [index + 1, index + 1 === thisMonth ? name + " (now)" : name]), ctx.month, "month", ctx);
    get("fgFilterPlace").parentElement.hidden = Boolean(collections[ctx.range] && !collections[ctx.range].atHooke);
  }

  for (const [id, key] of [["fgFilterGroup", "group"], ["fgFilterPlace", "place"], ["fgFilterMonth", "month"]]) {
    get(id).addEventListener("change", (event) => {
      const value = event.target.value;
      const ctx = contextOf(state);
      go({ ...ctx, [key]: key === "month" ? Number(value) || null : value || null, monthIsNow: key === "month" && Number(value) === thisMonth, view: state.species || state.view ? "spotlight" : null, species: null }, { focus: false });
    });
  }

  function choiceFor(item, ctx) {
    const image = make("img", { src: coverOf(item), alt: "", loading: "lazy", decoding: "async" });
    image.onerror = () => { image.onerror = null; image.src = placeholder; };
    return make("a", { className: "guide-choice", role: "listitem", href: urlFor({ ...ctx, species: item.id }), "data-stay": "true", "aria-current": item === selected ? "true" : null },
      image, make("span", { text: item.commonName }));
  }

  function renderList(ctx, items, grid) {
    const group = groups.get(ctx.group);
    const place = places.get(ctx.place);
    get("fgListKicker").textContent = collections[ctx.range] ? collections[ctx.range].kicker : ctx.q ? "Search" : ctx.group && ctx.place ? "Group and place" : ctx.group ? "Group" : ctx.place ? "Place at Hooke" : "Month";
    get("fgListTitle").textContent = listContext(ctx).join(" · ") || "All species";
    get("fgListNote").textContent = collections[ctx.range]
      ? collections[ctx.range].note
      : place?.blurb || group?.blurb || (ctx.month ? "Species at their most noticeable in " + MONTHS[ctx.month - 1] + "." : "");
    const toSpot = ctx.group && !ctx.range && !ctx.q ? collections.spot.species.filter((item) => item.group === ctx.group).length : 0;
    if (toSpot) get("fgListNote").append(" ", link({ range: "spot" }, "Can you spot " + toSpot + " more?"));
    renderFilters(ctx);
    get("fgCount").textContent = items.length === 1 ? "1 species" : items.length + " species";
    get("fgCount").hidden = !items.length;

    const spotlight = get("fgViewSpotlight");
    const gridLink = get("fgViewGrid");
    spotlight.href = urlFor({ ...ctx, monthIsNow: ctx.month === thisMonth, view: state.species ? null : "spotlight", species: state.species });
    gridLink.href = urlFor({ ...ctx, monthIsNow: ctx.month === thisMonth });
    spotlight.setAttribute("aria-current", grid ? "false" : "true");
    gridLink.setAttribute("aria-current", grid ? "true" : "false");

    get("fgGrid").hidden = !grid;
    get("fgBrowser").hidden = grid || !items.length;
    if (grid) get("fgGrid").replaceChildren(...items.map((item) => card(item, { ...ctx, monthIsNow: ctx.month === thisMonth })));
    else {
      const choices = items.map((item) => choiceFor(item, { ...ctx, monthIsNow: ctx.month === thisMonth }));
      get("fgChoices").replaceChildren(...choices);
      const position = items.indexOf(selected);
      for (const [id, delta] of [["fgStripPrevious", -1], ["fgStripNext", 1]]) {
        const anchor = get(id);
        const many = items.length > 1 && position >= 0;
        anchor.toggleAttribute("aria-disabled", !many);
        if (many) anchor.href = urlFor({ ...ctx, monthIsNow: ctx.month === thisMonth, species: items[(position + delta + items.length) % items.length].id });
        else anchor.removeAttribute("href");
      }
      const current = choices[position];
      if (current) requestAnimationFrame(() => {
        const strip = get("fgChoices");
        const left = current.offsetLeft - strip.offsetLeft;
        if (left < strip.scrollLeft || left + current.offsetWidth > strip.scrollLeft + strip.clientWidth) {
          strip.scrollTo({ left: Math.max(0, left - 40), behavior: "smooth" });
        }
      });
    }
    get("fgEmpty").hidden = Boolean(items.length);
  }

  function renderCrumbs(items) {
    const crumbs = get("fgCrumbs");
    const trail = [link({}, "Field guide")];
    const listState = { ...state, species: null, view: null, monthIsNow: state.month === thisMonth };
    const context = listContext(state);
    if (context.length) trail.push(link(listState, context.join(" · ")));
    else if (state.species) {
      const item = byId.get(state.species);
      const collection = collections[item?.range];
      if (item) trail.push(link(collection ? { range: item.range } : { group: item.group }, collection ? collection.title : groups.get(item.group)?.name));
    }
    if (state.species && byId.has(state.species)) trail.push(make("span", { "aria-current": "page", text: byId.get(state.species).commonName }));
    else trail[trail.length - 1] = make("span", { "aria-current": "page", text: trail[trail.length - 1].textContent });
    const list = make("ol");
    for (const item of trail) list.append(make("li", {}, item));
    crumbs.replaceChildren(list);
    crumbs.hidden = trail.length < 2;
    return items;
  }

  // ---------- Species record ----------
  const plate = get("fgPhoto");
  const inspect = get("fgInspect");
  const lens = get("fgLens");
  let selected = null;
  let photoIndex = 0;

  function sourceLink(title, url) {
    if (!url) return document.createTextNode(title);
    return make("a", { href: url, target: url.startsWith("http") ? "_blank" : null, rel: url.startsWith("http") ? "noopener noreferrer" : null, text: title });
  }

  function creditFor(photo) {
    const parts = [];
    if (photo.kind === "painting") parts.push(document.createTextNode(!photo.artist || photo.artist === "Heard a Bird" ? "Painting from Heard a Bird" : photo.artist));
    else if (photo.artist) parts.push(document.createTextNode(photo.artist));
    if (photo.license) parts.push(sourceLink(photo.license, photo.licenseUrl));
    if (photo.sourceUrl) parts.push(sourceLink(photo.kind === "painting" ? "Source" : "Original photograph", photo.sourceUrl));
    const span = make("span");
    parts.forEach((part, i) => {
      if (i) span.append(" · ");
      span.append(part);
    });
    return span;
  }

  function showPhoto(index) {
    photoIndex = index;
    const photo = selected.photos[index];
    get("fgPhotoLabel").textContent = photo ? photo.caption || selected.commonName + (photo.label && photo.label !== "Photo" ? " · " + photo.label.toLowerCase() : "") : "Photograph unavailable";
    get("fgCredit").replaceChildren(...(photo ? creditFor(photo).childNodes : []));
    plate.classList.toggle("is-painting", photo?.kind === "painting");
    inspect.hidden = true;
    plate.onload = () => { inspect.hidden = !photo?.details?.length || !plate.naturalWidth; };
    plate.onerror = () => {
      plate.onerror = null;
      plate.src = placeholder;
      get("fgPhotoLabel").textContent = "Photograph unavailable";
    };
    plate.alt = photo?.alt || (photo ? selected.commonName : "");
    plate.src = photo?.src || placeholder;
    if (plate.complete && plate.naturalWidth) plate.onload();
    for (const [i, button] of [...get("fgThumbs").children].entries()) button.setAttribute("aria-pressed", String(i === index));
  }

  function renderThumbs() {
    const thumbs = get("fgThumbs");
    thumbs.replaceChildren(...selected.photos.map((photo, i) => {
      const image = make("img", { src: photo.src, alt: "", loading: "lazy" });
      const label = photo.kind === "painting" ? "Painting" : photo.label || "Photo " + (i + 1);
      const button = make("button", { type: "button", className: "guide-thumb" + (photo.kind === "painting" ? " is-painting" : ""), "aria-label": label },
        image, make("span", { text: label }));
      button.addEventListener("click", () => showPhoto(i));
      return button;
    }));
    thumbs.hidden = selected.photos.length < 2;
  }

  function showDetail(view, button) {
    const [left, top, width, height] = view.crop;
    const x = plate.naturalWidth * left / 100;
    const y = plate.naturalHeight * top / 100;
    const w = plate.naturalWidth * width / 100;
    const h = plate.naturalHeight * height / 100;
    const rect = get("fgLensRect");
    for (const [key, value] of Object.entries({ x, y, width: w, height: h })) rect.setAttribute(key, value);
    get("fgLensStage").setAttribute("viewBox", [x, y, w, h].join(" "));
    get("fgLensAlt").textContent = selected.commonName + " — " + view.label;
    get("fgLensTitle").textContent = view.label;
    get("fgLensNote").textContent = view.note;
    Object.assign(get("fgLensBounds").style, { left: left + "%", top: top + "%", width: width + "%", height: height + "%" });
    for (const option of get("fgLensChoices").children) option.setAttribute("aria-pressed", String(option === button));
  }

  inspect.addEventListener("click", () => {
    const photo = selected?.photos[photoIndex];
    if (!plate.naturalWidth || !photo?.details?.length) return;
    const image = get("fgLensImage");
    image.setAttribute("href", plate.currentSrc);
    image.setAttribute("width", plate.naturalWidth);
    image.setAttribute("height", plate.naturalHeight);
    get("fgLensMap").src = plate.currentSrc;
    get("fgLensName").textContent = selected.commonName;
    get("fgLensCredit").replaceChildren(...get("fgCredit").cloneNode(true).childNodes);
    const views = [...photo.details, { label: "Whole photograph", crop: [0, 0, 100, 100], note: photo.caption || selected.commonName }];
    const options = get("fgLensChoices");
    options.replaceChildren();
    for (const view of views) {
      const button = make("button", { type: "button", text: view.label });
      button.addEventListener("click", () => showDetail(view, button));
      options.append(button);
    }
    showDetail(views[0], options.firstElementChild);
    lens.showModal();
    lens.scrollTop = 0;
  });
  get("fgCloseLens").addEventListener("click", () => lens.close());
  lens.addEventListener("click", (event) => {
    if (event.target !== lens) return;
    const bounds = lens.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) lens.close();
  });

  const audio = get("fgAudio");
  const play = get("fgPlay");
  function setPlaying(playing) {
    play.setAttribute("aria-pressed", String(playing));
    play.firstElementChild.textContent = playing ? "■" : "▶";
    get("fgPlayLabel").textContent = playing ? "Stop" : "Play its song";
  }
  play.addEventListener("click", () => {
    if (audio.paused) audio.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    else { audio.pause(); audio.currentTime = 0; setPlaying(false); }
  });
  audio.addEventListener("ended", () => setPlaying(false));

  function renderSound() {
    const sound = selected.sound;
    get("fgSound").hidden = !sound;
    audio.pause();
    setPlaying(false);
    if (!sound) { audio.removeAttribute("src"); return; }
    audio.src = sound.src;
    const credit = get("fgSoundCredit");
    credit.replaceChildren("Recording: " + (sound.author || "unknown") + " · ", sourceLink(sound.license || "Licence", sound.licenseUrl), " · ", sourceLink("Source", sound.sourceUrl));
  }

  function renderWhere() {
    const where = get("fgWhere");
    where.replaceChildren();
    const collection = collections[selected.range];
    get("fgWhereLabel").textContent = collection?.whereLabel || "Where at Hooke";
    if (collection && !collection.atHooke) {
      where.textContent = selected.whereInDorset || "Elsewhere in Dorset";
      return;
    }
    const placeLinks = (selected.places || []).map((id) => link({ place: id }, places.get(id)?.name || id));
    placeLinks.forEach((item, i) => { if (i) where.append(" · "); where.append(item); });
    const features = (selected.features || []).filter((id) => featureNames[id]);
    if (features.length) {
      const map = make("span", { className: "guide-where-map" }, "On the map: ");
      features.forEach((id, i) => {
        if (i) map.append(", ");
        map.append(make("a", { href: "./index.html?feature=" + id, text: featureNames[id] }));
      });
      where.append(map);
    }
    if (!where.childNodes.length) where.textContent = "Not recorded";
  }

  // National change in numbers, in words. A change the source can't tell from chance is "none".
  function renderTrend() {
    const wrap = get("fgTrend");
    const trend = selected.trend;
    wrap.hidden = !trend;
    if (!trend) return;
    const period = trend.until ? "between " + trend.since + " and " + trend.until : "since " + trend.since;
    let [label, arrow] = { up: ["Rising", "↗"], down: ["Falling", "↘"], none: ["No clear change", "→"] }[trend.direction];
    let text = "Numbers in " + trend.area + (trend.direction === "none" ? " go up and down, with no clear change " + period
      : (trend.until ? (trend.change > 0 ? " rose " : " fell ") : trend.change > 0 ? " are up " : " are down ") + Math.abs(trend.change) + "% " + period);
    if (trend.until) label = { up: "Rose", down: "Fell", none: label }[trend.direction];
    if (trend.recent) {
      if (trend.direction === "down" && trend.recent > 0) [label, arrow] = ["Fell, now rising", "↗"];
      if (trend.direction === "up" && trend.recent < 0) [label, arrow] = ["Rose, now falling", "↘"];
      text += Math.sign(trend.recent) === Math.sign(trend.change) ? ", and " : ", but ";
      text += (trend.recent > 0 ? "up " : "down ") + Math.abs(trend.recent) + "% in the last ten years";
    }
    wrap.querySelector("dd").replaceChildren(
      make("strong", { className: "guide-trend__label is-" + trend.direction }, make("span", { "aria-hidden": "true", text: arrow }), " " + label),
      make("span", { text: text + "." }));
  }

  function renderReturning() {
    const wrap = get("fgReturning");
    const story = selected.returning;
    wrap.hidden = !story;
    if (!story) return;
    const rows = [["What happened", story.lost], ["Where it is now", story.now], ["What it would take at Hooke", story.needs]];
    wrap.replaceChildren(...rows.map(([label, text]) => make("div", {}, make("dt", { text: label }), make("dd", { text }))));
    if (selected.onFarmMap) wrap.lastElementChild.append(make("dd", {},
      make("a", { className: "guide-map-link", href: "./index.html?missing=" + selected.id + "#farm-map", text: "Find it on the farm map" })));
  }

  function renderSpot() {
    const wrap = get("fgSpot");
    wrap.hidden = !selected.spot;
    if (!selected.spot) return;
    get("fgSpotWhy").textContent = selected.spot.why;
    get("fgSpotEmail").href = "mailto:" + data.sightings.email
      + "?subject=" + encodeURIComponent("Possible sighting: " + selected.commonName)
      + "&body=" + encodeURIComponent(["Species: " + selected.commonName, "Where on the farm: ", "Date and time: ", "What it looked like: ", "", "Please attach a photo if you have one."].join("\r\n"));
  }

  function renderMonths() {
    get("fgSeason").hidden = !selected.monthSet.size;
    const list = get("fgMonths");
    list.replaceChildren(...MONTHS.map((name, i) => {
      const month = i + 1;
      const present = selected.monthSet.has(month);
      const best = present && selected.bestSet.has(month) && selected.bestSet.size < 12;
      const status = best ? "best time to look" : present ? "around" : "not usually seen";
      return make("li", {
        className: [present && "is-present", best && "is-best", month === thisMonth && "is-now"].filter(Boolean).join(" "),
        title: name + ": " + status,
      }, make("span", { "aria-hidden": "true", text: name[0] }), make("span", { className: "guide-sr", text: name + ", " + status }));
    }));
    const notes = get("fgSeasonNotes");
    notes.replaceChildren();
    for (const season of ["Spring", "Summer", "Autumn", "Winter"]) {
      const note = selected.seasonality?.[season];
      if (note) notes.append(make("div", {}, make("dt", { text: season }), make("dd", { text: note })));
    }
  }

  function renderConfused() {
    const wrap = get("fgConfusedWrap");
    const list = get("fgConfused");
    const entries = (selected.confusedWith || []).filter((entry) => byId.has(entry.id));
    wrap.hidden = !entries.length;
    list.replaceChildren(...entries.map((entry) => {
      const other = byId.get(entry.id);
      const image = make("img", { src: coverOf(other), alt: "", loading: "lazy" });
      return make("li", {}, make("a", { href: urlFor({ ...state, species: other.id }) }, image,
        make("span", {}, make("strong", { text: other.commonName }), make("span", { text: entry.tip }))));
    }));
  }

  function renderReferences() {
    const references = get("fgReferences");
    references.replaceChildren();
    if (selected.conservation?.ukGbStatus) {
      references.append(make("dl", {}, make("dt", { text: "Conservation status" }), make("dd", { text: selected.conservation.ukGbStatus })));
    }
    const links = make("ul");
    const sources = [...(selected.sources || [])];
    if (selected.recorded?.url && !sources.some((source) => source.url === selected.recorded.url)) {
      sources.unshift({ title: selected.recorded.title || "Hooke record", url: selected.recorded.url, note: selected.recorded.text });
    }
    if (selected.fact?.url) sources.push({ title: (selected.fact.publisher || "Species profile") + " · " + selected.commonName, url: selected.fact.url, note: "Source of the fact above." });
    for (const source of sources) {
      links.append(make("li", {}, sourceLink(source.title || "Species reference", source.url), source.note ? make("small", { text: source.note }) : null));
    }
    for (const photo of selected.photos) {
      if (photo.kind !== "photo" || !photo.artist) continue;
      links.append(make("li", {}, document.createTextNode("Photo: "), creditFor(photo)));
    }
    references.append(links);
  }

  function renderRecord(items, ctx) {
    get("fgName").textContent = selected.commonName;
    get("fgLatin").textContent = selected.scientificName || "";
    get("fgGroup").textContent = [collections[selected.range]?.title, groups.get(selected.group)?.name].filter(Boolean).join(" · ");
    get("fgNotes").textContent = selected.notes || "";
    const status = get("fgStatus");
    status.hidden = !selected.returning && !selected.spot;
    status.replaceChildren(...[
      selected.returning && statusTag(selected),
      selected.spot && make("span", { className: "guide-tag guide-tag--spot", text: "Not yet recorded at Hooke" }),
    ].filter(Boolean));
    const recorded = get("fgRecorded");
    recorded.hidden = !selected.recorded;
    if (selected.recorded) recorded.replaceChildren(make("strong", { text: "Recorded at Hooke" }), " ", selected.recorded.text);
    const identification = get("fgIdentification");
    identification.hidden = !selected.identification?.text;
    if (!identification.hidden) {
      identification.querySelector("dt").textContent = selected.identification.label || "Identification";
      identification.querySelector("dd").textContent = selected.identification.text;
    }
    get("fgTraits").textContent = (selected.watchFor || []).join(" · ") || "Not recorded";
    const fact = get("fgFact");
    fact.hidden = !selected.fact;
    if (selected.fact) fact.replaceChildren(make("strong", { text: "Did you know? " }), selected.fact.text);
    renderSpot();
    renderReturning();
    renderTrend();
    renderWhere();
    renderMonths();
    renderConfused();
    renderReferences();
    renderSound();
    renderThumbs();
    showPhoto(0);

    const listState = { ...ctx, monthIsNow: ctx.month === thisMonth, species: null };
    const position = items.indexOf(selected);
    const pager = items.length > 1 && position >= 0;
    for (const [id, delta] of [["fgPrevious", -1], ["fgNext", 1]]) {
      const anchor = get(id);
      anchor.hidden = !pager;
      if (pager) anchor.href = urlFor({ ...listState, species: items[(position + delta + items.length) % items.length].id });
    }
    const back = get("fgBack");
    back.href = urlFor(listState);
    back.textContent = collections[ctx.range]?.seeAll || "See all " + listContext(ctx).join(" · ").toLowerCase() + " in a grid";
    document.title = selected.commonName + " — Field guide — Hooke Farm Wilding";
    get("fgAnnounce").textContent = selected.commonName;
  }

  // ---------- Render ----------
  function render() {
    const search = get("fgSearch");
    if (document.activeElement !== search) search.value = state.q;
    if (state.species && !byId.has(state.species)) state.species = null;
    const ctx = contextOf(state);
    const isHome = !listContext(ctx).length;
    const grid = !isHome && state.view !== "spotlight" && !state.species;
    const items = isHome ? [] : listFor(ctx);
    selected = isHome || grid ? null : (state.species ? byId.get(state.species) : items[0]) || null;
    const recordItems = selected && !items.includes(selected) ? [selected] : items;
    renderCrumbs(recordItems);
    get("fgHome").hidden = !isHome;
    get("fgList").hidden = isHome;
    get("fgRecord").hidden = !selected;
    if (isHome) {
      renderHome();
      document.title = "Field guide — Hooke Farm Wilding Portal";
    } else {
      renderList(ctx, items, grid);
      if (!selected) document.title = (listContext(ctx).join(" · ") || "Field guide") + " — Field guide — Hooke Farm Wilding";
    }
    if (selected) renderRecord(recordItems, ctx);
    else { audio.pause(); setPlaying(false); }
  }

  let searchTimer;
  get("fgSearch").addEventListener("input", (event) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      const q = event.target.value.trim();
      go(q ? { q } : {}, { replace: Boolean(state.q), focus: false });
    }, 180);
  });
  get("fgTools").addEventListener("submit", (event) => {
    event.preventDefault();
    const q = get("fgSearch").value.trim();
    go(q ? { q } : {}, { replace: true });
  });

  history.replaceState({ fieldGuide: true }, "", location.href);
  render();
})();
