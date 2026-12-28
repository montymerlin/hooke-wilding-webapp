/* Press to hear: turns any picture of a bird into something you can press to hear it sing.
 *
 * Load this file and press-to-hear.css, then name a recording from assets/field-guide/sounds/:
 *   <figure data-song="wren">…</figure>              the whole figure can be pressed
 *   <button data-song="wren" hidden>Hear it</button>  a button of your own, shown once it can work
 * Pressing again stops it, and only one pressed bird sings at a time. Everything on the page that shows the
 * singing bird gets the class is-singing. A picture inside aria-hidden can be pressed with a mouse or a finger
 * only, so give the page another way to hear that bird.
 *
 * Every recording is credited at /projects/heard-a-birdy#song-credits.
 *
 * window.HookeSongs:
 *   press(id)       sings, or stops if it's already singing
 *   chorus(parts)   several birds together. Each part is { id, at, from, length, gain, pan }, with times in seconds
 *   fetch(ids)      gets recordings ready early
 *   stop()          fades everything out
 */
(function () {
  "use strict";
  const SOUNDS = "/assets/field-guide/sounds/";
  // Brings each recording to about the same loudness. Measured with ffmpeg's ebur128; the quietest are held back so their hiss isn't raised too.
  const LEVEL = {
    "barn-owl": 1, "blackbird": 1.5, "blackcap": 1.1, "blue-tit": 2.8, "bullfinch": 1.4, "buzzard": 1.3, "carrion-crow": 1.8, "chaffinch": 1.3,
    "coal-tit": 2.8, "collared-dove": 1.5, "dunnock": 1.6, "fieldfare": 2.2, "goldcrest": 1.2, "goldfinch": 1.8, "great-spotted-woodpecker": 1.1,
    "great-tit": 2.4, "green-woodpecker": 1.8, "greenfinch": 1.9, "house-sparrow": 1.9, "jackdaw": 1.6, "jay": 1.5, "little-owl": 1.3,
    "long-tailed-tit": 1.8, "magpie": 1.6, "mallard": 2.2, "nuthatch": 1.2, "pheasant": 2, "pied-wagtail": 1.9, "redwing": 1.5, "robin": 1,
    "rook": 2, "siskin": 1.6, "song-thrush": 1.3, "sparrowhawk": 1.7, "starling": 1.5, "tawny-owl": 1.7, "treecreeper": 1.2, "woodpigeon": 1.7, "wren": 2.4,
    "black-headed-gull": 1.2, "common-gull": 1.6, "feral-pigeon": 1.2, "herring-gull": 1.2, "long-eared-owl": 1.4, "short-eared-owl": 1.6
  };

  let audio, out, turn = 0, pressed = null;
  const files = new Map(), songs = new Map(); // id -> a promise of the file, and of the decoded recording
  const live = new Set(); // everything that is sounding, or about to

  // Browsers only allow sound after a press, so this has to run inside one.
  function wake() {
    if (!audio) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return false;
      if (navigator.audioSession) navigator.audioSession.type = "playback"; // so an iPhone on silent still sings when asked
      audio = new Context();
      out = audio.createDynamicsCompressor(); // stops several birds at once from distorting
      out.threshold.value = -14; out.ratio.value = 8; out.attack.value = .002;
      out.connect(audio.destination);
    }
    if (audio.state !== "running") audio.resume();
    return true;
  }
  function file(id) {
    if (!files.has(id)) {
      const got = fetch(`${SOUNDS}${id}.mp3`).then(answer => { if (!answer.ok) throw new Error(answer.status); return answer.arrayBuffer(); });
      got.catch(() => files.delete(id)); // so that the next press tries again
      files.set(id, got);
    }
    return files.get(id);
  }
  function load(id) {
    if (!songs.has(id)) {
      const song = file(id).then(data => new Promise((done, fail) => { const p = audio.decodeAudioData(data, done, fail); if (p) p.catch(fail); }));
      song.catch(() => { songs.delete(id); files.delete(id); });
      songs.set(id, song);
    }
    return songs.get(id);
  }

  function show() {
    const singing = new Set([...live].filter(clip => clip.heard).map(clip => clip.id));
    if (pressed) singing.add(pressed);
    document.querySelectorAll("[data-song]").forEach(el => {
      const on = singing.has(el.dataset.song);
      el.classList.toggle("is-singing", on);
      const button = el.matches("button") ? el : el.querySelector(":scope > button.song-press");
      if (button) button.setAttribute("aria-pressed", on);
    });
  }

  function start(id, buffer, { from = 0, length = buffer.duration, gain = 1, pan = 0, when = audio.currentTime + .02 } = {}) {
    const source = audio.createBufferSource(), level = audio.createGain();
    const lasts = Math.min(length, buffer.duration - from), loud = gain * (LEVEL[id] || 1.5), fade = Math.min(.8, lasts / 4);
    source.buffer = buffer;
    level.gain.setValueAtTime(0, when);
    level.gain.linearRampToValueAtTime(loud, when + .06);
    level.gain.setValueAtTime(loud, when + lasts - fade);
    level.gain.linearRampToValueAtTime(0, when + lasts);
    source.connect(level);
    if (pan && audio.createStereoPanner) { const side = audio.createStereoPanner(); side.pan.value = pan; level.connect(side).connect(out); }
    else level.connect(out);
    source.start(when, from, lasts);
    const clip = {
      id, heard: false,
      stop(seconds) {
        clearTimeout(clip.timer); live.delete(clip);
        const now = audio.currentTime;
        level.gain.cancelScheduledValues(now); level.gain.setTargetAtTime(0, now, seconds / 4);
        source.stop(now + seconds);
      }
    };
    clip.timer = setTimeout(() => { clip.heard = true; show(); }, Math.max(0, when - audio.currentTime) * 1000);
    source.onended = () => {
      if (!live.delete(clip)) return;
      if (pressed === id) pressed = null;
      show();
    };
    live.add(clip);
  }

  function stop(seconds = .3) {
    turn++;
    pressed = null;
    [...live].forEach(clip => clip.stop(seconds));
    show();
  }

  async function press(id) {
    const again = pressed === id;
    stop();
    if (again) return;
    if (!wake()) return say("This browser can’t play the songs.");
    const mine = turn;
    pressed = id;
    show();
    try {
      const buffer = await load(id);
      if (mine === turn) start(id, buffer);
    } catch (_) {
      if (mine !== turn) return;
      pressed = null;
      show();
      say("The song didn’t load. Check the connection and press again.");
    }
  }

  function chorus(parts) {
    stop();
    if (!wake()) return;
    const mine = turn, begun = performance.now();
    parts.forEach(({ at = 0, ...part }) => load(part.id).then(buffer => {
      if (mine !== turn) return;
      const wait = at - (performance.now() - begun) / 1000;
      start(part.id, buffer, { ...part, when: audio.currentTime + Math.max(.02, wait) });
    }).catch(() => {})); // a bird that doesn't load leaves the others singing
  }

  // A short message, for when a song can't be played.
  let note, noteTimer;
  function say(text) {
    if (!note) { note = document.createElement("p"); note.className = "song-note"; note.setAttribute("role", "status"); document.body.append(note); }
    note.textContent = text;
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => { note.textContent = ""; }, 5000);
  }

  function setUp() {
    document.querySelectorAll("[data-song]").forEach(el => {
      const id = el.dataset.song;
      if (el.matches("button")) {
        el.hidden = false;
        el.setAttribute("aria-pressed", "false");
        el.addEventListener("click", () => press(id));
        return;
      }
      const button = document.createElement(el.closest("[aria-hidden=true]") ? "span" : "button");
      button.className = "song-press";
      if (button.matches("button")) {
        button.type = "button";
        button.setAttribute("aria-label", `Hear the ${id.replace(/-/g, " ").replace(/ (eared|headed|tailed)/, "-$1")}`);
        button.setAttribute("aria-pressed", "false");
      }
      button.addEventListener("click", () => press(id));
      el.append(button);
    });
    document.documentElement.classList.add("can-sing");
  }
  document.addEventListener("visibilitychange", () => { if (document.hidden && (live.size || pressed)) stop(); });

  window.HookeSongs = { press, chorus, stop, fetch: ids => ids.forEach(id => file(id).catch(() => {})) };
  // Set up as soon as this deferred script runs, so the scripts after it find the buttons in place.
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", setUp); else setUp();
})();
