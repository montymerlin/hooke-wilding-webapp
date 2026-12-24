/* global window, document */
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

// The two covers. Each paints itself, waits a moment, then hands over to the other.
// Choosing one, or swiping, stops them taking turns. With reduced motion they stay finished and still.
(function () {
  const covers = document.querySelector("[data-covers]");
  if (!covers) return;
  const { clamp, ramp } = window.HookeStory;
  const track = covers.querySelector(".covers__track");
  const slides = [...covers.querySelectorAll("[data-cover]")];
  const bar = covers.querySelector("[data-covers-bar]");
  const names = [...bar.querySelectorAll("[data-go]")];
  const pause = bar.querySelector("[data-covers-pause]");
  const film = covers.querySelector("video");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

  // How long each stays, and what it looks like `t` milliseconds in.
  const plays = {
    lost: {
      length: 8200,
      draw(slide, t) {
        slide.style.setProperty("--drift", ramp(t, 0, 7000).toFixed(4));
        slide.style.setProperty("--alive", ramp(t, 900, 3600).toFixed(3));
        slide.style.setProperty("--crane", ramp(t, 1100, 3900).toFixed(3));
        slide.style.setProperty("--beaver", ramp(t, 2000, 4800).toFixed(3));
      }
    },
    birdy: {
      length: 10600,
      draw(slide, t) {
        // The film is soft on a sharp screen, so the finished painting fades in over its last frame.
        slide.style.setProperty("--bird", ramp(t, 6900, 7700).toFixed(3));
        if (!t && film.currentTime) film.currentTime = 0;
      }
    }
  };
  const play = i => plays[slides[i].dataset.cover];

  let now = 0, t = 0, last = 0, frame = 0;
  let turns = true;      // whether they take turns
  let moving = true;     // whether the one in view is painting itself
  let seen = false, held = false, settle = 0;

  const running = () => moving && seen && !document.hidden && !reduced.matches;

  function tick(time) {
    frame = 0;
    if (!running()) { last = 0; return; }
    t += last ? Math.min(time - last, 100) : 0;
    last = time;
    const { length, draw } = play(now);
    draw(slides[now], Math.min(t, length));
    names[now].style.setProperty("--through", clamp(t / length).toFixed(4));
    if (t >= length) {
      if (!turns) { moving = false; update(); return; }
      if (!held) return show((now + 1) % slides.length);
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
      name.style.setProperty("--through", reduced.matches ? +(i === now) : i === now ? clamp(t / play(now).length) : 0);
    });
    const filming = running() && slides[now].dataset.cover === "birdy";
    if (filming && !film.ended) film.play().catch(() => {});
    else film.pause();
    if (running() && !frame) { last = 0; frame = requestAnimationFrame(tick); }
  }

  // Start the cover in view from the beginning, and wind the others back while nobody can see them.
  function begin(i) {
    now = i;
    t = 0;
    if (!reduced.matches) slides.forEach((slide, n) => play(n).draw(slide, 0));
    update();
  }

  const show = i => {
    track.scrollTo({ left: slides[i].offsetLeft - slides[0].offsetLeft, behavior: reduced.matches ? "auto" : "smooth" });
  };
  const inView = () => Math.round(track.scrollLeft / (slides[1].offsetLeft - slides[0].offsetLeft));

  track.addEventListener("scroll", () => {
    clearTimeout(settle);
    settle = setTimeout(() => { if (inView() !== now) begin(inView()); }, 90);
  }, { passive: true });

  // Any choice by the visitor stops the turns, but lets the chosen cover finish painting.
  const choose = () => { turns = false; moving = true; };
  track.addEventListener("pointerdown", event => { if (event.pointerType !== "mouse") turns = false; });
  track.addEventListener("wheel", event => { if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) turns = false; }, { passive: true });
  names.forEach((name, i) => name.addEventListener("click", () => {
    choose();
    if (i === now) begin(i); else show(i);
  }));
  pause.addEventListener("click", () => {
    moving = !moving;
    turns = moving;
    if (moving && t >= play(now).length) t = 0, play(now).draw(slides[now], 0);
    update();
  });
  track.addEventListener("pointerenter", event => { held = event.pointerType === "mouse"; });
  track.addEventListener("pointerleave", () => { held = false; });
  track.addEventListener("focusin", () => { held = true; });
  track.addEventListener("focusout", () => { held = false; });
  document.addEventListener("visibilitychange", update);
  reduced.addEventListener("change", () => {
    if (reduced.matches) slides.forEach((slide, n) => play(n).draw(slide, play(n).length));
    begin(now);
  });
  new IntersectionObserver(entries => { seen = entries[0].isIntersecting; update(); }, { threshold: .35 }).observe(track);
  begin(0);
})();
