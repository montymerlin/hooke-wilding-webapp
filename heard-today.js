/* Heard today: an example day of birdsong that you can play.
 *
 * Put <div data-heard-today></div> on a page with heard-today.css and this file, and it starts itself.
 * The day is made up: nothing at the farm is listening yet. The songs are real recordings, kept in
 * assets/field-guide/sounds/ and credited in data/field-guide/birdsong.js. Each one is shortened, and
 * levelled so that no bird drowns out the others. No sound is fetched or played until someone presses something.
 *
 * HeardToday.mount(element) returns { key(name), stop(), focus() } for pages that pass on a TV remote's buttons.
 */
(function () {
  "use strict";

  // Early May at Hooke, in minutes after midnight.
  const SUNRISE = 5 * 60 + 40, SUNSET = 20 * 60 + 40, DAY = 1440;
  const SOUNDS = "/assets/field-guide/sounds/", BIRDS = "/heard-a-birdy/assets/kat/";
  const CLIP = 3.8; // seconds of each song

  // from: where the singing starts in the recording. gain: brings each recording to the same loudness.
  // times: hours after midnight, in the order the birds start.
  const ROWS = [
    { id: "tawny-owl", name: "Tawny owl", colour: "#b98a55", from: 0.05, gain: 1.1, times: [0.6, 1.9, 3.35, 3.9, 21.7, 22.4, 23.4],
      fact: "The famous \"twit-twoo\" is two birds: a female's \"ke-wick\" and a male's hoot." },
    { id: "robin", name: "Robin", colour: "#e4552a", from: 2.1, gain: 0.55, times: [4.4, 4.7, 5, 5.35, 6, 7.1, 10.3, 13.2, 17.5, 19.9, 20.5, 20.95, 21.2],
      fact: "Robins hold territories all year, and sing right through the winter." },
    { id: "blackbird", name: "Blackbird", colour: "#33363f", from: 1.15, gain: 1.6, times: [4.55, 4.85, 5.1, 5.45, 5.95, 6.6, 9.2, 14.1, 18.8, 19.6, 20.2, 20.7, 21],
      fact: "The name fits the male. Female blackbirds are brown, often with a streaked breast." },
    { id: "song-thrush", name: "Song thrush", colour: "#a56b34", from: 1.15, gain: 1.6, times: [4.65, 4.95, 5.25, 5.65, 6.25, 8.3, 18.2, 19.3, 20.05, 20.6],
      fact: "Song thrushes repeat each phrase two or three times." },
    { id: "wren", name: "Wren", colour: "#96481f", from: 3.05, gain: 2.1, times: [5.05, 5.4, 5.75, 6.3, 7.4, 9.8, 12.6, 15.3, 18, 19.5],
      fact: "A tiny bird with a remarkably loud voice." },
    { id: "chaffinch", name: "Chaffinch", colour: "#cf6f58", from: 0.6, gain: 1.5, times: [5.6, 5.9, 6.4, 7, 8.1, 9.5, 11.1, 13.6, 16.2, 17.9],
      fact: "Often feeds on the ground beneath a feeder rather than on the feeder itself." },
    { id: "blue-tit", name: "Blue tit", colour: "#2673ad", from: 0, gain: 2.8, times: [5.8, 6.15, 6.8, 7.9, 10.6, 12.2, 15.8, 17.1],
      fact: "In winter, family groups join other tits to search for food together." },
    { id: "goldfinch", name: "Goldfinch", colour: "#c78a0c", from: 8.1, gain: 1.6, times: [6.9, 8.6, 9.9, 11.6, 12.9, 14.6, 16.8],
      fact: "That slender bill can reach seeds tucked inside thistle heads and teasels." },
    { id: "jay", name: "Jay", colour: "#3f7fae", from: 2.75, gain: 1.1, times: [7.6, 11.9, 16.5],
      fact: "Buries acorns in autumn and returns to these food stores in winter." },
  ];
  // How fast "Play the day" goes, in seconds of real time per hour. Slow for the dawn chorus, quick through quiet hours.
  const PACE = [[0, 1.3], [4.2, 6.5], [7, 3], [9, 1.5], [17, 1.8], [19, 3.4], [21.3, 1.5], [24, 1.5]];
  const paceAt = (minute) => PACE.filter(([hour]) => hour * 60 <= minute).pop()[1];

  const clock = (minute) => {
    const m = Math.round(minute) % DAY, hour = Math.floor(m / 60);
    return `${hour % 12 || 12}:${String(m % 60).padStart(2, "0")} ${hour < 12 ? "am" : "pm"}`;
  };
  const make = (tag, props, ...children) => { const el = Object.assign(document.createElement(tag), props); el.append(...children); return el; };

  /* ---- Sound: one audio context for the page, unlocked by the first press ---- */
  let audio, out;
  const songs = new Map();
  function wake() {
    if (!audio) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return false;
      audio = new Context();
      out = audio.createDynamicsCompressor(); // keeps a full dawn chorus from distorting
      out.threshold.value = -16; out.ratio.value = 6;
      out.connect(audio.destination);
    }
    if (audio.state !== "running") audio.resume();
    return true;
  }
  function load(row) {
    if (!songs.has(row.id)) {
      const song = fetch(`${SOUNDS}${row.id}.mp3`)
        .then((answer) => { if (!answer.ok) throw new Error(answer.status); return answer.arrayBuffer(); })
        .then((data) => new Promise((done, fail) => { const p = audio.decodeAudioData(data, done, fail); if (p) p.catch(fail); }))
        .then((buffer) => ({ buffer, shape: shapeOf(buffer, row) }));
      song.catch(() => songs.delete(row.id)); // so that the next press tries again
      songs.set(row.id, song);
    }
    return songs.get(row.id);
  }
  // The loudness of the clip in 38 steps, for drawing.
  function shapeOf(buffer, row) {
    const data = buffer.getChannelData(0), start = Math.floor(row.from * buffer.sampleRate), step = Math.floor(CLIP * buffer.sampleRate / 38);
    const shape = Array.from({ length: 38 }, (_, i) => {
      let sum = 0;
      for (let j = 0; j < step; j += 4) sum += (data[start + i * step + j] || 0) ** 2;
      return Math.sqrt(sum / (step / 4));
    });
    const top = Math.max(...shape) || 1;
    return shape.map((v) => Math.sqrt(v / top));
  }

  function mount(root) {
    if (root.heardToday) return root.heardToday;
    let minute = 5 * 60 + 5, playing = false, frame = 0, before = 0, chosen = null, turn = 0;
    const nodes = new Map(); // row -> its button and its track
    const live = new Map(); // bird id -> the clip that is sounding

    /* ---- Build ---- */
    const play = make("button", { type: "button", className: "ht-play" });
    const said = make("p", { className: "ht-said" });
    said.setAttribute("aria-live", "polite");
    const sun = make("input", { type: "range", className: "ht-sun", min: 0, max: DAY - 1, step: 1, value: minute });
    sun.setAttribute("aria-label", "Time of day");
    const hours = make("div", { className: "ht-hours" }, ...[["Midnight", 0], ["6 am", 6], ["Midday", 12], ["6 pm", 18], ["Midnight", 24]].map(([text, hour]) => {
      const span = make("span", { textContent: text }); span.style.left = `${hour / 24 * 100}%`; return span;
    }));
    hours.setAttribute("aria-hidden", "true");
    const line = make("i", { className: "ht-line" });
    const canvas = make("canvas", { className: "ht-ink" });
    const plot = make("div", { className: "ht-plot" });
    const names = make("div", { className: "ht-names" });
    const rise = SUNRISE / DAY * 100, set = SUNSET / DAY * 100;
    plot.style.backgroundImage = `linear-gradient(90deg, var(--ht-night) ${rise - 7}%, var(--ht-dawn) ${rise - 0.5}%, var(--ht-day) ${rise + 8}%, var(--ht-day) ${set - 9}%, var(--ht-dusk) ${set - 0.5}%, var(--ht-night) ${set + 6}%)`;
    for (const row of ROWS) {
      const button = make("button", { type: "button", className: "ht-bird" },
        make("img", { src: `${BIRDS}${row.id}.webp`, alt: "", width: 480, height: 360, loading: "lazy", decoding: "async" }), make("span", { textContent: row.name }));
      button.setAttribute("aria-label", `${row.name}, heard ${row.times.length} times. Play its song`);
      const track = make("div", { className: "ht-row" }, ...row.times.map((hour) => {
        const mark = make("i", { className: "ht-mark" }); mark.style.left = `${hour / 24 * 100}%`; return mark;
      }));
      track.style.setProperty("--bird", row.colour);
      names.append(button); plot.append(track);
      button.onclick = () => { chosen = { row, i: chosen && chosen.row === row ? chosen.i : -1 }; step(1); };
      button.onfocus = () => { if (!chosen || chosen.row !== row) { chosen = { row, i: -1 }; show(); } };
      nodes.set(row, { button, track });
    }
    plot.append(canvas, line);
    for (const el of [plot, canvas, line]) el.setAttribute("aria-hidden", "true");
    root.classList.add("heard-today");
    root.append(
      make("div", { className: "ht-bar" }, play, said),
      make("div", { className: "ht-chart" }, make("div", { className: "ht-rail" }, hours, sun), names, plot),
      make("p", { className: "ht-note", textContent: "An example day in early May. The songs are real recordings, but nothing at the farm is listening yet." }));

    /* ---- Show where we are ---- */
    function show() {
      const dark = minute < SUNRISE - 25 || minute > SUNSET + 25;
      root.classList.toggle("is-dark", dark);
      root.classList.toggle("is-playing", playing);
      play.textContent = playing ? "Pause" : "Play the day";
      sun.value = minute;
      sun.setAttribute("aria-valuetext", clock(minute));
      line.style.left = `${minute / DAY * 100}%`;
      for (const row of ROWS) {
        const { button, track } = nodes.get(row), mine = chosen && chosen.row === row;
        button.classList.toggle("is-chosen", !!mine);
        button.classList.toggle("is-singing", live.has(row.id));
        [...track.children].forEach((mark, i) => mark.classList.toggle("is-on", !!mine && i === chosen.i));
      }
    }
    function say(strong, text) { said.replaceChildren(make("b", { textContent: strong }), text ? ` ${text}` : ""); }
    say("Press a bird to hear it,", "or play the whole day.");

    /* ---- A bird sings ---- */
    async function sing(row, at, alone) {
      if (!wake()) return say("This browser can't play the songs.");
      const mine = ++turn;
      let song;
      try { song = await load(row); } catch (_) { return say("The songs didn't load.", "Check the connection and press again."); }
      if (alone && mine !== turn) return; // something else was pressed while this one loaded
      if (alone) hush();
      const old = live.get(row.id);
      if (old) { if (audio.currentTime - old.start < 0.7) return; old.fade(0.15); }
      const source = audio.createBufferSource(), gain = audio.createGain(), start = audio.currentTime + 0.02;
      source.buffer = song.buffer;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(row.gain * (alone ? 1 : 0.7), start + 0.06);
      gain.gain.setValueAtTime(row.gain * (alone ? 1 : 0.7), start + CLIP - 0.9);
      gain.gain.linearRampToValueAtTime(0, start + CLIP);
      source.connect(gain).connect(out);
      source.start(start, row.from, CLIP);
      const clip = {
        start, row, at, shape: song.shape,
        fade(seconds) { const now = audio.currentTime; gain.gain.cancelScheduledValues(now); gain.gain.setTargetAtTime(0, now, seconds / 3); source.stop(now + seconds); },
      };
      source.onended = () => { if (live.get(row.id) === clip) { live.delete(row.id); show(); } };
      live.set(row.id, clip);
      show(); run();
    }
    function hush() { for (const clip of live.values()) clip.fade(0.25); live.clear(); }

    // Move to one of the chosen bird's marks and play it.
    function step(by) {
      const { row } = chosen, n = row.times.length;
      chosen.i = chosen.i < 0 && by > 0 ? nearest(row) : (chosen.i + by + n) % n;
      pick(row, chosen.i);
    }
    function nearest(row) {
      const gaps = row.times.map((hour) => Math.abs(hour * 60 - minute));
      return gaps.indexOf(Math.min(...gaps));
    }
    function pick(row, i) {
      playing = false; chosen = { row, i }; minute = row.times[i] * 60;
      say(`${row.name}, ${clock(minute)}.`, row.fact);
      show(); sing(row, minute, true);
    }

    /* ---- The day goes by ---- */
    function move(to) { // every mark we pass on the way sings
      const from = minute; minute = Math.max(0, Math.min(DAY - 1, to));
      if (minute <= from) return;
      for (const row of ROWS) if (row.times.some((hour) => hour * 60 > from && hour * 60 <= minute)) sing(row, minute, false);
    }
    function tick(now) {
      frame = 0;
      if (!root.isConnected) return hush();
      const passed = Math.min(0.1, (now - before) / 1000); before = now;
      if (playing) {
        move(minute + passed * 60 / paceAt(minute));
        const names = [...live.values()].map((clip) => clip.row.name);
        const words = names.length > 3 ? `${names.length} birds singing` : names.join(", ").replace(/, ([^,]*)$/, " and $1").replace(/^(.)(.*)/, (_, a, b) => a + b.toLowerCase());
        const text = `${clock(Math.floor(minute / 5) * 5)}${words}`;
        if (text !== shown) { shown = text; say(clock(Math.floor(minute / 5) * 5), words); show(); }
        line.style.left = `${minute / DAY * 100}%`; sun.value = minute;
        if (minute >= DAY - 1) { playing = false; minute = 0; say("Midnight.", "Play it again, or press a bird."); show(); }
      }
      draw();
      if (playing || live.size) run();
    }
    function run() { if (!frame) { before = performance.now(); frame = requestAnimationFrame(tick); } }
    let shown = "";
    async function toggle() {
      if (playing) { playing = false; hush(); show(); return say("Paused.", clock(minute)); }
      if (!wake()) return say("This browser can't play the songs.");
      const mine = ++turn;
      say("Fetching the songs.");
      try { await Promise.all(ROWS.map(load)); } catch (_) { return say("The songs didn't load.", "Check the connection and press again."); }
      if (mine !== turn) return;
      hush(); chosen = null; playing = true;
      said.setAttribute("aria-live", "off"); // the words change every moment while it plays
      if (!started || minute >= DAY - 2) minute = started ? 0 : 4.2 * 60; // the first time, go straight to the dawn chorus
      started = true; show(); run();
    }
    let started = false;
    play.onclick = toggle;

    /* ---- The song, drawn from its mark as it plays ---- */
    const pen = canvas.getContext("2d");
    function draw() {
      const w = plot.clientWidth, h = plot.clientHeight;
      const dots = Math.min(2, (window.devicePixelRatio || 1) * plot.getBoundingClientRect().width / w); // the TV page is scaled to fit
      if (canvas.width !== Math.round(w * dots) || canvas.height !== Math.round(h * dots)) { canvas.width = Math.round(w * dots); canvas.height = Math.round(h * dots); }
      pen.setTransform(dots, 0, 0, dots, 0, 0); pen.clearRect(0, 0, w, h); pen.lineCap = "round";
      if (!audio) return;
      const high = h / ROWS.length, gap = Math.max(2.6, Math.min(high / 9, w / 170));
      for (const clip of live.values()) {
        const row = ROWS.indexOf(clip.row), y = (row + 0.5) * high, t = (audio.currentTime - clip.start) / CLIP;
        const length = 38 * gap, x0 = clip.at / DAY * w, x = x0 + length > w - 4 ? x0 - length - gap * 2 : x0 + gap * 2;
        const night = x0 / w < rise / 100 - 0.02 || x0 / w > set / 100 + 0.02;
        pen.globalAlpha = t > 0.85 ? Math.max(0, (1 - t) / 0.15) : 1;
        for (const [colour, width] of night ? [["#f5ecd2", gap * 0.55]] : [["#fffdf2", gap * 0.55 + 2.4], [clip.row.colour, gap * 0.55]]) {
          pen.strokeStyle = colour; pen.lineWidth = width; pen.beginPath();
          clip.shape.forEach((v, i) => {
            if (i / 38 > t) return;
            const tall = Math.max(0.5, v * high * 0.4); pen.moveTo(x + i * gap, y - tall); pen.lineTo(x + i * gap, y + tall);
          });
          pen.stroke();
        }
      }
      pen.globalAlpha = 1;
    }

    /* ---- Touch, mouse, keyboard and remote ---- */
    sun.oninput = () => { wake(); playing = false; ROWS.forEach((row) => load(row).catch(() => {})); const to = +sun.value; move(to); chosen = null; say(clock(minute), ""); show(); };
    let held = null;
    const minuteAt = (event) => { const box = plot.getBoundingClientRect(); return Math.max(0, Math.min(DAY - 1, (event.clientX - box.left) / box.width * DAY)); };
    plot.onpointerdown = (event) => {
      if (event.button) return;
      wake(); held = { x: event.clientX, moved: false };
    };
    plot.onpointermove = (event) => {
      if (!held) return;
      if (!held.moved && Math.abs(event.clientX - held.x) < 8) return;
      if (!held.moved) { held.moved = true; plot.setPointerCapture(event.pointerId); playing = false; chosen = null; minute = minuteAt({ clientX: held.x }); ROWS.forEach((row) => load(row).catch(() => {})); }
      move(minuteAt(event)); say(clock(minute), ""); show();
    };
    plot.onpointerup = (event) => {
      if (held && !held.moved) {
        const box = plot.getBoundingClientRect(), row = ROWS[Math.max(0, Math.min(ROWS.length - 1, Math.floor((event.clientY - box.top) / box.height * ROWS.length)))];
        minute = minuteAt(event); pick(row, nearest(row));
      }
      held = null;
    };
    plot.onpointercancel = () => { held = null; };
    root.addEventListener("pointerup", () => said.setAttribute("aria-live", "polite"));

    // Up and down move between the button and the birds. Left and right move through one bird's day.
    function key(name) {
      const stops = [play, ...ROWS.map((row) => nodes.get(row).button)], at = stops.indexOf(document.activeElement);
      if (name === "ArrowDown" || name === "ArrowUp") { const next = stops[at < 0 ? 0 : at + (name === "ArrowDown" ? 1 : -1)]; if (next) next.focus(); return !!next; }
      if (at < 0) return false;
      said.setAttribute("aria-live", "polite");
      if (name === "Enter") { stops[at].click(); return true; }
      if (at > 0 && (name === "ArrowRight" || name === "ArrowLeft")) { step(name === "ArrowRight" ? 1 : -1); return true; }
      return false;
    }
    root.addEventListener("keydown", (event) => {
      if (event.target === sun || !/^Arrow|^Enter$/.test(event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
      if (key(event.key)) event.preventDefault();
    });
    document.addEventListener("visibilitychange", () => { if (document.hidden && playing) toggle(); });

    show();
    root.heardToday = { key, stop() { playing = false; turn++; hush(); show(); }, focus() { play.focus(); } };
    return root.heardToday;
  }
  window.HeardToday = { mount };
  const start = () => document.querySelectorAll("[data-heard-today]").forEach(mount);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
