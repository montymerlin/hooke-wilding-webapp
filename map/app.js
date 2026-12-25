// Hooke from above: a MapLibre map painted from open data, with a few simple ways of seeing.
{
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const still = matchMedia("(prefers-reduced-motion:reduce)").matches;
const small = () => innerWidth <= 700;
const url = (p) => new URL(`${p}?v=1`, document.baseURI).href; // pictures and data are kept for a year, so raise this number when any of them change
const get = async (u, left = 3) => { // one dropped file shouldn't spoil the map, so ask again before giving up
  try { const r = await fetch(u); if (!r.ok) throw Error(`${r.status} ${u}`); return r; } catch (e) { if (!left) throw e; await new Promise((go) => setTimeout(go, 1200)); return get(u, left - 1); }
};
const json = (n) => get(url(`data/${n}`)).then((r) => r.json());
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/* Some private browsers blur what a page reads back from a canvas. These pictures hold heights, where a small blur is a false cliff, so check first and go round it. */
const blurred = (() => {
  const c = new OffscreenCanvas(5, 5), x = c.getContext("2d", { willReadFrequently: true }); for (let i = 0; i < 25; i++) { x.fillStyle = `rgb(${i * 10},${i * 5},${255 - i * 9})`; x.fillRect(i % 5, i / 5 | 0, 1, 1); }
  const d = x.getImageData(0, 0, 5, 5).data; for (let i = 0; i < 25; i++) if (d[i * 4] !== i * 10 || d[i * 4 + 1] !== i * 5 || d[i * 4 + 2] !== 255 - i * 9) return true; return false;
})();
const pixels = async (name) => { // read a data picture back as numbers
  const b = await createImageBitmap(await (await get(url(`img/${name}`))).blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" }), w = b.width, h = b.height;
  if (blurred && window.VideoFrame) {
    const f = new VideoFrame(b, { timestamp: 0 }), order = f.format || "", d = new Uint8ClampedArray(w * h * 4);
    if (/^(RGB|BGR)/.test(order)) {
      await f.copyTo(d, { layout: [{ offset: 0, stride: w * 4 }] }); f.close();
      if (order[0] === "B") for (let i = 0; i < d.length; i += 4) { const t = d[i]; d[i] = d[i + 2]; d[i + 2] = t; }
      return { w, h, d };
    }
    f.close();
  }
  const c = new OffscreenCanvas(w, h), x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(b, 0, 0);
  return { w, h, d: x.getImageData(0, 0, w, h).data };
};

/* ---------- terrain: six sheets of heights, detailed near the farm and coarser further out ---------- */
let boxes, sheets; // sheets: zoom -> [first column, first row, columns, rows] of 512-pixel squares
const sheet = {};
async function demPixels(z, x, y) { // heights of one square, or null where we hold none
  const s = sheets[z]; if (!s || x < s[0] || y < s[1] || x >= s[0] + s[2] || y >= s[1] + s[3]) return null;
  const p = await (sheet[z] ??= pixels(`dem_${z}.webp`)), e = new Float32Array(512 * 512), ox = (x - s[0]) * 512, oy = (y - s[1]) * 512;
  for (let j = 0, k = 0; j < 512; j++) for (let i = ((oy + j) * p.w + ox) * 4, n = i + 2048; i < n; i += 4) e[k++] = p.d[i] * 256 + p.d[i + 1] + p.d[i + 2] / 256 - 32768;
  return e;
}
async function demTile({ url: u }) {
  const [z, x, y] = u.split("://")[1].split("/").map(Number);
  const out = new ImageData(512, 512), put = (i, h) => { const v = h + 32768; out.data[i * 4] = v >> 8; out.data[i * 4 + 1] = v & 255; out.data[i * 4 + 2] = (v % 1) * 256; out.data[i * 4 + 3] = 255; };
  let up = 0, src = null;
  while (!(src = await demPixels(z - up, x >> up, y >> up)) && z - up > 7) up++;
  const n = 512 >> up, ox = (x & ((1 << up) - 1)) * n, oy = (y & ((1 << up) - 1)) * n;
  for (let j = 0; j < 512; j++) for (let i = 0; i < 512; i++) {
    if (!src) { put(j * 512 + i, 0); continue; }
    if (!up) { put(j * 512 + i, src[j * 512 + i]); continue; }
    const fx = clamp(ox + (i + .5) / 2 ** up - .5, 0, 511), fy = clamp(oy + (j + .5) / 2 ** up - .5, 0, 511);
    const a = fx | 0, b = fy | 0, p = fx - a, q = fy - b, c = Math.min(511, a + 1), d = Math.min(511, b + 1);
    put(j * 512 + i, (src[b * 512 + a] * (1 - p) + src[b * 512 + c] * p) * (1 - q) + (src[d * 512 + a] * (1 - p) + src[d * 512 + c] * p) * q);
  }
  return { data: await createImageBitmap(out, { premultiplyAlpha: "none", colorSpaceConversion: "none" }) };
}

/* ---------- start ---------- */
const bar = $("#bar"); let steps = 0; const step = () => { bar.style.width = `${Math.min(100, ++steps * 9)}%`; };
let map, standing, aerial = "", year = "2014", lens = "home", place = null, flow = null, canopy = null, parcels = null, drops = 0;
const markers = [];

(async () => {
  for (const z of [15, 14, 12]) sheet[z] = pixels(`dem_${z}.webp`); // the first view needs these, so ask for them straight away
  const pictures = Promise.all(["trees.png", "roofs.png"].map(pixels));
  const names = ["boxes.json", "dem.json", "farm.json", "streams.json", "ponds.json", "river_lines.json", "roads.json", "standing.json", "basins.json"];
  const [bx, sh, farm, streams, ponds, rivers, roads, info, basins] = await Promise.all(names.map((n) => json(n).then((d) => { step(); return d; })));
  const [trees, roofs] = await pictures, LIFT = 1.45; // how much the hills are raised
  standing = new Standing({ box: bx.L3, info, trees, roofs, exaggeration: LIFT, phone: small() });
  boxes = bx; sheets = sh;
  maplibregl.addProtocol("dem", demTile);
  const s = small() ? "_s" : "";
  const quad = ([w, so, e, n]) => [[w, n], [e, n], [e, so], [w, so]];
  const image = (name, box) => ({ type: "image", url: url(`img/${name}.webp`), coordinates: quad(boxes[box]) });
  const raster = (id, o = 1, extra = {}) => ({ id, type: "raster", source: id, paint: { "raster-opacity": o, "raster-fade-duration": 0 }, ...extra });
  const line = (id, source, color, width, extra = {}) => ({ id, type: "line", source, layout: { "line-cap": "round", "line-join": "round", ...extra.layout }, paint: { "line-color": color, "line-width": width, ...extra.paint }, ...(extra.filter && { filter: extra.filter }), ...(extra.minzoom && { minzoom: extra.minzoom }), ...(extra.maxzoom && { maxzoom: extra.maxzoom }) });
  const geo = (data, extra) => ({ type: "geojson", data, ...extra });
  const zoomed = (...st) => ["interpolate", ["exponential", 1.7], ["zoom"], ...st];
  const none = { type: "FeatureCollection", features: [] };

  map = new maplibregl.Map({
    container: "map", attributionControl: false, canvasContextAttributes: { antialias: !small() }, maxPitch: 72, minZoom: 7.6, maxZoom: 18.2, renderWorldCopies: false,
    maxBounds: [[-3.6, 50.25], [-1.45, 51.5]], pixelRatio: Math.min(devicePixelRatio || 1, small() ? 1.75 : 2),
    center: still ? VIEWS.farm.center : [-2.655, 50.79], zoom: still ? 16.1 : 11.2, pitch: still ? 58 : 30, bearing: still ? -14 : 12,
    style: {
      version: 8,
      sources: {
        dem: { type: "raster-dem", tiles: ["dem://{z}/{x}/{y}"], tileSize: 512, encoding: "terrarium", minzoom: 7, maxzoom: 15 },
        paint1: image(`paint_L1${s}`, "L1"), paint2: image(`paint_L2${s}`, "L2"), paint3: image(`paint_L3${s}`, "L3"), paint4: image(`paint_L4${s}`, "L4"),
        streams: geo(streams), ponds: geo(ponds), rivers: geo(rivers), roads: geo(roads), farm: geo(farm), basins: geo(basins),
        links: geo(none), parcels: geo(none), parcel: geo(none), drop: geo(none, { lineMetrics: true }), bead: geo(none),
      },
      layers: [
        { id: "bg", type: "background", paint: { "background-color": "#f7f6ee" } },
        raster("paint1"), raster("paint2", ["interpolate", ["linear"], ["zoom"], 9.7, 0, 11, 1]), raster("paint3", ["interpolate", ["linear"], ["zoom"], 11.6, 0, 12.8, 1]), raster("paint4", ["interpolate", ["linear"], ["zoom"], 14, 0, 14.8, 1], { minzoom: 14 }),
        { id: "basin-fill", type: "fill", source: "basins", filter: ["in", ["get", "name"], ["literal", ["Frome", "Brit", "Parrett", "Axe"]]], paint: { "fill-color": ["match", ["get", "name"], "Frome", "#2f7d9a", "Brit", "#c0663f", "Parrett", "#7b6aa6", "#d3a43b"], "fill-opacity": 0 } },
        line("basin-line", "basins", "#fffef8", zoomed(8, 1.2, 14, 4), { filter: ["in", ["get", "name"], ["literal", ["Frome", "Brit", "Parrett", "Axe"]]], paint: { "line-opacity": 0 } }),
        line("rivers", "rivers", "#4d93ac", zoomed(8, 1.1, 11, 3), { maxzoom: 11.2 }),
        line("streams", "streams", "#4d93ac", ["interpolate", ["exponential", 1.7], ["zoom"], 10, ["interpolate", ["linear"], ["get", "a"], 0, .2, 2, 2.2], 16, ["interpolate", ["linear"], ["get", "a"], -1, 1.4, 1, 6, 2, 14]], { minzoom: 10.2 }),
        { id: "ponds", type: "fill", source: "ponds", minzoom: 11, paint: { "fill-color": "#7fb6c6", "fill-outline-color": "#4d93ac" } },
        line("roads", "roads", ["match", ["get", "r"], 6, "#e9dcc6", 7, "#efe6d2", "#fdf9ec"], ["interpolate", ["exponential", 1.7], ["zoom"], 10, ["match", ["get", "r"], 1, 1.6, 2, 1, 3, .8, .2], 16, ["match", ["get", "r"], 1, 11, 2, 9, 3, 8, 4, 6, 5, 3.6, 6, 2.6, 1.2]], { minzoom: 10.4, paint: { "line-opacity": .9 } }),
        { id: "parcel-fill", type: "fill", source: "parcel", paint: { "fill-color": ["case", ["get", "me"], "#fffef8", "#2f7d9a"], "fill-opacity": ["case", ["get", "me"], .5, .3] } },
        line("parcel-lines", "parcels", "#8c4938", zoomed(12, .5, 17, 2.2), { minzoom: 11.6, paint: { "line-opacity": 0 } }), line("parcel-line", "parcel", "#8c4938", 3.2, { filter: ["==", ["get", "me"], true] }),
        line("farm-glow", "farm", "#fffef8", zoomed(12, 2, 17, 9), { minzoom: 11.6, paint: { "line-opacity": .75, "line-blur": 1.5 } }),
        line("farm-line", "farm", "#8c4938", zoomed(12, 1.2, 17, 3), { minzoom: 11.6, paint: { "line-dasharray": [2.2, 1.6] } }),
        line("links", "links", "#3e7a52", 2.4, { paint: { "line-dasharray": [.2, 2.2], "line-opacity": .95 } }),
        line("drop-under", "drop", "#fffef8", 8, { paint: { "line-opacity": .85 } }), line("drop-line", "drop", "#2f7d9a", 4.5),
        { id: "bead", type: "circle", source: "bead", paint: { "circle-radius": 8, "circle-color": "#2f7d9a", "circle-stroke-color": "#fffef8", "circle-stroke-width": 3, "circle-pitch-alignment": "viewport" } },
      ],
      terrain: { source: "dem", exaggeration: LIFT },
      sky: { "sky-color": "#cfe3ea", "horizon-color": "#f7f6ee", "fog-color": "#f7f6ee", "fog-ground-blend": .72, "horizon-fog-blend": .7, "sky-horizon-blend": .8, "atmosphere-blend": 0 },
      light: { anchor: "map", position: [1.4, 315, 40], color: "#fff6e2", intensity: .42 },
    },
  });
  map.touchZoomRotate.enable(); map.keyboard.enable();
  window.hooke = map;
  map.on("sourcedata", (e) => { if (e.isSourceLoaded && e.sourceDataType !== "metadata") step(); });
  const tries = {};
  map.on("error", (e) => {
    console.warn(e.error?.message || e);
    const s = e.sourceId && map.getSource(e.sourceId); if (s?.type !== "image" || (tries[e.sourceId] = (tries[e.sourceId] || 0) + 1) > 3) return;
    setTimeout(() => s.updateImage({ url: s.url }), 1200 * tries[e.sourceId]);
  });

  const lazy = (id, name, box, before) => { if (!map.getSource(id)) { map.addSource(id, image(name, box)); map.addLayer(raster(id, 0), before); } };
  const layers = {
    ground: () => { lazy("ground2", `ground_L2${s}`, "L2", "basin-fill"); lazy("ground3", `ground_L3${s}`, "L3", "basin-fill"); },
    trees: () => { layers.ground(); lazy("trees2", "trees_L2_s", "L2", "basin-fill"); lazy("trees3", `trees_L3${s}`, "L3", "basin-fill"); },
    sat: () => {
      const under = map.getLayer("ground2") ? "ground2" : "basin-fill"; // the bare ground can then be drawn over the pictures from the air
      lazy("sat2", `sat_L2${s}`, "L2", under); lazy("sat3", "sat_L3", "L3", under); ["sat2", "sat3"].forEach((i) => map.setPaintProperty(i, "raster-saturation", year === "2014" ? -.5 : -.2)); // calmer beside the winter photograph
      if (year === "2014") ["1", "2", "3"].forEach((n) => lazy(`photo${n}`, `photo_P${n}${s}`, `P${n}`, under));
    },
  };
  const fade = (id, prop, v) => { if (map.getLayer(id)) { map.setPaintProperty(id, `${prop}-transition`, { duration: still ? 0 : 500 }); map.setPaintProperty(id, prop, v); } };
  const lift = (v) => { ["ground2", "ground3"].forEach((i) => { map.setPaintProperty(i, "raster-opacity-transition", { duration: 0 }); map.setPaintProperty(i, "raster-opacity", v); }); stand(v, true); };
  const stand = (v = 0, quick = still) => { const up = aerial === "2014" ? 0 : 1 - v; standing.set({ grow: up, roof: up }, quick); }; // the photograph has its own trees and roofs

  /* camera */
  const pad = () => small() ? { top: 60, bottom: $("#panel").offsetHeight * .9, left: 0, right: 0 } : { top: 40, bottom: 20, left: Math.min(400, innerWidth * .36), right: 0 };
  const fly = (v, ms = 2600) => { const o = { ...v, padding: pad() }; if (small() && v.zoom) o.zoom = v.zoom - .55; still ? map.jumpTo(o) : map.flyTo({ ...o, duration: ms, curve: 1.3, essential: true }); };
  const markScale = () => {
    const z = map.getZoom() + (small() ? .55 : 0), k = z > 14.9 ? "farm" : z > 12.7 ? "valley" : z > 10.2 ? "river" : "sea";
    $$("#scale button").forEach((b) => b.setAttribute("aria-current", b.dataset.scale === k));
    markers.forEach((m) => { const on = m.show(map.getZoom()); if (on !== m.on) { m.on = on; on ? m.mk.addTo(map) : m.mk.remove(); } });
  };
  $$("#scale button").forEach((b) => b.onclick = () => {
    if (lens === "home") { const c = SCALES[b.dataset.scale]; show(`<h2>${esc(c.title)}</h2>${c.body}${tail(c.how)}`); }
    fly(VIEWS[b.dataset.scale]);
  });

  /* pins and names */
  const FARM = PLACES[0].at;
  const km = (a, b) => { const r = Math.PI / 180, x = (b[0] - a[0]) * r * Math.cos((a[1] + b[1]) / 2 * r), y = (b[1] - a[1]) * r; return Math.hypot(x, y) * 6371; };
  PLACES.forEach((p) => {
    const el = document.createElement("button"); el.type = "button"; el.className = `pin ${p.kind}`; el.dataset.id = p.id;
    el.innerHTML = `<i></i><span>${esc(p.name)}</span>`; el.onclick = (e) => { e.stopPropagation(); openPlace(p); };
    const mk = new maplibregl.Marker({ element: el, anchor: "left", offset: [-9, 0], opacityWhenCovered: ".25" }).setLngLat(p.at);
    markers.push({ mk, on: false, show: (z) => p.kind === "farm" ? z < 15.2 : lens === p.kind && z > 11 });
  });
  TAGS.forEach((t) => {
    const el = document.createElement("div"); el.className = `tag${t.sea ? " sea" : t.lens ? "" : " town"}`; el.textContent = t.text;
    markers.push({ mk: new maplibregl.Marker({ element: el, opacityWhenCovered: ".3" }).setLngLat(t.at), on: false, show: (z) => (!t.lens || t.lens === lens) && z > (t.min || 0) && z < (t.max || 99) });
  });
  [["Frome", -2.38, 50.75], ["Brit", -2.745, 50.79], ["Parrett", -2.82, 50.98], ["Axe", -3.0, 50.8]].forEach(([n, x, y]) => {
    const b = basins.features.find((f) => f.properties.name === n).properties, el = document.createElement("div"); el.className = "tag basin"; el.innerHTML = `${n}<small>to ${esc(b.sea.replace("Lyme Bay at ", ""))}</small>`;
    markers.push({ mk: new maplibregl.Marker({ element: el }).setLngLat([x, y]), on: false, show: (z) => lens === "water" && z < 11.6 && !dropping });
  });

  /* cards */
  const card = $("#card");
  const fold = (v) => { $("#holder").classList.toggle("min", v); $("#fold").textContent = v ? "Show" : "Hide"; $("#fold").setAttribute("aria-expanded", !v); };
  $("#fold").onclick = () => fold(!$("#holder").classList.contains("min"));
  const show = (html) => { fold(false); card.innerHTML = html; card.scrollTop = 0; };
  const tail = (how) => how ? `<p class="how">${esc(how)}</p>` : "";
  const cover = () => { const g = lens === "trees" && !aerial ? 1 : 0; ["ground2", "ground3", "trees2", "trees3"].forEach((i) => fade(i, "raster-opacity", g)); };
  function setLens(name, move = true) {
    history.replaceState(null, "", name === "home" ? location.pathname : `#${name}`); // so a way of seeing can be shared
    lens = name; place = null; stopDrop();
    const L = LENSES[name]; show(`<h2>${esc(L.title)}</h2>${L.body}${tail(L.how)}`);
    $$("#lenses button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.lens === name));
    document.body.classList.toggle("pick", ["water", "trees", "people"].includes(name));
    if (name === "ground") layers.ground(); if (name === "trees") layers.trees();
    cover(); stand(); standing.set({ tall: name === "trees" ? 1 : 0 }, still);
    fade("basin-fill", "fill-opacity", name === "water" ? ["interpolate", ["linear"], ["zoom"], 9, .3, 13, .16, 15, 0] : 0); fade("basin-line", "line-opacity", name === "water" ? ["interpolate", ["linear"], ["zoom"], 12.8, .95, 13.6, 0] : 0);
    fade("streams", "line-color", name === "water" ? "#2f7d9a" : "#4d93ac");
    map.getSource("links").setData(name === "wild" ? { type: "FeatureCollection", features: PLACES.filter((p) => p.kind === "wild").map((p) => ({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: [FARM, p.at] } })) } : none);
    $$("[data-list]", card).forEach((ul) => {
      ul.innerHTML = PLACES.filter((p) => p.kind === ul.dataset.list).sort((a, b) => km(FARM, a.at) - km(FARM, b.at)).map((p) => `<li><button type="button" data-place="${p.id}"><span>${esc(p.name)}</span><span>${km(FARM, p.at).toFixed(1)} km</span></button></li>`).join("");
    });
    map.getSource("parcel").setData(none); fade("parcel-lines", "line-opacity", name === "people" ? .75 : 0);
    if (name === "people") parcels ??= json("parcels.json").then((d) => { map.getSource("parcels").setData(d); return d; });
    if (name === "water") river();
    if (name === "water") loadFlow(); if (name === "trees") canopy ??= pixels("chm_L3.png");
    if (move) fly({ home: VIEWS.farm, ground: { center: [-2.6655, 50.8010], zoom: 15, pitch: 55, bearing: -20 }, water: { center: [-2.66, 50.795], zoom: 12.6, pitch: 48, bearing: 0 }, trees: { ...VIEWS.valley, zoom: 14.3 }, wild: { center: [-2.6640, 50.7920], zoom: 12.65, pitch: 45, bearing: 0 }, people: { center: [-2.6640, 50.7990], zoom: 14.5, pitch: 50, bearing: 0 } }[name]);
    markScale();
  }
  function openPlace(p) {
    if (p.kind === "farm") return setLens("home");
    const q = p.same ? PLACES.find((x) => x.id === p.same) : p; place = p;
    show(`<button type="button" class="back">Back</button><h2>${esc(q.name)}</h2><p>${esc(q.text)}</p>${tail(q.how)}`);
    $$(".pin").forEach((e) => e.setAttribute("aria-current", e.dataset.id === p.id));
    fly({ center: p.at, zoom: Math.max(map.getZoom() + (small() ? .55 : 0), 14.6), pitch: 55, bearing: map.getBearing() }, 1800);
  }
  function look(k) {
    const v = LOOKS[k], r = $("#lift"); fly(v);
    show(`<button type="button" class="back">Back</button><h2>${esc(v.title)}</h2><p>${esc(v.text)}</p>
      <label class="lift" for="lift"><span>Trees</span><input id="lift" type="range" min="0" max="100" value="100"><span>Bare ground</span></label>${tail(v.how)}`);
    const from = r ? +r.value / 100 : 0, t0 = performance.now(); const go = (t) => { const f = still ? 1 : clamp((t - t0) / 2200, 0, 1); if (!$("#lift") || $("#lift").dataset.held) return; lift(from + (1 - from) * f); $("#lift").value = 100 * (from + (1 - from) * f); if (f < 1) requestAnimationFrame(go); }; requestAnimationFrame(go);
  }
  card.addEventListener("input", (e) => { if (e.target.id === "lift") { e.target.dataset.held = 1; lift(e.target.value / 100); } });
  card.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.className === "back") return setLens(lens, lens !== "ground");
    if (b.dataset.look) return look(b.dataset.look);
    if (b.dataset.drop) return rain(b.dataset.drop.split(",").map(Number));
    if (b.dataset.place) return openPlace(PLACES.find((p) => p.id === b.dataset.place));
  });
  $$("#lenses button").forEach((b) => b.onclick = () => setLens(b.dataset.lens));
  $("#home").onclick = () => setLens("home");
  /* from the air: a photograph from 2014 or satellite colour from 2026 */
  function setAerial(on) {
    const was = aerial; aerial = on ? year : ""; $("#sat").setAttribute("aria-pressed", on); $("#note").hidden = !on;
    $$("#note button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.year === year)); $("#note p").textContent = AERIAL[year][+small()];
    layers.sat(); const from = (a, b) => ["interpolate", ["linear"], ["zoom"], a, 0, b, 1], photo = aerial === "2014";
    fade("sat2", "raster-opacity", on ? from(9.7, 11) : 0); fade("sat3", "raster-opacity", on ? from(11.6, 12.8) : 0);
    fade("photo1", "raster-opacity", photo ? from(12, 12.8) : 0); fade("photo2", "raster-opacity", photo ? from(14.3, 15) : 0); fade("photo3", "raster-opacity", photo ? from(15.6, 16.3) : 0);
    fade("ponds", "fill-opacity", on ? 0 : 1); fade("roads", "line-opacity", photo ? 0 : on ? .3 : .9); fade("streams", "line-opacity", on ? .55 : 1);
    standing.set({ sat: on ? 1 : 0 }, still); const v = $("#lift") ? $("#lift").value / 100 : 0; stand(v); if (!$("#lift")) cover();
    if (on && !was && map.getZoom() < 11) fly(VIEWS.valley);
  }
  $("#sat").onclick = () => setAerial(!aerial);
  $$("#note button").forEach((b) => b.onclick = () => { year = b.dataset.year; setAerial(true); });
  $("#about").onclick = () => $("#sheet").showModal();
  $("#credits").onclick = () => { $("#sheet").showModal(); $("#sources").focus(); $("#sources").scrollIntoView(); };
  $("#sheet").onclick = (e) => { if (e.target.id === "sheet") e.target.close(); };

  /* a drop of rain */
  let dropping = 0;
  function stopDrop() { dropping = 0; drops++; map.getSource("drop").setData(none); map.getSource("bead").setData(none); }
  function loadFlow() {
    return flow ??= Promise.all([pixels("flow_L2.png"), pixels("flow_L1.png"), json("rivers.json")]).then(([a, b, names]) => {
      const pack = (p, box) => { const [w, s2, e, n] = boxes[box], my = (la) => Math.log(Math.tan(Math.PI / 4 + la * Math.PI / 360)), t = my(n), bt = my(s2), dir = new Uint8Array(p.w * p.h), id = new Uint8Array(p.w * p.h);
        for (let i = 0; i < dir.length; i++) { dir[i] = p.d[i * 4]; id[i] = p.d[i * 4 + 1]; }
        return { w: p.w, h: p.h, dir, id, cell: ([x, y]) => { const c = Math.floor((x - w) / (e - w) * p.w), r = Math.floor((t - my(y)) / (t - bt) * p.h); return c < 0 || r < 0 || c >= p.w || r >= p.h ? -1 : r * p.w + c; },
          at: (i) => { const m = t - ((i / p.w | 0) + .5) / p.h * (t - bt); return [w + (i % p.w + .5) / p.w * (e - w), (Math.atan(Math.exp(m)) - Math.PI / 4) * 360 / Math.PI]; } }; };
      return { near: pack(a, "L2"), far: pack(b, "L1"), names };
    });
  }
  function trace(g, i, out, seq, names) { // follow the steepest way down until the grid or the land runs out
    let n = 0; const run = {};
    while (n++ < 40000) {
      out.push(g.at(i)); const nm = names[g.id[i]]; if (nm) { run[nm] = (run[nm] || 0) + 1; if (run[nm] === 4 && !seq.includes(nm)) seq.push(nm); }
      const d = g.dir[i]; if (!d || d === 255) return d === 255 ? "sea" : "edge";
      i += ((d - 1) / 3 | 0) * g.w - g.w + (d - 1) % 3 - 1;
    }
    return "edge";
  }
  async function rain(ll) {
    const me = ++drops, start = $("#card"); const f = await loadFlow(); if (me !== drops || lens !== "water") return;
    let pts = [], seq = [], end = "edge", i = f.near.cell(ll);
    if (i >= 0) { if (f.near.dir[i] === 255) end = "sea"; else end = trace(f.near, i, pts, seq, f.names); }
    if (end !== "sea") {
      let j = f.far.cell(pts.length ? pts.at(-1) : ll); if (j < 0) return;
      const want = seq.at(-1); // pick up the same river on the wider grid
      if (want) { let best = 1e9, bj = j; for (let a = -9; a <= 9; a++) for (let b = -9; b <= 9; b++) { const q = j + a * f.far.w + b; if (f.names[f.far.id[q]] === want && a * a + b * b < best) { best = a * a + b * b; bj = q; } } j = bj; }
      end = f.far.dir[j] === 255 ? "sea" : trace(f.far, j, pts, seq, f.names);
    }
    if (pts.length < 3) { show(`<h2>That one fell in the sea</h2><p>Try somewhere on land.</p>`); return; }
    // smooth the staircase of the grid
    for (let k = 0; k < 3; k++) pts = pts.map((p, n) => n && n < pts.length - 1 ? [(pts[n - 1][0] + 2 * p[0] + pts[n + 1][0]) / 4, (pts[n - 1][1] + 2 * p[1] + pts[n + 1][1]) / 4] : p);
    const cum = [0]; for (let n = 1; n < pts.length; n++) cum.push(cum[n - 1] + km(pts[n - 1], pts[n])); const total = cum.at(-1);
    const last = pts.at(-1), mouth = end === "sea" ? MOUTHS.map((m) => [km(last, m), m[2]]).sort((a, b) => a[0] - b[0])[0][1] : "the edge of this map";
    const near = km(FARM, ll) < 1.1 || (ll[0] > -2.672 && ll[0] < -2.6 && seq.includes("River Hooke")); if (near && seq[0] === "River Frome") seq.unshift("River Hooke");
    const dist = total > 20 ? Math.round(total / 5) * 5 : Math.max(1, Math.round(total));
    show(`<button type="button" class="back">Try another drop</button><h2>${esc(mouth[0].toUpperCase() + mouth.slice(1))}, about ${dist} km away</h2><ul class="route">${seq.filter((s, n) => seq.indexOf(s) === n).slice(0, 5).map((s) => `<li>${esc(s)}</li>`).join("")}<li>${esc(mouth[0].toUpperCase() + mouth.slice(1))}</li></ul>
      <p>${seq.includes("River Hooke") ? "This is the farm's own water. Whatever goes into it here is carried all the way down." : mouth.includes("West Bay") ? "It fell on the other side of the hill, so it never meets the River Hooke." : mouth.includes("Bristol") ? "From this ridge the rain crosses the whole of Somerset, to a different sea." : ""}</p>${tail("Worked out from the terrain. Drains, ponds and pumps can send real water another way.")}`);
    map.getSource("drop").setData({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: pts } });
    dropping = 1; markScale();
    const b = pts.reduce((q, p) => q.extend(p), new maplibregl.LngLatBounds(ll, ll)), secs = still ? 0 : clamp(3500 + total * 60, 4500, 8000), paintTo = (t) => {
      const e = clamp(t, .0005, .9999); for (const [id, c] of [["drop-under", "#fffef8"], ["drop-line", "#2f7d9a"]]) map.setPaintProperty(id, "line-gradient", ["step", ["line-progress"], c, e, "rgba(255,255,255,0)"]); };
    paintTo(still ? 1 : 0);
    const cam = map.cameraForBounds(b, { padding: { top: 90, bottom: small() ? 40 : 60, left: 40, right: small() ? 40 : 130 }, bearing: 0, pitch: 30 }); // the padding for the card is added by fly()
    if (cam) fly({ center: cam.center, zoom: Math.min(cam.zoom - (small() ? .1 : .45), 13.4), pitch: 32, bearing: 0 }, secs || 0);
    const t0 = performance.now(); let n = 0;
    (function run(t) {
      if (me !== drops) return; const raw = secs ? clamp((t - t0) / secs, 0, 1) : 1, k = raw * raw * (3 - 2 * raw), at = k * total; while (n < cum.length - 1 && cum[n] < at) n++;
      paintTo(k); map.getSource("bead").setData({ type: "Point", coordinates: pts[n] }); if (raw < 1) requestAnimationFrame(run);
    })(t0);
  }

  const within = ([x, y], g) => (g.type === "Polygon" ? [g.coordinates] : g.coordinates).some((poly) => { // even-odd test, so holes count as outside
    let odd = false; for (const r of poly) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) odd = !odd;
    return odd;
  });
  async function river() { // the live gauge at Hooke; the line stays hidden wherever the page may not reach it
    try {
      const r = (await (await fetch("https://environment.data.gov.uk/flood-monitoring/id/measures/44219-level-stage-i-15_min-m/readings?latest")).json()).items[0], out = $("#river"); if (!out || !(r.value >= 0)) return;
      const at = new Date(r.dateTime).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" });
      out.innerHTML = `<strong>The river at Hooke is ${Math.round(r.value * 100)} cm on the gauge</strong> (${at}). ${r.value > .35 ? "That is higher than usual." : r.value < .119 ? "That is lower than usual." : "That is within its usual range."}`; out.hidden = false;
    } catch { /* no signal, no line */ }
  }

  map.on("click", async (e) => {
    const p = [e.lngLat.lng, e.lngLat.lat];
    if (lens === "water") rain(p);
    if (lens === "people" && parcels) { // the smallest registered parcel under the tap
      const all = await parcels, out = $("#parcel"); if (!out) return;
      const hit = all.features.filter((f) => within(p, f.geometry)).sort((a, b) => a.properties.ha - b.properties.ha)[0];
      if (!hit) { map.getSource("parcel").setData(none); out.textContent = "No registered parcel there. Roads, rivers and land held in one family for a long time are often missing."; return; }
      const { ha, t, d } = hit.properties, tidy = (v) => v < 10 ? v.toFixed(1) : Math.round(v), some = (n, w) => `${n || "no"} other${n === 1 ? "" : "s"}${w}`;
      const sea = basins.features.find((f) => f.properties.sea && within(p, f.geometry))?.properties.sea;
      map.getSource("parcel").setData({ type: "FeatureCollection", features: [hit, ...d.map((i) => all.features[i])].map((f) => ({ type: "Feature", properties: { me: f === hit }, geometry: f.geometry })) });
      out.innerHTML = `<strong>About ${tidy(ha)} hectares, or ${tidy(ha * 2.471)} acres.</strong> It touches ${some(t, "")}. ${d.length ? `Rain from the middle of it crosses ${some(d.length, ", shown in blue,")} in the next few kilometres${sea ? `, and ends in ${esc(sea.replace("Lyme Bay at ", "the sea at "))}` : ""}.` : ""}`;
    }
    if (lens === "trees") {
      const c = await (canopy ??= pixels("chm_L3.png")), [w, s2, x, n] = boxes.L3, u = (p[0] - w) / (x - w), my = (la) => Math.log(Math.tan(Math.PI / 4 + la * Math.PI / 360)), v = (my(n) - my(p[1])) / (my(n) - my(s2)), out = $("#height"); if (!out) return;
      if (u < 0 || v < 0 || u >= 1 || v >= 1) { out.textContent = "Heights are loaded for two kilometres around the farm."; return; }
      let h = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) h = Math.max(h, c.d[(clamp((v * c.h | 0) + a, 0, c.h - 1) * c.w + clamp((u * c.w | 0) + b, 0, c.w - 1)) * 4]);
      out.innerHTML = h < 2 ? "Open ground there." : `<strong>About ${h} metres tall</strong> there.`;
      map.getSource("bead").setData({ type: "Point", coordinates: p });
    }
  });
  map.on("zoom", markScale);
  map.on("render", () => markers.forEach((m) => m.on && m.mk.setLngLat(m.mk.getLngLat()))); // keep pins on the ground as finer terrain arrives

  map.once("load", () => {
    map.addLayer(standing, "bead");
    setLens("home", false); $("#veil").classList.add("off"); setTimeout(() => $("#veil").remove(), 1000);
    const h = location.hash.slice(1); if (LENSES[h] && h !== "home") setLens(h); else if (!still) fly(VIEWS.farm, 5200); else fly(VIEWS.farm);
    window.hookeReady = true;
  });
})().catch((e) => { console.error(e); $("#load").textContent = "The map couldn’t load. Try refreshing the page, or opening it in another browser."; });
}
