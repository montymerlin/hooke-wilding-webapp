/* Hooke Farm on the TV.
 *
 * Left alone, the screen is a painted branch that follows the real sun at Hooke, and now and then another
 * bird is painted and lands on it. Any button opens the menu: the farm map, the field guide, some imagined
 * camera views and an example day of birdsong. After three quiet minutes it goes back to the painting.
 *
 * It works with a remote's arrows, OK and Back (an app sends them as arrow keys, Enter and browser Back),
 * and with a pointer, which is how the Fire Stick's own browser treats its remote.
 *
 * The birds that arrive are examples: nothing at the farm is listening yet. When something is, call
 * arrive(id) with what it heard instead of nextBird().
 */
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const tv = $("tv");
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const make = (tag, props, ...children) => { const el = Object.assign(document.createElement(tag), props); el.append(...children); return el; };
  const shuffled = (list) => list.map((item) => [Math.random(), item]).sort((a, b) => a[0] - b[0]).map(([, item]) => item);

  const ARRIVAL_GAP = 5 * 60e3; // between birds, when nobody is using the remote
  const QUIET = 3 * 60e3; // before a screen goes back to the painting

  /* ---- The stage: 1920 by 1080, or a little wider or taller so that it fills any window ---- */
  const stage = { w: 1920, h: 1080 };
  function fit() {
    const scale = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    stage.w = Math.round(window.innerWidth / scale);
    stage.h = Math.min(1500, Math.round(window.innerHeight / scale)); // a phone held upright gets a band, not a tower
    const top = Math.max(0, (window.innerHeight - stage.h * scale) / 2);
    tv.style.width = `${stage.w}px`; tv.style.height = `${stage.h}px`;
    tv.style.transform = `translate(0, ${top}px) scale(${scale})`;
    tv.style.setProperty("--rig", Math.min(1.3, stage.w / 1920));
    if (now.at === "farm") drawFarm();
    if (now.at === "guide") drawGuide();
  }

  /* ---- The sun at Hooke ---- */
  const LAT = 50.8, LON = -2.7, RAD = Math.PI / 180;
  function sunTimes(date) {
    const noon = new Date(date); noon.setHours(12, 0, 0, 0);
    const day = Math.round(noon / 864e5 + 2440587.5 - 2451545) - LON / 360;
    const sin = (deg) => Math.sin(deg * RAD), cos = (deg) => Math.cos(deg * RAD);
    const m = 357.5291 + 0.98560028 * day;
    const along = m + 1.9148 * sin(m) + 0.02 * sin(2 * m) + 0.0003 * sin(3 * m) + 282.9372;
    const middle = 2451545 + day + 0.0053 * sin(m) - 0.0069 * sin(2 * along);
    const tilt = Math.asin(sin(along) * sin(23.4397)) / RAD;
    const half = Math.acos((sin(-0.833) - sin(LAT) * sin(tilt)) / (cos(LAT) * cos(tilt))) / RAD / 360;
    const at = (julian) => new Date((julian - 2440587.5) * 864e5);
    return { rise: at(middle - half), set: at(middle + half) };
  }
  const clock = (date) => `${date.getHours() % 12 || 12}:${String(date.getMinutes()).padStart(2, "0")} ${date.getHours() < 12 ? "am" : "pm"}`;
  let light = "";
  function followSun() {
    const date = new Date(), { rise, set } = sunTimes(date), minutes = (from) => (date - from) / 6e4;
    const next = minutes(rise) < -40 || minutes(set) > 40 ? "night" : minutes(rise) < 60 ? "dawn" : minutes(set) > -60 ? "dusk" : "day";
    $("greeting").textContent = { dawn: "First light", dusk: "Going to roost", night: "After dark", day: date.getHours() < 12 ? "A quiet morning" : "A quiet afternoon" }[next];
    $("sun").textContent = date < rise ? `Sunrise at ${clock(rise)}` : date < set ? `Sunset at ${clock(set)}` : `Sunrise at ${clock(sunTimes(new Date(+date + 864e5)).rise)}`;
    if (next !== light) { light = tv.dataset.time = next; settleIn(); }
  }

  /* ---- The time, on every screen ---- */
  function tellTime() {
    const date = new Date();
    $("clock").textContent = clock(date).split(" ")[0];
    $("today").textContent = date.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
    for (const el of tv.querySelectorAll(".time")) el.textContent = clock(date);
  }
  function everyMinute() { tellTime(); setTimeout(everyMinute, 60000 - (Date.now() % 60000)); } // on the minute, not a minute from now

  /* ---- The painted branch. x and y are where a bird's feet are in its picture, from 0 to 1. ---- */
  const BIRDS = {
    robin: { name: "Robin", w: 270, h: 201, x: 0.73, y: 0.94, bill: [0.97, 0.08] },
    wren: { name: "Wren", w: 210, h: 191, x: 0.48, y: 0.97, bill: [0.02, 0.36] },
    "blue-tit": { name: "Blue tit", w: 250, h: 153, x: 0.68, y: 0.94, bill: [0.96, 0.4] },
    blackbird: { name: "Blackbird", w: 310, h: 223, x: 0.36, y: 0.9, bill: [0.03, 0.03] },
    jay: { name: "Jay", w: 320, h: 261, x: 0.32, y: 0.91, bill: [0.02, 0.16] },
    goldfinch: { name: "Goldfinch", w: 280, h: 234, x: 0.31, y: 0.97, bill: [0.03, 0.08] },
    chaffinch: { name: "Chaffinch", w: 270, h: 206, x: 0.72, y: 0.97, bill: [0.97, 0.1] },
    "song-thrush": { name: "Song thrush", w: 300, h: 229, x: 0.4, y: 0.98, bill: [0.02, 0.03] },
    bullfinch: { name: "Bullfinch", w: 270, h: 172, x: 0.3, y: 0.95, bill: [0.03, 0.18] },
    "great-tit": { name: "Great tit", w: 260, h: 200, x: 0.27, y: 0.89, bill: [0.02, 0.11] },
    "long-tailed-tit": { name: "Long-tailed tit", w: 260, h: 179, x: 0.8, y: 0.69, bill: [0.98, 0.19] },
    "tawny-owl": { name: "Tawny owl", w: 330, h: 297, x: 0.65, y: 0.92, bill: [0.77, 0.29] },
  };
  const PERCHES = [[470, 846], [712, 826], [968, 768], [1238, 692], [1470, 664]];
  const FIRST = { dawn: ["robin", null, "blackbird", null, null], day: ["robin", null, "blackbird", "chaffinch", null], dusk: ["robin", null, "song-thrush", null, null], night: [null, null, null, null, null] };
  // The birds that are heard while the light is low. Each has a film of itself painted on that sky; the rest of the
  // time, and in a window taller than a TV, the paper is plain. tools/build_tv_films.py has the same list.
  const LOW_LIGHT = { dawn: ["song-thrush", "wren", "great-tit", "chaffinch"], dusk: ["blackbird", "wren", "tawny-owl"], night: ["tawny-owl"] };
  let perched = [], waiting = [], oldest = 1, calling = null, callingTimer;

  function settleIn() {
    perched = FIRST[light].slice(); oldest = 1; calling = null;
    waiting = LOW_LIGHT[light] ? shuffled(LOW_LIGHT[light]) : shuffled(Object.keys(BIRDS).filter((id) => id !== "tawny-owl" && !perched.includes(id)));
    drawPerches();
  }
  function drawPerches(fresh = -1) {
    $("perches").replaceChildren(...perched.flatMap((id, i) => {
      if (!id) return [];
      const bird = BIRDS[id], [x, y] = PERCHES[i], aside = [0, -72, 26, 26, 0][i]; // names keep clear of the leaves and of each other
      const name = make("b", { textContent: bird.name }), perch = make("div", { className: `perch${fresh === i ? " is-new" : ""}` }, make("img", { src: `/heard-a-birdy/assets/kat/${id}.webp`, alt: "", width: bird.w, height: bird.h }), name);
      perch.style.cssText = `left:${x - bird.w * bird.x}px;top:${y - bird.h * bird.y}px;width:${bird.w}px`;
      name.style.cssText = `left:${bird.w * bird.x + aside}px;top:${bird.h * bird.y + [60, 82, 60, 74, 60][i]}px${i === 1 ? ";width:210px;margin-left:-105px" : ""}`;
      if (calling === id) { const ring = make("i"); ring.style.cssText = `left:${bird.bill[0] * 100}%;top:${bird.bill[1] * 100}%`; perch.append(ring); }
      return [perch];
    }));
  }
  function call(id, fresh) {
    clearTimeout(callingTimer); calling = id; drawPerches(fresh);
    callingTimer = setTimeout(() => { calling = null; drawPerches(); }, 9000);
  }

  /* ---- Birdsong. Each recording is levelled to the loudness of the quietest. ---- */
  const LEVEL = { "tawny-owl": 0.4, robin: 0.2, blackbird: 0.57, "song-thrush": 0.57, wren: 0.75, chaffinch: 0.54, "blue-tit": 1, goldfinch: 0.57, jay: 0.4 };
  const player = new Audio();
  let songOn = true;
  try { songOn = localStorage.getItem("hooke-tv-song") !== "off"; } catch (_) { /* private browsing */ }
  function sing(id) {
    player.src = `/assets/field-guide/sounds/${id}.mp3`;
    player.volume = LEVEL[id] || 0.6;
    player.play().catch(() => {}); // browsers stay silent until someone has pressed a button
  }
  const hush = () => player.pause();

  /* ---- A bird arrives ---- */
  let arrival = null, lastSeen = Date.now();
  const busy = () => arrival || now.depth > 0 || document.hidden;
  function nextBird(asked) {
    const id = waiting.shift(); waiting.push(id);
    if (perched.includes(id) && !(asked && light === "night")) {
      if (light !== "night" && waiting.some((other) => !perched.includes(other))) return nextBird(asked);
      call(id); if (songOn && light !== "night") sing(id);
      return;
    }
    arrive(id, asked);
  }
  async function arrive(id, asked) {
    if (arrival) return;
    const mine = arrival = { id, timers: [] };
    const film = $("film"), still = $("still");
    const later = (run, seconds) => mine.timers.push(setTimeout(run, seconds * 1000));
    tv.classList.add("is-painting");
    const cleared = new Promise((done) => { setTimeout(done, 700); });
    let paper = stage.h < 1100 && (LOW_LIGHT[light] || []).includes(id) ? light : "day";
    let source = `films/${id}${paper === "day" ? "" : `-${paper}`}.mp4`, whole = "";
    // Skipping to the end only works everywhere if the whole film is already here.
    if (calm.matches) source = whole = await fetch(source).then((file) => file.blob()).then(URL.createObjectURL).catch(() => "");
    if (arrival !== mine) return;
    let ready = await new Promise((done) => { film.oncanplay = () => done(true); film.onerror = () => done(false); setTimeout(() => done(false), 8000); film.src = source; film.load(); });
    if (whole) URL.revokeObjectURL(whole);
    await cleared;
    if (arrival !== mine) return;
    const moving = ready && !calm.matches;
    if (moving) ready = await film.play().then(() => true, () => false);
    else if (ready) film.currentTime = film.duration - 0.1; // the finished painting, for anyone who prefers less motion
    if (arrival !== mine) return;
    film.hidden = !ready; still.hidden = ready;
    if (!ready) { still.src = `/assets/field-guide/paintings/${id}.webp`; paper = "day"; }
    $("arrival").dataset.light = paper;
    const fact = (window.__FIELD_GUIDE_BIRDSONG__[id] || {}).fact;
    $("fact").classList.remove("is-on");
    $("arrival").hidden = false;
    // Nobody wants an owl from an empty kitchen at two in the morning, so after dark a bird only sings when asked for.
    if (songOn && (asked || light !== "night")) sing(id);
    if (fact) later(() => writeNote(fact.text), ready && moving ? 8.5 : 0.5);
    later(land, ready && moving ? 19 : 12);
  }
  // Writes the fact on the paper one line after another, at about the speed of a quick hand.
  function writeNote(text) {
    const note = $("fact"), words = text.split(" ").map((word) => make("i", { textContent: word })), lines = [];
    note.replaceChildren(...words.flatMap((word) => [word, " "]));
    for (const word of words) {
      const last = lines[lines.length - 1];
      if (last && last.top === word.offsetTop) last.text += ` ${word.textContent}`; else lines.push({ top: word.offsetTop, text: word.textContent });
    }
    let wait = 0;
    note.replaceChildren(...lines.map((line) => {
      const long = line.text.length / 24, span = make("span", { textContent: line.text });
      span.style.setProperty("--long", `${long}s`); span.style.setProperty("--wait", `${wait}s`); wait += long + 0.12;
      return span;
    }));
    note.classList.add("is-on");
  }
  function endFilm() {
    tv.classList.remove("is-painting");
    $("film").removeAttribute("src"); $("film").load(); // gives the memory back
  }
  function land() {
    if (!arrival) return;
    const { id, timers } = arrival;
    timers.forEach(clearTimeout); arrival = null; lastSeen = Date.now();
    $("arrival").hidden = true; endFilm();
    let spot = perched.indexOf(id);
    if (spot < 0) spot = id === "tawny-owl" ? 2 : perched.indexOf(null);
    if (spot < 0) { spot = oldest; oldest = (oldest + 2) % PERCHES.length; }
    perched[spot] = id;
    call(id, spot);
  }

  /* ---- Moving between screens. The painting is 0 deep, the menu 1, a screen 2 and a camera visit 3. ---- */
  const SCREENS = { painting: () => {}, farm: drawFarm, guide: drawGuide, cams: drawCams, day: drawDay };
  const TILES = [["painting", "The painting"], ["farm", "The farm"], ["guide", "Field guide"], ["cams", "Cameras"], ["day", "Heard today"]];
  const now = { depth: 0, at: "painting" };
  const pick = { tile: 1, song: false, place: "the-bat-egg", tab: 0, species: 0, tabs: false, cam: 0 };
  let heard = null, idle, visitTimer;

  function show(depth, at) {
    const from = now.at;
    now.depth = depth; now.at = depth > 1 ? at : "painting";
    if (depth > 0 && arrival && $("arrival").hidden) { arrival = null; endFilm(); } // someone picked up the remote while a bird was on its way
    if (from !== now.at) { hush(); if (from === "day" && heard) heard.stop(); }
    for (const name of Object.keys(SCREENS)) $(name).hidden = name !== now.at;
    tv.classList.toggle("menu-on", depth === 1);
    tv.classList.toggle("is-away", depth > 0);
    clearTimeout(visitTimer);
    $("alert").hidden = depth !== 3;
    if (depth === 3) { fetchPictures($("alert")); visitTimer = setTimeout(back, 20000); }
    if (depth === 1) drawMenu();
    if (depth === 2 || (depth === 3 && from !== at)) { fetchPictures($(at)); pick.tabs = false; SCREENS[at](); if (at === "day") heard.focus(); }
    if (depth !== 2 || at !== "day") { if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); }
    rest();
  }
  // Every step in is a browser history entry, so that the remote's Back button always goes one step out.
  function open(depth, at) { history.pushState({ depth, at }, ""); show(depth, at); }
  function back() { if (now.depth > 0) history.back(); }
  function home() { if (now.depth > 0) history.go(-now.depth); }
  window.addEventListener("popstate", (event) => { const { depth = 0, at = "painting" } = event.state || {}; show(depth, at); });
  function rest() {
    clearTimeout(idle); lastSeen = Date.now();
    if (now.depth > 0) idle = setTimeout(() => { if (tv.querySelector(".is-playing")) rest(); else home(); }, QUIET);
  }
  function fetchPictures(root) { root.querySelectorAll("img[data-src]").forEach((img) => { img.src = img.dataset.src; img.removeAttribute("data-src"); }); }

  function drawMenu() {
    if (!$("tiles").children.length) {
      $("tiles").append(...TILES.map(([name, title], i) => {
        const picture = make("span"); picture.style.backgroundImage = `url(img/tile-${name}.webp)`;
        return make("button", { type: "button", tabIndex: -1, onclick() { pick.tile = i; choose(); } }, picture, title);
      }));
    }
    [...$("tiles").children].forEach((tile, i) => tile.classList.toggle("is-on", !pick.song && i === pick.tile));
    $("songSwitch").textContent = songOn ? "Birdsong is on" : "Birdsong is off";
    $("songSwitch").classList.toggle("is-on", pick.song);
  }
  function choose() {
    const name = TILES[pick.tile][0];
    if (name !== "painting") return open(2, name);
    home(); setTimeout(() => nextBird(true), 300); // choosing the painting paints the next bird
  }
  function switchSong() {
    songOn = !songOn; if (!songOn) hush();
    try { localStorage.setItem("hooke-tv-song", songOn ? "on" : "off"); } catch (_) { /* private browsing */ }
    drawMenu();
  }

  /* ---- The field guide's own data: every species that lives at Hooke ---- */
  const MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function inMonth(value, month) { // "all", "3-10", "10-3" or "3-4,7-8", as in data/field-guide/core.js
    if (!value || value === "all") return true;
    return String(value).split(",").some((part) => { const [a, b = a] = part.split("-").map(Number); return a <= b ? month >= a && month <= b : month >= a || month <= b; });
  }
  const guideData = window.__FIELD_GUIDE__, birdsong = window.__FIELD_GUIDE_BIRDSONG__, morePhotos = window.__FIELD_GUIDE_PHOTOS__;
  const species = guideData.species.filter((item) => item.range !== "further" && item.range !== "lost").map((item) => {
    const own = item.photos || [], more = morePhotos[item.id] || [];
    return { ...item, photo: (item.leadWithExtraPhotos ? [...more, ...own] : [...own, ...more])[0] || {}, song: (birdsong[item.id] || {}).sound };
  }).sort((a, b) => a.commonName.localeCompare(b.commonName, "en"));
  const byId = new Map(species.map((item) => [item.id, item]));
  const creditFor = (photo) => photo.artist === "Hooke Farm" || !photo.artist ? "Photo: Hooke Farm" : `Photo: ${photo.artist}${photo.license ? `, ${photo.license}` : ""}`;
  const PROPER = /^(English|European|Scots|Daubenton|Jersey|Cetti|Roman|Essex|Canada)/;
  const inSentence = (name) => (PROPER.test(name) ? name : name.charAt(0).toLowerCase() + name.slice(1));

  /* ---- The farm. Positions are the default pins in app.js, in hundredths of the map. ---- */
  const FEATURES = "/assets/thumbs/features/";
  const PLACES = {
    "the-bat-egg": ["The Bat Egg", 50, 22, "20231202-_DSF0913.jpg", "Built of waste stone for bats, who visited but never settled. It has since collapsed, and it’s being left to become a ruin covered in wild flowers."],
    "dead-hedge": ["Dead Hedge", 19.5, 80.9, { species: "wren" }, "A living fence of stacked branches. Insects, birds and small mammals all shelter in it."],
    "fallen-tree": ["Fallen Tree", 75.6, 57.1, "IMG_0532.jpeg", "Left where it came down. Fungi and beetles are slowly turning it back into soil."],
    "giant-chair": ["Giant Chair", 25.2, 16.7, "IMG_0303.jpeg", "A place to stop on the walk, sit, and look out across the farm."],
    "barn-owl-box": ["Barn Owl Box", 27.5, 29, "DSC_0133.JPG", "When the first box was taken down one spring, there was a barn owl’s feather and an old egg inside."],
    "hen-henge": ["Hen Henge", 83.1, 76.1, "DSC_0224.JPG", "Two chicken houses on a mound, where the hens are easy to see and better protected from predators."],
    ichthyosaurus: ["Ichthyosaurus", 78.4, 53, "IMG_0548.jpeg", "A nod to the Jurassic, when Dorset was under the sea."],
    "insect-homes": ["Insect Homes", 12.4, 26.2, "IMG_0374.jpeg", "Cairns of waste stone dug up from the yard. They also mark the way for the butterfly count."],
    "monkey-puzzle": ["Monkey Puzzle", 31.8, 37.5, "20231202-_DSF0977.jpg", "Its spiky outline is hard to miss, so it’s a good place to get your bearings."],
    "old-mill-pond": ["Old Mill Pond", 74.7, 46, "20231202-_DSF1014.jpg", "When the silted-up pond was dug out in July 2020, several springs came to light. They feed the pools."],
    orchard: ["Orchard", 11.3, 57.1, { species: "bullfinch" }, "Blossom for the bees in spring, and fallen fruit for the birds in autumn."],
    "public-bridleway": ["Public Bridleway", 17, 52.9, "IMG_2316.jpeg", "A path that everyone shares. The edges are often the best places to look for wildlife, so walk slowly."],
    "standing-stones": ["Standing Stones", 27.3, 49.4, "20231202-_DSF0956.jpg", "Put up in September 2020. The stone is about 160 million years old, and at least a third of each one is underground."],
    "tree-lith": ["Tree Lith", 27.2, 55.4, "IMG_3462.jpeg", "A tree and stone together. Look closely for the lichen and moss."],
    "toad-pond": ["Toad Pond", 53.2, 70.3, "20231015-_DSF0623.jpg", "Look for spawn in spring and dragonflies in summer. Toads have been photographed here too."],
    "wild-veg-garden": ["Wild Veg Garden", 51.9, 46.5, "IMG_2063.jpeg", "Vegetables, flowers and weeds grow together here, and the flowers bring in the pollinators."],
    "green-roof": ["Green Roof", 61.9, 79.2, "IMG_0488.jpeg", "A planted roof that keeps the weather out and gives insects somewhere to live."],
    "wild-bees-birds": ["Wild Bees & Birds", 43.1, 75.1, "IMG_1498.jpeg", "These boxes were put up for swifts. Starlings took them first, then honey bees moved in."],
    "wildflower-meadow": ["Wildflower Meadow", 49.4, 29.7, "BD612141-B0A2-45EB-AEC9-7DAA87629720.jpg", "On a scything day in 2023 the team found several harvest mouse nests, and left them just as they were."],
    "our-sweet-track": ["Our Sweet Track", 88.3, 68.4, "IMG_0169.jpeg", "A walkway of sweet chestnut stakes and oak planks, after a Neolithic one laid across marshy ground around 3800 BC."],
    hibernaculum: ["Hibernaculum", 92.9, 56.6, { species: "smooth-newt" }, "An underground home of logs, rocks and old tiles, where frogs, toads and newts can sleep through the winter."],
    "mount-scotland": ["Mount Scotland", 40.4, 23.5, "IMG_1580.jpeg", "Three Scots pines and two stags made of driftwood."],
  };
  const MAP = { w: 2900, h: 2135 };
  function drawFarm() {
    const [name, px, py, photo, words] = PLACES[pick.place], world = $("world");
    if (!$("pins").children.length) {
      $("pins").append(...Object.entries(PLACES).map(([id, [title, x, y]]) => {
        const pin = make("button", { type: "button", tabIndex: -1, className: "pin", title, onclick() { pick.place = id; drawFarm(); } });
        pin.setAttribute("aria-label", title); pin.dataset.place = id; pin.style.cssText = `left:${x}%;top:${y}%`;
        return pin;
      }));
    }
    // Keep the place in the middle of the space beside the card. On the right, the map's edge may slide in behind the card.
    const grow = Math.max(1, (stage.w + 36) / MAP.w, (stage.h + 36) / MAP.h), w = MAP.w * grow, h = MAP.h * grow;
    const edge = 18; // the scan's own edge stays out of sight
    const x = Math.min(-edge, Math.max(stage.w - w - 640, (stage.w - 784) / 2 - w * px / 100)), y = Math.min(-edge, Math.max(stage.h - h + edge, stage.h / 2 - h * py / 100));
    world.style.cssText = `width:${w}px;height:${h}px;transform:translate(${Math.round(x)}px,${Math.round(y)}px)`;
    for (const pin of $("pins").children) pin.classList.toggle("is-on", pin.dataset.place === pick.place);

    const shown = photo.species && byId.get(photo.species);
    const figure = make("figure", {}, make("img", { src: shown ? `/${shown.photo.src}` : `${FEATURES}${pick.place === "ichthyosaurus" ? "Ichthyosaurus" : pick.place}/${photo}.webp`, alt: "" }));
    if (shown) figure.append(make("figcaption", { textContent: `${shown.commonName}. ${creditFor(shown.photo)}` }));
    const month = new Date().getMonth() + 1;
    const look = (window.__FIELD_GUIDE_BY_FEATURE__[pick.place] || []).map((item) => byId.get(item.id)).filter((item) => item && inMonth(item.months, month)).slice(0, 4).map((item) => inSentence(item.commonName));
    const text = make("div", {}, make("h2", { textContent: name }), make("p", { textContent: words }));
    if (look.length) text.append(make("p", { className: "season", textContent: `In ${MONTH[month - 1]}, look for ${look.join(", ").replace(/, ([^,]*)$/, " and $1")}.` }));
    if ($("place").dataset.place !== pick.place) { $("place").dataset.place = pick.place; $("place").replaceChildren(figure, text); }
  }
  // The nearest place in the direction of the arrow.
  function walk(dx, dy) {
    const [, x0, y0] = PLACES[pick.place];
    let best, score = Infinity;
    for (const [id, [, x1, y1]] of Object.entries(PLACES)) {
      const x = (x1 - x0) * MAP.w / MAP.h, y = y1 - y0, ahead = x * dx + y * dy, aside = Math.abs(x * dy) + Math.abs(y * dx);
      if (ahead > 0.5 && aside <= ahead * 2.2 && ahead + aside * 2 < score) { score = ahead + aside * 2; best = id; }
    }
    if (best) { pick.place = best; drawFarm(); }
  }

  /* ---- Field guide ---- */
  const TABS = [["Around now", () => { const month = new Date().getMonth() + 1; return species.filter((item) => inMonth(item.best || item.months, month)); }],
    ...guideData.groups.map((group) => [group.name, () => species.filter((item) => item.group === group.id)])];
  let list = [];
  // Swap a full-screen photograph only once the new one is ready, so that the screen never flashes empty.
  const wanted = {};
  function swapPhoto(id, src) {
    if (wanted[id] === src) return;
    wanted[id] = src;
    const img = $(id).cloneNode(); img.src = src;
    const put = () => { if (wanted[id] === src) $(id).replaceWith(img); };
    if (img.decode) img.decode().then(put, put); else img.onload = put;
  }
  function drawGuide() {
    list = TABS[pick.tab][1]();
    pick.species = Math.max(0, Math.min(list.length - 1, pick.species));
    const item = list[pick.species];
    $("tabs").classList.toggle("is-held", pick.tabs);
    $("tabs").replaceChildren(...TABS.map(([title], i) => make("button", { type: "button", tabIndex: -1, textContent: title, className: i === pick.tab ? "is-on" : "", onclick() { pick.tab = i; pick.species = 0; pick.tabs = false; hush(); drawGuide(); } })));
    const room = Math.max(3, Math.floor((stage.w - 592) / 220)), first = Math.max(0, Math.min(list.length - room, pick.species - Math.floor((room - 1) / 2)));
    $("strip").replaceChildren(...list.slice(first, first + room).map((other, i) => {
      const thumb = make("button", { type: "button", tabIndex: -1, className: first + i === pick.species ? "is-on" : "", onclick() { pick.species = first + i; pick.tabs = false; hush(); drawGuide(); } });
      thumb.setAttribute("aria-label", other.commonName); thumb.style.backgroundImage = `url(img/species/${other.id}.webp)`;
      return thumb;
    }));
    swapPhoto("guidePhoto", `/${item.photo.src}`);
    $("species").textContent = item.commonName; $("latin").textContent = item.scientificName; $("note").textContent = item.notes;
    $("hear").hidden = !item.song;
    $("credit").textContent = creditFor(item.photo) + (item.song ? `. Recording: ${item.song.author}, ${item.song.license}` : "");
  }
  function hear() { const item = list[pick.species]; if (item && item.song) sing(item.id); }

  /* ---- Cameras. There are none yet, so these are photographs of what they could show. ---- */
  const CAMS = [
    ["By the water", "img/view-water.webp", "Badgers, deer and herons could all come here to drink.", "Photo: Hooke Farm"],
    ["The owl box", "barn-owl", "A small camera inside the box could show an owl at home, without anyone climbing up to it."],
    ["The wood’s edge", "roe-deer", "Deer come out into the fields at dawn and dusk."],
    ["The meadow", "img/view-meadow.webp", "In summer this one could count butterflies.", "Photo: Hooke Farm"],
  ];
  function drawCams() {
    const views = CAMS.map(([title, src, words, credit]) => {
      if (credit) return { title, src, words, credit };
      const photo = morePhotos[src][1]; // the second photo of each, because the first leads its page in the guide
      return { title, src: `/${photo.src}`, words, credit: creditFor(photo) };
    });
    const view = views[pick.cam];
    swapPhoto("camPhoto", view.src);
    $("view").textContent = view.title; $("viewNote").textContent = `${view.words} This is an imagined view: there are no cameras yet.`;
    $("visit").hidden = pick.cam !== 0;
    $("camCredit").textContent = view.credit + (pick.cam ? "" : `. Badger: ${creditFor(morePhotos.badger[1]).replace("Photo: ", "")}, darkened and tinted`);
    $("views").replaceChildren(...views.map(({ title, src }, i) => {
      const thumb = make("button", { type: "button", tabIndex: -1, className: i === pick.cam ? "is-on" : "", onclick() { pick.cam = i; drawCams(); } });
      thumb.setAttribute("aria-label", title); thumb.style.backgroundImage = `url("${src}")`;
      return thumb;
    }));
  }

  /* ---- Heard today is the same piece that the projects page uses ---- */
  function drawDay() { if (!heard) heard = window.HeardToday.mount($("heard")); }

  /* ---- The remote ---- */
  function press(key) {
    const dx = key === "ArrowRight" ? 1 : key === "ArrowLeft" ? -1 : 0, dy = key === "ArrowDown" ? 1 : key === "ArrowUp" ? -1 : 0, ok = key === "Enter";
    const step = (value, count, by) => Math.max(0, Math.min(count - 1, value + by));
    if (arrival && !$("arrival").hidden) return land();
    if (now.depth === 0) return open(1);
    rest();
    if (now.depth === 3) return back();
    if (now.depth === 1) {
      if (pick.song) { if (ok) return switchSong(); if (dy > 0) pick.song = false; return drawMenu(); }
      if (dy > 0) return back();
      if (ok) return choose();
      if (dy < 0) pick.song = true; else pick.tile = step(pick.tile, TILES.length, dx);
      return drawMenu();
    }
    if (now.at === "farm" && (dx || dy)) return walk(dx, dy);
    if (now.at === "guide") {
      if (pick.tabs) {
        if (dy > 0 || ok) pick.tabs = false; else if (dx) { pick.tab = step(pick.tab, TABS.length, dx); pick.species = 0; }
      } else if (ok) return hear();
      else if (dy < 0) pick.tabs = true;
      else if (dx) { pick.species = step(pick.species, list.length, dx); hush(); }
      return drawGuide();
    }
    if (now.at === "cams") {
      if (ok) return pick.cam === 0 ? open(3, "cams") : undefined;
      pick.cam = step(pick.cam, CAMS.length, dx || dy); return drawCams();
    }
    if (now.at === "day") heard.key(key);
  }
  let filled = false;
  function wakeUp() { // the first press: the Fire Stick's browser shows an address bar until the page asks for the whole screen
    if (filled || !/\bAFT|Silk/.test(navigator.userAgent) || !document.documentElement.requestFullscreen) return;
    filled = true; document.documentElement.requestFullscreen().catch(() => {});
  }
  window.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (/^(Escape|Backspace|GoBack|BrowserBack)$/.test(event.key)) {
      if (arrival && !$("arrival").hidden) { event.preventDefault(); return land(); }
      if (now.depth > 0) { event.preventDefault(); back(); }
      return;
    }
    if (!/^(Arrow(Up|Down|Left|Right)|Enter)$/.test(event.key)) return;
    tv.classList.remove("pointer"); wakeUp();
    if (event.defaultPrevented) return rest(); // Heard today has already dealt with it
    if (event.target.type === "range" && /Left|Right/.test(event.key)) return rest();
    event.preventDefault(); press(event.key);
  });

  /* ---- A pointer, for the Fire Stick's browser, a mouse or a finger ---- */
  let hintTimer;
  function hint() { $("hint").classList.add("is-on"); clearTimeout(hintTimer); hintTimer = setTimeout(() => $("hint").classList.remove("is-on"), 25000); }
  window.addEventListener("pointermove", () => { if (!tv.classList.contains("pointer")) tv.classList.add("pointer"); if (now.depth === 0) hint(); else if (Date.now() - lastSeen > 5000) rest(); });
  window.addEventListener("pointerdown", () => { tv.classList.add("pointer"); wakeUp(); rest(); });
  $("painting").addEventListener("click", () => { if (now.depth === 0) open(1); else back(); });
  $("arrival").addEventListener("click", land);
  $("alert").addEventListener("click", back);
  $("back").onclick = back;
  $("songSwitch").onclick = switchSong;
  $("hear").onclick = hear;
  $("visit").onclick = () => open(3, "cams");

  /* ---- Left on all day ---- */
  let lock;
  async function stayAwake() { // asks the screen not to sleep; some TVs ignore it
    if (document.hidden || !navigator.wakeLock || (lock && !lock.released)) return;
    try { lock = await navigator.wakeLock.request("screen"); } catch (_) { /* not allowed here */ }
  }
  document.addEventListener("visibilitychange", () => { if (document.hidden) hush(); else { stayAwake(); tellTime(); followSun(); } });

  let minutes = 0, version;
  const versionNow = () => fetch("tv.js", { method: "HEAD", cache: "no-store" }).then((answer) => (answer.ok ? answer.headers.get("etag") : version), () => version);
  setInterval(async () => {
    minutes++; followSun(); stayAwake();
    if (minutes % 4 === 0) { const turn = minutes / 4; $("drift").style.transform = `translate(${-13 + Math.round(13 * Math.cos(turn))}px, ${7 + Math.round(7 * Math.sin(turn * 0.7))}px)`; }
    if (!busy() && Date.now() - lastSeen >= ARRIVAL_GAP - 1000) { lastSeen = Date.now(); nextBird(); }
    if (minutes % 360 === 0 && !busy() && (await versionNow()) !== version && !busy()) location.reload(); // the page has been updated
  }, 60000);
  versionNow().then((tag) => { version = tag; });

  everyMinute(); followSun();
  window.addEventListener("resize", fit); fit();
  hint(); stayAwake();
  const start = history.state || {};
  if (start.depth && (start.depth === 1 || SCREENS[start.at])) show(start.depth, start.at);
  setTimeout(() => { if (!busy()) nextBird(); }, 4000);
})();
