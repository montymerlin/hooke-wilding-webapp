/* global window, document, requestAnimationFrame */
// Project Greenhouse. The drawing itself is in glasshouse.js.
(function () {
  const { scene, clamp, lerp, ramp } = window.HookeStory;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const house = name => window.HookeGlasshouse(document.querySelector(`[data-house="${name}"]`));
  const mix = (a, b, t) => a.map((n, i) => Math.round(lerp(n, b[i], t))).join(" ");
  // On a wide window the greenhouse stands to the right of the words. On a tall one it goes underneath them.
  const isTall = el => el.clientWidth < 741 || el.clientWidth / el.clientHeight < .8;
  const sizeFor = (el, wide, high) => Math.min(wide, high * el.clientHeight / el.clientWidth);
  // On a very wide window it stays near the words, and stops growing, so that the two never meet.
  const beside = (el, x, size, high) => ({ x: .5 + Math.min(x - .5, 400 / el.clientWidth), size: Math.min(sizeFor(el, size, high), 126 / el.clientWidth) });

  scene("opening", {
    live: true,
    setup(el) { el.house = house("opening"); },
    draw(p, { el, now, still }) {
      const tall = isTall(el), t = still ? 0 : now / 1000, k = still ? .5 : clamp(p);
      el.house.draw({
        ...(tall ? { x: .5, size: sizeFor(el, .136, .1) } : beside(el, .715, .083, .15)), y: tall ? .42 : .72,
        yaw: -.86 + k * .55, pitch: .17, open: .32 + .1 * Math.sin(t * .5), clock: t
      });
    }
  });

  scene("jigsaw", {
    live: true,
    setup(el) { el.house = house("jigsaw"); },
    draw(p, { el, now, still }) {
      const tall = isTall(el.firstElementChild), box = el.firstElementChild, noon = ramp(p, .3, .66);
      el.style.setProperty("--sky", mix([247, 232, 212], [188, 218, 230], noon));
      el.style.setProperty("--low", mix([243, 230, 203], [228, 236, 214], noon));
      el.house.draw({
        ...(tall ? { x: .5, size: sizeFor(box, .145, .1) } : beside(box, .68, .086, .15)), y: tall ? .78 : .76, spread: tall ? 1 : .68,
        yaw: lerp(-1.02, .42, ramp(p, .08, .98)), pitch: .15 + .1 * ramp(p, .5, 1),
        build: ramp(p, .15, .56), grow: ramp(p, .5, .74), open: ramp(p, .78, .9), mist: ramp(p, .9, .95) * .9,
        sun: lerp(.45, 1, noon), clock: still ? 0 : now / 1000
      });
    }
  });

  /* A day in the greenhouse. A simple sum: sunshine warms it, open windows cool it, and it loses heat to the air outside. */
  const kinds = {
    hot: { rise: 5.1, set: 21.2, low: 12, high: 25, gain: 12, cloud: 0, water: true },
    grey: { rise: 6.4, set: 20, low: 5, high: 12, gain: 9, cloud: .75, water: true },
    frost: { rise: 8.1, set: 16.5, low: -5, high: 3, gain: 11, cloud: .15, water: false, cold: true }
  };
  const STEP = 5;
  function live(kind) {
    const steps = [];
    let inside = kind.low + 2;
    // Two days, keeping the second, so that midnight joins up with midnight.
    for (let i = 0; i < 2 * 1440 / STEP; i++) {
      const hour = (i * STEP / 60) % 24, sun = Math.max(0, Math.sin((hour - kind.rise) / (kind.set - kind.rise) * Math.PI));
      const outside = lerp(kind.low, kind.high, .5 - .5 * Math.cos((hour - 4) / 24 * 2 * Math.PI));
      const wants = clamp((inside - 21) / 6), vent = wants * (sun > 0 || inside > 22 ? 1 : 0);
      const misting = vent > .85 && sun > .55 ? 1 : 0;
      const target = outside + 1.6 + kind.gain * sun * (1 - .72 * vent) - misting * 1.6;
      inside += (target - inside) * .09;
      steps.push({ hour, sun, outside, inside, vent, misting });
    }
    return steps.slice(1440 / STEP);
  }
  const days = Object.fromEntries(Object.entries(kinds).map(([name, kind]) => [name, live(kind)]));

  const clockFace = minutes => {
    const m = Math.round(minutes / 15) * 15 % 1440, h = Math.floor(m / 60), past = m % 60;
    if (!past && !h) return "Midnight";
    if (!past && h === 12) return "Noon";
    return `${h % 12 || 12}${past ? "." + past : ""}${h < 12 ? "am" : "pm"}`;
  };
  const degrees = n => `${Math.round(n) < 0 ? "−" : ""}${Math.abs(Math.round(n))}°`;
  function says(kind, at, before) {
    const { hour, inside, vent, misting, sun } = at;
    if (kind.water && hour >= 6 && hour < 7.25) return "The soil’s dry, so it’s watering now, before the day warms up.";
    if (kind.cold && hour >= 8 && hour < 9.5) return "The soil’s still damp. No water today.";
    if (kind.cold && sun <= 0 && inside < 2) return (inside < 0 ? "It’s below freezing in here." : "It’s nearly freezing in here.") + " It has sent a message: “Could someone cover the seedlings?”";
    if (misting) return "It’s hot. Every window that opens is open, and it’s damping down the floor.";
    if (vent > .12) return before && before.vent > vent + .004 ? "It’s cooling off, so it’s closing the windows a little at a time." : "It’s warming up, so it’s opening the windows a little at a time.";
    if (sun <= 0) return hour > 12 ? "The sun’s gone. It has shut the windows to keep the warmth in." : "All quiet. It’s keeping an eye on the temperature.";
    if (kind.cold) return "The sun’s out, and it’s keeping every bit of warmth. The windows stay shut.";
    return kind.cloud > .5 && hour > 9 ? "There isn’t much sun today. It’s staying shut and saving its battery." : "It’s cool enough, so the windows are shut for now.";
  }

  const area = document.querySelector("[data-tryday]");
  const stage = area.querySelector(".tryday__stage"), time = area.querySelector("[data-time]"), play = area.querySelector("[data-play]");
  const out = Object.fromEntries([...area.querySelectorAll("[data-out]")].map(n => [n.dataset.out, n]));
  const day = house("day");
  let minutes = Number(time.value), near = false, playing = false, last = 0, swing = 0, damp = 0, queued = false;

  const write = (node, text) => { if (node.textContent !== text) node.textContent = text; };
  function show(now) {
    queued = false;
    const gone = Math.min(60, now - last || 16); last = now;
    if (playing) {
      minutes = Math.min(1439, minutes + gone * .075);
      time.value = minutes;
      if (minutes >= 1439) stop();
    }
    const name = area.querySelector("[name=weather]:checked").value, kind = kinds[name], steps = days[name];
    const i = Math.min(steps.length - 1, Math.floor(minutes / STEP)), at = steps[i];
    // Windows take a moment to move, even when the slider jumps.
    swing = reduced.matches ? at.vent : swing + (at.vent - swing) * .12;
    damp = reduced.matches ? at.misting : damp + (at.misting - damp) * .06;
    const light = ramp(at.hour, kind.rise - 1.1, kind.rise + .9) * (1 - ramp(at.hour, kind.set - .9, kind.set + 1.1));
    const gold = Math.max(0, 1 - Math.abs(at.hour - kind.rise - .2) / 1.5, 1 - Math.abs(at.hour - kind.set + .2) / 1.5) * (1 - kind.cloud);
    const sky = [[23, 36, 58], kind.cloud > .5 ? [196, 206, 206] : kind.cold ? [203, 222, 236] : [160, 207, 228]], low = [[36, 52, 66], kind.cloud > .5 ? [222, 226, 214] : kind.cold ? [238, 241, 240] : [231, 238, 212]];
    const tint = (pair, warm, k) => mix(pair[0].map((n, j) => lerp(n, pair[1][j], light)), warm, gold * k);
    stage.style.setProperty("--sky", tint(sky, [226, 160, 122], .45));
    stage.style.setProperty("--low", tint(low, [250, 208, 150], .8));
    stage.style.setProperty("--says", light < .5 ? "247 236 217" : "43 58 44");
    const tall = isTall(stage);
    day.draw({
      ...(tall ? { x: .5, size: sizeFor(stage, .138, .12) } : beside(stage, .67, .082, .165)), y: tall ? .86 : .77,
      yaw: -.62 + (minutes / 1440 - .5) * .5, pitch: .2, open: swing, mist: damp, night: 1 - light, warm: (1 - light) * .75,
      sun: at.sun * (1 - kind.cloud * .6), frost: kind.cold ? 1 : 0, grow: kind.cold ? .16 : name === "grey" ? .5 : 1, clock: reduced.matches ? 0 : now / 1000
    });
    write(out.time, clockFace(minutes));
    write(out.does, says(kind, at, steps[Math.max(0, i - 2)]));
    write(out.inside, degrees(at.inside)); write(out.outside, degrees(at.outside));
    write(out.windows, at.vent > .85 ? "wide open" : at.vent > .12 ? "ajar" : "shut");
    time.setAttribute("aria-valuetext", `${clockFace(minutes)}, ${degrees(at.inside)} inside`);
    if (near && !document.hidden && (!reduced.matches || playing)) queue();
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(show); } }
  function stop() { playing = false; play.textContent = "Play the day"; }
  time.addEventListener("input", () => { stop(); minutes = Number(time.value); queue(); });
  area.querySelectorAll("[name=weather]").forEach(n => n.addEventListener("change", queue));
  play.addEventListener("click", () => {
    if (playing) return stop();
    playing = true; play.textContent = "Pause";
    if (minutes >= 1435) minutes = 0;
    queue();
  });
  new window.IntersectionObserver(entries => { near = entries[0].isIntersecting; if (!near && playing) stop(); queue(); }, { rootMargin: "20% 0px" }).observe(stage);
  window.addEventListener("resize", queue);
  document.addEventListener("visibilitychange", queue);
})();
