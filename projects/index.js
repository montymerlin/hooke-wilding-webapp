/* global window, document, Image, IntersectionObserver, requestAnimationFrame */
// Brings each card's stage and date up to date from data/projects-data.js, and draws the plants.
(function () {
  const { stages, stageMark, plant } = window.HookeStory;
  const projects = window.HOOKE_PROJECTS || [];
  const find = slug => projects.find(p => p.slug === slug);

  document.querySelectorAll("[data-stage-of]").forEach(mark => {
    const project = find(mark.dataset.stageOf);
    if (project) mark.innerHTML = stageMark(project.stage);
  });
  document.querySelectorAll("[data-date-of]").forEach(date => {
    const project = find(date.dataset.dateOf);
    if (project) date.textContent = "Updated " + new Date(project.updated + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  });
  document.querySelectorAll("[data-stage-key] > div").forEach((group, i) => group.insertAdjacentHTML("afterbegin", plant(stages[i].id)));
})();

// The covers. Each paints itself, waits a moment, then hands over to the next.
// Choosing one, or swiping, stops them taking turns. With reduced motion they stay finished and still.
(function () {
  const covers = document.querySelector("[data-covers]");
  if (!covers) return;
  const { clamp, lerp, ramp } = window.HookeStory;
  const track = covers.querySelector(".covers__track");
  const slides = [...covers.querySelectorAll("[data-cover]")];
  const bar = covers.querySelector("[data-covers-bar]");
  const names = [...bar.querySelectorAll("[data-go]")];
  const pause = bar.querySelector("[data-covers-pause]");
  const film = covers.querySelector("video");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const set = (el, name, value) => el.style.setProperty(name, value);

  // The butterflies come in from all sides, beating their wings, then settle and open them now and then.
  const fliers = [...covers.querySelectorAll(".flier")].map((el, i) => ({
    el, starts: [0, 500, 250, 100, 800, 1000, 650, 1300][i], from: [[480, -300], [620, 200], [-300, 340], [-380, -240], [340, -260], [80, 340], [420, 40], [-460, 240]][i]
  }));
  function flutter(slide, t) {
    fliers.forEach(({ el, starts, from }, i) => {
      const away = (1 - clamp((t - starts) / 2800)) ** 3;
      set(el, "--fx", `${(from[0] * away + Math.sin(t / 260 + i) * 34 * away).toFixed(1)}px`);
      set(el, "--fy", `${(from[1] * away + Math.cos(t / 210 + i * 2) * 46 * away).toFixed(1)}px`);
      set(el, "--tilt", `${(Math.sin(t / 300 + i) * 16 * away).toFixed(1)}deg`);
      const beating = 40 - 34 * Math.cos(t / 46 + i);
      const resting = 6 + 46 * Math.max(0, Math.sin(t / 420 + i * 1.7)) ** 8;
      set(el, "--wing", `${lerp(resting, beating, clamp(away * 6)).toFixed(1)}deg`);
    });
  }

  // Small print falls round the owl until the lamp comes on and one sheet stands out.
  const { chance, print, paint } = window.HookePapers;
  const canvas = covers.querySelector("[data-papers]");
  const slips = Array.from({ length: 30 }, (_, i) => ({ page: i % 12, x: chance(i), y: chance(i + 50), size: .5 + .7 * chance(i + 9), speed: .55 + .7 * chance(i + 31), sway: chance(i + 17) * 6.28 })).sort((a, b) => a.size - b.size);
  let pages = null;
  function fall(slide, t) {
    const lamp = ramp(t, 2600, 3900);
    set(slide, "--lamp", lamp.toFixed(3));
    set(slide, "--owl", ramp(t, 0, 2200).toFixed(3));
    if (!pages) pages = print();
    const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (!w) return;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    const ctx = canvas.getContext("2d"), tall = w < 741, clock = t / 1000, high = tall ? h * .7 : h;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    slips.forEach((s, i) => {
      const down = (s.y + clock * .075 * s.speed) % 1, swing = clock * .8 * s.speed + s.sway;
      const edge = tall ? ramp(down, 0, .1) * (1 - ramp(down, .78, .95)) : 1;
      paint(ctx, pages[s.page], {
        x: (tall ? s.x : .4 + s.x * .62) * w + Math.sin(swing) * 40 * s.size, y: (down * 1.4 - .2) * high, size: (tall ? 70 : 118) * s.size,
        turn: Math.sin(swing + .8) * .5, flip: Math.sin(swing * .8 + i) * 1.15, alpha: lerp(.92, .17, lamp) * edge, glow: 0, dpr
      });
    });
    if (lamp > 0) paint(ctx, pages[2], {
      x: (tall ? .25 : .52) * w, y: (tall ? .5 : .47) * high - (1 - lamp) * 90 + Math.sin(clock * 1.1) * 6, size: tall ? 104 : clamp(w * .125, 130, 200),
      turn: -.08 + Math.sin(clock * .8) * .02, flip: (1 - lamp) * 1.2, alpha: lamp, glow: .85, dpr
    });
  }
  if (document.fonts) document.fonts.ready.then(() => { if (pages) pages = print(); });

  // Each picture on the TV stays lit underneath the next, so a fade never shows the bare screen.
  const screens = [...covers.querySelectorAll(".cover__screen img")];
  const comesOn = [-1000, 900, 2300, 3500, 5000, 6700];

  // How long each stays, and what it looks like `t` milliseconds in.
  const plays = {
    "lost-species": {
      length: 7800,
      draw(slide, t) {
        set(slide, "--drift", ramp(t, 0, 7000).toFixed(4));
        set(slide, "--alive", ramp(t, 900, 3600).toFixed(3));
        set(slide, "--crane", ramp(t, 1100, 3900).toFixed(3));
        set(slide, "--beaver", ramp(t, 2000, 4800).toFixed(3));
      }
    },
    butterflies: { length: 7600, draw: flutter },
    "valley-map": {
      length: 8000,
      draw(slide, t) {
        set(slide, "--drift", ramp(t, 0, 7600).toFixed(4));
        set(slide, "--fields", ramp(t, 700, 3000).toFixed(3));
        set(slide, "--trees", ramp(t, 2100, 4500).toFixed(3));
        set(slide, "--water", ramp(t, 3600, 6000).toFixed(3));
      }
    },
    "wilding-agent": { length: 7600, draw: fall },
    "heard-a-birdy": {
      length: 9800,
      draw(slide, t) {
        // The film is soft on a sharp screen, so the finished painting fades in over its last frame.
        set(slide, "--bird", ramp(t, 6900, 7700).toFixed(3));
        if (!t && film.currentTime) film.currentTime = 0;
      }
    },
    "tv-app": {
      length: 9600,
      draw(slide, t) {
        screens.forEach((img, i) => set(img, "--lit", ramp(t, comesOn[i], comesOn[i] + 650).toFixed(3)));
        set(slide, "--night", ramp(t, 6500, 7900).toFixed(3));
      }
    }
  };
  const play = i => plays[slides[i].dataset.cover];

  // Only the first cover's pictures are in the page. The others are fetched just before they're needed.
  const fetched = [];
  function fetchCover(i) {
    if (fetched[i]) return fetched[i];
    const slide = slides[i];
    slide.querySelectorAll("[data-srcset]").forEach(n => { n.srcset = n.dataset.srcset; });
    slide.querySelectorAll("[data-poster]").forEach(n => { n.poster = n.dataset.poster; });
    slide.querySelectorAll("[data-src]").forEach(n => { n.src = n.dataset.src; });
    const pictures = [...slide.querySelectorAll("img")];
    slide.querySelectorAll("[data-pic]").forEach(n => {
      set(n, "--pic", `url("${n.dataset.pic}")`);
      pictures.push(Object.assign(new Image(), { src: n.dataset.pic }));
    });
    // A picture that fails or takes too long shouldn't hold up the rest.
    const late = new Promise(done => setTimeout(done, 4000));
    fetched[i] = Promise.race([late, Promise.all(pictures.map(n => n.decode().catch(() => {})))]);
    return fetched[i];
  }

  let now = 0, t = 0, last = 0, frame = 0, wanted = 0;
  let turns = true;      // whether they take turns
  let moving = true;     // whether the one in view is painting itself
  let seen = false, held = false, leaving = 0;

  const running = () => moving && seen && !document.hidden && !reduced.matches;

  function tick(time) {
    frame = 0;
    if (!running()) { last = 0; return; }
    t += last ? Math.min(time - last, 100) : 0;
    last = time;
    const { length, draw } = play(now);
    draw(slides[now], Math.min(t, length));
    set(names[now], "--through", clamp(t / length).toFixed(4));
    if (t >= length) {
      if (!turns) { moving = false; update(); return; }
      if (!held && wanted === now) show((now + 1) % slides.length);
    }
    frame = requestAnimationFrame(tick);
  }

  function update() {
    bar.hidden = false;
    pause.hidden = reduced.matches;
    pause.textContent = moving ? "Pause" : "Play";
    names.forEach((name, i) => {
      name.toggleAttribute("aria-current", i === now);
      if (i === now) name.setAttribute("aria-current", "true");
      set(name, "--through", reduced.matches ? +(i === now) : i === now ? clamp(t / play(now).length) : 0);
    });
    const filming = running() && slides[now].contains(film);
    if (filming && !film.ended) film.play().catch(() => {});
    else film.pause();
    if (running() && !frame) { last = 0; frame = requestAnimationFrame(tick); }
  }

  // Lay cover i over the one that's showing, and start it from the beginning.
  function begin(i) {
    const old = slides[now], next = slides[i];
    clearTimeout(leaving);
    if (old !== next && old.querySelector(".is-singing")) window.HookeSongs.stop(1);
    slides.forEach(slide => slide.classList.remove("is-leaving", "is-arriving", "is-on"));
    next.classList.add("is-on");
    now = i;
    t = 0;
    play(i).draw(next, reduced.matches ? play(i).length : 0);
    if (old !== next) {
      old.classList.add("is-leaving");
      next.classList.add("is-arriving");
      leaving = setTimeout(() => old.classList.remove("is-leaving"), 950);
    }
    update();
    fetchCover((i + 1) % slides.length);
  }

  function show(i) {
    wanted = i;
    fetchCover(i).then(() => { if (wanted === i && (i !== now || t)) begin(i); });
  }

  // Any choice by the visitor stops the turns, but lets the chosen cover finish painting.
  const choose = i => { turns = false; moving = true; show((i + slides.length) % slides.length); };
  names.forEach((name, i) => name.addEventListener("click", () => choose(i)));
  let touch = null;
  track.addEventListener("touchstart", event => { touch = event.touches.length === 1 ? event.touches[0] : null; }, { passive: true });
  track.addEventListener("touchend", event => {
    if (!touch) return;
    const across = event.changedTouches[0].clientX - touch.clientX, along = event.changedTouches[0].clientY - touch.clientY;
    touch = null;
    if (Math.abs(across) > 45 && Math.abs(across) > Math.abs(along) * 1.4) choose(now + (across < 0 ? 1 : -1));
  }, { passive: true });

  pause.addEventListener("click", () => {
    moving = !moving;
    turns = moving;
    if (moving && t >= play(now).length) begin(now);
    else update();
  });
  // Don't take the button away from someone who's about to press it.
  covers.querySelectorAll(".cover__go").forEach(go => {
    go.addEventListener("pointerenter", event => { held = event.pointerType === "mouse"; });
    go.addEventListener("pointerleave", () => { held = false; });
    go.addEventListener("focus", () => { held = true; });
    go.addEventListener("blur", () => { held = false; });
  });
  // Someone listening to a bird would like it to stay.
  covers.querySelectorAll("[data-song]").forEach(bird => bird.addEventListener("click", () => { turns = false; }));
  document.addEventListener("visibilitychange", update);
  reduced.addEventListener("change", () => begin(now));
  new IntersectionObserver(entries => { seen = entries[0].isIntersecting; update(); }, { threshold: .35 }).observe(track);
  begin(0);
})();
