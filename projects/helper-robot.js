/* global window, document */
(function () {
  const { scene, clamp, lerp, ramp, queue } = window.HookeStory;
  const stillQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const TAU = Math.PI * 2;
  const wave = (t, every, by = 1) => Math.sin(t * TAU / every) * by;
  // A quick blink every few seconds, sometimes two.
  const blink = t => { const n = t % 4.3, m = (t + 1.1) % 12.7; return Math.max(0, 1 - Math.abs(n - .1) / .09, 1 - Math.abs(m - .1) / .09); };
  const arc = t => Math.sin(clamp(t) * Math.PI);

  // Pip's eyes follow the pointer.
  const pointer = { x: null, y: null };
  window.addEventListener("pointermove", e => { if (e.pointerType !== "touch") { pointer.x = e.clientX; pointer.y = e.clientY; } }, { passive: true });
  const lookFrom = box => pointer.x === null ? [0, 0] : [clamp((pointer.x - box.left - box.width / 2) / (window.innerWidth * .4), -1, 1), clamp((pointer.y - box.top - box.height * .4) / (window.innerHeight * .4), -1, 1)];

  // Walking: where the hands and feet go for a given distance.
  function stride(distance, amount = 1) {
    const a = distance / 150 * TAU, foot = o => { const s = Math.sin(a + o), c = Math.cos(a + o); return [s * 34 * amount, -Math.max(0, c) * 26 * amount, (s < 0 && c > 0 ? 24 : s > .4 ? -14 : 0) * amount]; };
    const l = foot(0), r = foot(Math.PI);
    return {
      feet: [[lerp(-27, -8 + l[0], amount), l[1], l[2]], [lerp(27, 8 + r[0], amount), r[1], r[2]]],
      hands: [[-78 + Math.sin(a + Math.PI) * 22 * amount, -98 + Math.abs(Math.sin(a)) * -6], [78 + Math.sin(a) * 22 * amount, -98 + Math.abs(Math.sin(a)) * -6]],
      bob: Math.abs(Math.cos(a)) * 9 * amount, tilt: Math.sin(a) * 2.5 * amount, sway: Math.sin(a * 2) * .8 * amount
    };
  }

  /* Opening: Pip keeps the planet turning, and stops to say hello. */
  const hello = document.querySelector("[data-hello]"), helloSays = document.querySelector("[data-hello-says]"), helloSvg = document.querySelector("[data-hello-pip]");
  const greetings = ["Hello! I’m Pip.", "Have you watered anything today?", "Mind the hens.", "I like your hat. Are you wearing a hat?", "One day I’ll have knees."];
  const first = window.HookePip(helloSvg);
  let greeted = -99, greeting = 0, hush, clockNow = 0;
  hello.addEventListener("click", () => {
    greeted = clockNow;
    helloSays.textContent = greetings[greeting++ % greetings.length];
    helloSays.classList.add("is-on");
    window.clearTimeout(hush);
    hush = window.setTimeout(() => { helloSays.classList.remove("is-on"); greeted = -99; queue(); }, 3600);
    queue();
  });
  let paced = 0, before = 0;
  scene("opening", {
    live: true,
    draw(p, { now, still, el }) {
      el.style.setProperty("--p", still ? .5 : clamp(p).toFixed(3));
      const t = still ? 0 : now / 1000, dt = Math.min(.05, Math.max(0, t - before));
      before = t; clockNow = t;
      const since = t - greeted, greets = still ? (greeted > -99 ? 1 : 0) : ramp(since, 0, .25) * (1 - ramp(since, 3.2, 3.7));
      const box = helloSvg.getBoundingClientRect(), look = still ? [0, 0] : lookFrom(box);
      paced += dt * 74 * (1 - greets);
      const walk = stride(paced, still ? 0 : 1 - greets), hop = still ? 0 : arc(since / .55) * 46 + arc((since - .55) / .4) * 18;
      const up = still ? 1 : Math.max(greets, 0);
      first.pose({
        turn: lerp(.55, look[0] * .4, greets), look, blink: still ? 0 : blink(t), sway: wave(t, 2.6, .5) + walk.sway + hop / 40,
        feet: walk.feet.map(f => [f[0], f[1] - hop, f[2]]), bob: walk.bob + hop, tilt: walk.tilt + greets * -5, squash: still ? 0 : arc((since - .5) / .16) * .8,
        hands: [walk.hands[0], [lerp(walk.hands[1][0], 112 + (still ? 0 : Math.sin(t * 11) * 17), up), lerp(walk.hands[1][1], -246, up)]],
        mood: greets > .5 ? "joy" : "happy", blush: .5 + greets * .5
      });
    }
  });

  /* The walk, from a shelf indoors to a bench in the garden. Distances are in the world's own units, 900 to the height of the window. */
  const worldEnd = 8230, floor = 812, shelf = [1400, 600];
  const between = (p, stops) => {
    for (let i = 1; i < stops.length; i++) if (p < stops[i][0]) return lerp(stops[i - 1][1], stops[i][1], ramp(p, stops[i - 1][0], stops[i][0]));
    return stops[stops.length - 1][1];
  };
  const pipAt = p => between(p, [[.275, 2450], [.335, 1570], [.365, 1570], [.425, 3070], [.545, 3070], [.61, 4500], [.70, 4500], [.785, 6075], [.875, 6075], [.94, 7320], [1, 7320]]);
  const watched = p => between(p, [[0, 1400], [.135, 1400], [.26, 1880], [.30, 1570], [.365, 1570], [.425, 3070], [.545, 3070], [.61, 4500], [.70, 4500], [.785, 6075], [.875, 6075], [.94, 7320], [1, 7330]]);

  const leafShape = "M0 0C8-12 24-12 32 0 24 12 8 12 0 0Z";
  // Pip's way of joining things up: vines. [path, when it starts growing, when it arrives]
  const vines = [
    ["M1482 548C1560 548 1560 452 1690 448", .135, .165],
    ["M1484 566C1570 566 1590 690 1706 694", .16, .195],
    ["M1786 440C1880 430 1960 360 1960 226", .185, .215],
    ["M1786 466C1850 500 1900 420 1994 512", .21, .245]
  ];
  let journey, artist, props, glow, far, near, stage, size = { w: 0, h: 0, view: 0 }, drawnVines = [];
  const mid = (list, x) => { let i = 1; while (i < list.length - 1 && x > list[i][0]) i++; const [a, b] = [list[i - 1], list[i]], t = clamp((x - a[0]) / (b[0] - a[0])); return a[1].map((v, k) => Math.round(lerp(v, b[1][k], t))).join(" "); };
  const air = [[2000, [224, 238, 226]], [2300, [248, 235, 203]], [3470, [248, 235, 203]], [3730, [249, 227, 213]], [4870, [249, 227, 213]], [5270, [200, 229, 236]]];
  const petals = Array.from({ length: 14 }, (_, i) => `<ellipse cy="-34" rx="9" ry="17" fill="${i % 2 ? "#f4c23f" : "#f0ae2e"}" stroke="#53301f" stroke-width="2.5" transform="rotate(${i * 360 / 14})"/>`).join("");
  const flower = `<path d="M0 0Q6-90 0-200" fill="none" stroke="#53301f" stroke-width="11" stroke-linecap="round"/><path d="M0 0Q6-90 0-200" fill="none" stroke="#6d9a45" stroke-width="6" stroke-linecap="round"/><g fill="#8fbb52" stroke="#53301f" stroke-width="2.5"><path transform="translate(2-70) rotate(-24) scale(1.5)" d="${leafShape}"/><path transform="translate(3-110) rotate(204) scale(1.4)" d="${leafShape}"/></g><g data-face transform="translate(0-200)">${petals}<circle r="23" fill="#6b4326" stroke="#53301f" stroke-width="3"/><path d="M-9-3q2-5 5 0M4-3q2-5 5 0M-7 6q7 7 14 0" fill="none" stroke="#ffe9a8" stroke-width="2.5" stroke-linecap="round"/></g>`;

  scene("journey", {
    live: true,
    setup(el) {
      stage = el.querySelector(".scene__stage"); far = el.querySelector("[data-far]"); near = el.querySelector("[data-near]");
      artist = el.querySelector("[data-journey-pip]"); glow = el.querySelector("[data-journey-glow]");
      artist.innerHTML = `<g data-props>
        <g data-vines fill="none" stroke-linecap="round">${vines.map(v => `<g><path d="${v[0]}" stroke="#53301f" stroke-width="9"/><path d="${v[0]}" stroke="#7aa84a" stroke-width="4.5"/><g data-leaves></g></g>`).join("")}</g>
        <g data-meter transform="translate(1738 448)"><circle r="30" fill="none" stroke="#e8dcc0" stroke-width="9"/><circle data-dial r="30" fill="none" stroke="#e9a92f" stroke-width="9" stroke-dasharray="188.5" transform="rotate(-90)" stroke-linecap="round"/><circle r="10" fill="#f2bd3d"/><path d="M0-15v-4M0 15v4M-15 0h-4M15 0h4M-11-11l-3-3M11-11l3-3M-11 11l-3 3M11 11l3 3" stroke="#f2bd3d" stroke-width="3" stroke-linecap="round"/></g>
        <path data-lamp d="M1916 214h88l74 300h-236Z" fill="#ffe28d" opacity="0"/>
        <g data-warm fill="none" stroke="#e08a62" stroke-width="6" stroke-linecap="round"><path d="M1726 626q-9-12 0-24t0-24M1774 626q-9-12 0-24t0-24M1822 626q-9-12 0-24t0-24"/></g>
        <path data-drip d="M1994 548c6 10 9 14 9 19a9 9 0 0 1-18 0c0-5 3-9 9-19Z" fill="#6fb6cc" stroke="#53301f" stroke-width="2"/>
        <g data-boots><g transform="translate(4473 812)"><path d="M-17-46h33v24c10 2 21 7 21 17v5h-54Z" fill="#f2bd3d" stroke="#53301f" stroke-width="3" stroke-linejoin="round"/><path d="M-17-46h33v9h-33Z" fill="#fbdc83" stroke="#53301f" stroke-width="3"/></g><g transform="translate(4527 812)"><path d="M-17-46h33v24c10 2 21 7 21 17v5h-54Z" fill="#f2bd3d" stroke="#53301f" stroke-width="3" stroke-linejoin="round"/><path d="M-17-46h33v9h-33Z" fill="#fbdc83" stroke="#53301f" stroke-width="3"/></g></g>
        <g data-flower="0">${flower}</g><g data-flower="1">${flower}</g>
        <g data-water fill="#6fb6cc" stroke="#53301f" stroke-width="1.5">${"<path d=\"M0-9c5 8 7 10 7 14a7 7 0 0 1-14 0c0-4 2-6 7-14Z\"/>".repeat(9)}</g>
      </g><g data-robot></g><g data-robin><g stroke="#53301f" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"><path d="M-4 0v11M6 0v11" stroke="#8a5a33"/><path d="M-22-14l-26 8 24 6Z" fill="#8a6238"/><path d="M-26-10C-26-34-8-52 10-52c14 0 22 10 22 22C32-10 16 2 0 2-14 2-26-2-26-10Z" fill="#a67a4a"/><path d="M12-46c12-2 20 6 20 16 0 14-10 24-20 24-10-8-14-28 0-40Z" fill="#e8673c"/><path d="M32-38l13 4-13 5Z" fill="#53301f"/><path data-wing d="M-20-22c8-8 20-6 24 2-4 10-16 12-24 8Z" fill="#8a6238"/></g><circle cx="20" cy="-40" r="2.8" fill="#53301f"/></g>`;
      glow.innerHTML = `<defs><radialGradient id="fly"><stop offset="0" stop-color="#fffbd6"/><stop offset=".25" stop-color="#ffe88a" stop-opacity=".9"/><stop offset="1" stop-color="#ffd75e" stop-opacity="0"/></radialGradient></defs><g data-flies>${Array.from({ length: 22 }, () => '<circle r="17" fill="url(#fly)"/>').join("")}</g>`;
      props = {};
      ["props", "dial", "lamp", "warm", "drip", "boots", "water", "robin", "wing"].forEach(n => { props[n] = artist.querySelector(`[data-${n}]`); });
      props.flowers = [...artist.querySelectorAll("[data-flower]")]; props.flies = [...glow.querySelectorAll("circle")]; props.drops = [...props.water.children];
      journey = window.HookePip(artist.querySelector("[data-robot]"));
      drawnVines = [...artist.querySelectorAll("[data-vines] > g")].map((g, i) => {
        const lines = [...g.querySelectorAll(":scope > path")], length = lines[0].getTotalLength(), leaves = g.querySelector("[data-leaves]"), count = Math.floor(length / 34);
        lines.forEach(l => { l.style.strokeDasharray = `${length} ${length}`; });
        leaves.innerHTML = Array.from({ length: count }, (_, k) => { const at = (k + .7) / count * length, a = lines[0].getPointAtLength(at), b = lines[0].getPointAtLength(at + 1), turn = Math.atan2(b.y - a.y, b.x - a.x) * 57.3 + (k % 2 ? 48 : -48); return `<g transform="translate(${a.x.toFixed(1)} ${a.y.toFixed(1)}) rotate(${turn.toFixed(0)})"><path d="${leafShape}" fill="${k % 2 ? "#8fbb52" : "#a9cf63"}" stroke="#53301f" stroke-width="2.5"/></g>`; }).join("");
        return { lines, length, leaves: [...leaves.children].map(n => n.firstChild), from: vines[i][1], to: vines[i][2] };
      });
      const fit = () => {
        const w = stage.clientWidth, h = stage.clientHeight;
        if (!w || !h) return;
        size = { w, h, view: w / h * 900, tall: w <= 740 || w / h <= .8 };
        el.style.setProperty("--u", `${h / 900}px`);
        [artist, glow].forEach(s => s.setAttribute("viewBox", `0 0 ${size.view.toFixed(1)} 900`));
        queue();
      };
      fit();
      new window.ResizeObserver(fit).observe(stage);
    },
    draw(p, { now, still, el }) {
      if (!size.w) return;
      const t = still ? 0 : now / 1000, unit = size.h / 900, view = size.view;
      const cam = clamp(watched(p) - (size.tall ? view * .5 : Math.min(view * .6, 864 + Math.max(0, view - 1440) * .35)), 0, worldEnd - view);
      near.style.transform = `translate3d(${(-cam * unit).toFixed(1)}px,0,0)`;
      // The hills are only in sight from the garden, and slide past more slowly.
      const furthest = worldEnd - view, start = Math.max(0, 5070 - view);
      far.style.transform = `translate3d(${(-clamp((cam - start) / (furthest - start)) * Math.max(0, 3200 - view) * unit).toFixed(1)}px,0,0)`;
      far.style.visibility = cam + view > 5010 ? "visible" : "hidden";
      props.props.setAttribute("transform", `translate(${(-cam).toFixed(1)} 0)`);
      const dusk = ramp(p, .87, .97);
      el.style.setProperty("--dusk", (dusk * .6).toFixed(3));
      el.style.setProperty("--sky", mid([[0, [178, 222, 236]], [.4, [240, 228, 200]], [1, [250, 205, 160]]], dusk)); el.style.setProperty("--low", mid([[0, [233, 243, 221]], [1, [255, 226, 178]]], dusk));
      el.style.setProperty("--air", dusk > 0 ? mid([[0, [200, 229, 236]], [.4, [240, 226, 200]], [1, [246, 196, 150]]], dusk) : mid(air, cam + view / 2));

      // Indoors: vines grow out of the box, and things wake up as they arrive.
      drawnVines.forEach(v => {
        const g = ramp(p, v.from, v.to);
        v.lines.forEach(l => { l.style.strokeDashoffset = (v.length * (1 - g)).toFixed(1); l.style.opacity = g > .01 ? 1 : 0; });
        v.leaves.forEach((n, k) => n.setAttribute("transform", `scale(${clamp((g * 1.25 - (k + .7) / v.leaves.length) * 6).toFixed(2)})`));
      });
      const [power, heat, light, tap] = vines.map(v => ramp(p, v[2] - .006, v[2] + .012));
      props.dial.style.strokeDashoffset = (188.5 * (1 - power * .82)).toFixed(1); props.dial.style.opacity = power > .01 ? 1 : 0;
      props.lamp.style.opacity = (light * .5).toFixed(2); props.warm.style.opacity = (heat * (.7 + wave(t, 2.2, .3))).toFixed(2);
      const drip = still ? .3 : t % 1.1 / 1.1;
      props.drip.style.display = tap < .5 && drip < .5 ? "" : "none"; props.drip.setAttribute("transform", `translate(0 ${(drip * drip * 120).toFixed(1)})`);

      // Pip
      let x = pipAt(p), pose;
      const breathe = wave(t, 3.4, 1), bl = still ? 0 : blink(t);
      const landed = p >= .355, hasLegs = p >= .635;
      props.boots.style.display = hasLegs ? "none" : "";
      const speed = Math.min(1, Math.abs(pipAt(p + .002) - pipAt(p - .002)) / 26);
      if (p < .275) {
        const at = p < .14 ? [wave(t, 7, .5), 0] : [.9, lerp(-.3, .6, ramp(wave(t, 5), -1, 1))];
        pose = { body: 0, x: shelf[0], y: shelf[1], turn: p < .14 ? wave(t, 9, .35) : .6, look: at, mood: p > .25 ? "joy" : "happy", tilt: wave(t, 5.2, 2.5), squash: breathe * .25, sway: breathe };
        x = shelf[0];
      } else if (!landed) {
        // Its new body rolls in, and the box jumps on.
        const jump = clamp((p - .333) / .022), neck = floor - 184.6;
        const hx = lerp(shelf[0], x, jump * jump * (3 - 2 * jump)), hy = lerp(shelf[1], neck, jump * jump) - arc(jump) * 150;
        pose = { x, y: floor, wheel: 1, legs: 0, roll: (x - 1570) / 37 * 57.3, head: jump > 0 ? [hx - x, hy - neck] : [shelf[0] - x, shelf[1] - neck], turn: .5 * (1 - jump), look: [1, .6], mood: "oh", tilt: jump * -14 * (1 - jump) * 4, sway: jump * 3, hands: [[lerp(-78, -86, jump), lerp(-98, -236, ramp(p, .32, .34))], [lerp(78, 86, jump), lerp(-98, -236, ramp(p, .32, .34))]] };
      } else if (!hasLegs) {
        const bump = arc((p - .355) / .012), read = ramp(p, .418, .432) * (1 - ramp(p, .54, .55)), crouch = arc((p - .608) / .012), leap = ramp(p, .616, .635);
        pose = { x, y: floor, wheel: 1 - leap, legs: leap * .84, roll: (x - 1570) / 37 * 57.3, lean: speed * .9, squash: bump * 1.2 + crouch, bob: leap * 74 + (speed > .1 ? 0 : breathe), turn: lerp(.7, 0, read) * (p < .37 ? 0 : 1),
          hold: read > .5 ? "book" : "", hands: read > 0 ? [[lerp(-78, -50, read), lerp(-98, -112, read)], [lerp(78, 58, read), lerp(-98, -112, read)]] : [[-84 - speed * 14, -98 - speed * 24], [70 - speed * 14, -98 - speed * 20]],
          look: read > .5 ? [wave(t, 3.1, .7), .9] : [.4, 0], mood: p < .385 ? "joy" : p > .60 ? "oh" : "happy", blink: bl, sway: breathe * .5 + speed, tilt: read * 4 };
        if (leap > .02) { const up = leap * 74; pose.feet = [[-27, 0, 0], [27, 0, 0]]; pose.hands = [[-100, -120 - up * .9], [100, -120 - up * .9]]; pose.turn = 0; }
      } else {
        const sit = ramp(p, .925, .942), walk = stride(x - 4500, speed * (1 - sit)), fall = 1 - ramp(p, .635, .648), thud = arc((p - .647) / .012);
        const dance = ramp(p, .655, .665) * (1 - ramp(p, .70, .708)), water = ramp(p, .782, .795) * (1 - ramp(p, .872, .882)), can = p > .708 && p < .925;
        const hopTo = arc((p - .925) / .017) * 40;
        pose = { x, y: lerp(floor, 777, sit) - hopTo, bob: walk.bob + fall * 74 + Math.abs(wave(t, 1.1, 12)) * dance, squash: thud * 1.3, lean: speed * .35 * (1 - sit) + wave(t, 2.2, .7) * dance, tilt: walk.tilt + wave(t, 2.2, -5) * dance + water * 6,
          feet: walk.feet, hands: walk.hands, turn: speed * .75 + water * .7, look: water ? [.9, .5] : [speed * .5, 0], blink: bl, sway: walk.sway + breathe * .5 + dance * wave(t, 1.1, 1), mood: fall > .4 ? "oh" : dance > .4 || (water > .5 && t % 7 < 2.2) ? "joy" : "happy" };
        if (dance) pose.feet = [[-27, -Math.max(0, wave(t, 2.2, 15)) * dance, wave(t, 2.2, -9) * dance], [27, -Math.max(0, wave(t, 2.2, -15)) * dance, wave(t, 2.2, -9) * dance]];
        if (dance || fall) { const k = Math.max(dance, fall); pose.hands = [[lerp(pose.hands[0][0], -112, k), lerp(-98, -196 + wave(t, 2.2, 16), k)], [lerp(pose.hands[1][0], 112, k), lerp(-98, -196 - wave(t, 2.2, 16), k)]]; }
        if (can) { pose.hold = "can"; pose.hands[1] = [84 + walk.hands[1][0] * .06, lerp(-104, -150, water)]; pose.holdTurn = water * 24; }
        if (sit > .02) { pose.feet = [[-25, -16 + wave(t, 2.8, 5) * sit, wave(t, 2.8, 7) * sit], [25, -16 - wave(t, 2.8, 5) * sit, wave(t, 2.8, 7) * sit]]; pose.hold = sit > .6 ? "mug" : ""; pose.hands = [[-74, -100], [lerp(78, 62, sit), lerp(-98, -138, sit)]]; pose.look = [.7 * sit, -.2]; pose.turn = .35 * sit; pose.mood = !still && t % 8 > 5.6 ? "sleepy" : "happy"; pose.blush = .8; }
      }
      pose.x -= cam;
      journey.pose(pose);

      // The garden
      const soak = ramp(p, .79, .872);
      props.flowers.forEach((f, i) => {
        const g = lerp(.22, i ? .98 : 1.18, clamp(soak * 1.25 - i * .25)), nod = wave(t + i, 3.7, 2);
        f.setAttribute("transform", `translate(${6275 + i * 62} 776) scale(${g.toFixed(3)}) rotate(${nod.toFixed(2)})`);
      });
      const pours = p > .79 && p < .874;
      props.water.style.display = pours ? "" : "none";
      if (pours) props.drops.forEach((d, i) => { const k = (t * 1.5 + i / 9) % 1; d.setAttribute("transform", `translate(${(6075 + 192 + k * 54 + (i % 3 - 1) * 9).toFixed(1)} ${(floor - 100 + k * 14 + k * k * 62).toFixed(1)}) scale(${(.6 + .4 * Math.min(1, k * 4)).toFixed(2)})`); });
      const lands = ramp(p, .945, .972), fly = 1 - lands;
      props.robin.style.display = p > .93 ? "" : "none";
      props.robin.setAttribute("transform", `translate(${(7438 - cam + fly * 420).toFixed(1)} ${(600 - fly * 330 + (fly ? wave(t, .7, 8) * fly : 0) - (fly ? 0 : Math.max(0, wave(t, 5, 1) - .9) * 60)).toFixed(1)}) scale(-1 1)`);
      props.wing.setAttribute("transform", fly > .02 ? `rotate(${(wave(t, .16, 38)).toFixed(0)} -18 -20)` : "");
      props.flies.forEach((f, i) => {
        const n = i * 2.399, fx = 6530 + (i * 197 % 1640) - cam + wave(t + n, 9 + i % 5, 30), fy = 470 + (i * 83 % 330) + wave(t + n * 3, 6 + i % 4, 22);
        f.setAttribute("transform", `translate(${fx.toFixed(1)} ${fy.toFixed(1)})`);
        f.style.opacity = (ramp(dusk, .55 + (i % 7) * .05, .75 + (i % 7) * .03) * (.55 + wave(t + n, 2.6 + i % 3, .45))).toFixed(2);
      });
    }
  });

  /* What if… Each kind of day has its weather, something to wear, and one answer from a source we can link to. */
  const days = [
    { id: "ordinary", name: "it’s an ordinary Tuesday?", asks: true, mood: "happy", hold: "mug" },
    { id: "power", name: "the power goes off?", mood: "happy", wear: "torch", says: "Torches, not candles, please. Keep the freezer shut. If it’s full, it should stay frozen for up to 48 hours. And ring 105 to find out what’s happening.", from: ["GOV.UK, food safety in a power cut", "https://www.gov.uk/government/publications/food-safety-in-a-power-cut-advice-for-consumers/food-safety-in-a-power-cut-advice-for-consumers"] },
    { id: "dry", name: "it doesn’t rain for weeks?", mood: "thinking", wear: "sunhat", hold: "can", says: "Lettuces, potatoes and courgettes first. A proper soak, not a sprinkle every day, then mulch on top to keep it in. Rainwater before tap water.", from: ["RHS, watering vegetables", "https://www.rhs.org.uk/vegetables/watering"] },
    { id: "flood", name: "the river comes up?", mood: "worried", hold: "umbrella", says: "Everyone upstairs, and bring the pets. Turn off the gas, electricity and water if it’s safe to. Please don’t walk through it, even in very good wellies.", from: ["GOV.UK, flood alerts and warnings", "https://www.gov.uk/guidance/flood-alerts-and-warnings-what-they-are-and-what-to-do"] },
    { id: "cold", name: "it’s a bitter winter?", mood: "happy", wear: "bobble", hold: "mug", says: "Let’s get the rooms we use most to at least 18 degrees. Several thin layers can be warmer than one thick one. And could somebody check on the neighbours?", from: ["UK Health Security Agency, keeping warm and well", "https://www.gov.uk/government/publications/keeping-warm-and-well-staying-safe-in-cold-weather/top-tips-for-keeping-warm-and-well-this-winter"] },
    { id: "shops", name: "the shops are empty?", mood: "happy", hold: "beans", says: "Best before is only about quality, so those old tins may be fine. Use-by is the one to obey. And if it’s autumn, let’s sow broad beans.", from: ["GOV.UK, best before and use-by dates", "https://www.gov.uk/understanding-food-labelling/best-before-and-use-by-dates"] },
    { id: "internet", name: "the internet vanishes?", mood: "joy", hold: "book", says: "I hadn’t noticed. All of English Wikipedia, pictures included, comes to about 110 gigabytes, so I’d have saved a copy. What did you want to know?", from: ["Wikipedia, on Kiwix", "https://en.wikipedia.org/wiki/Kiwix"] }
  ];
  const whatif = document.querySelector("[data-whatif]"), says = whatif.querySelector("[data-says]"), text = whatif.querySelector("[data-says-text]"), choices = whatif.querySelector("[data-says-choices]"), from = whatif.querySelector("[data-says-from]"), canvas = whatif.querySelector("canvas"), ctx = canvas.getContext("2d");
  const leak = text.textContent, yesNo = choices.innerHTML;
  const replies = { yes: "Done, it’s off. I’ll put a note on the kitchen list to check the pipe.", no: "All right, I’ll leave it running. I’ll ask again at noon." };
  const answerer = window.HookePip(whatif.querySelector("[data-whatif-pip]"));
  let day = days[0], changed = -9, nod = -9, time = 0, visible = false, room = { w: 0, h: 0, dpr: 1 };
  whatif.querySelector("[data-chips]").insertAdjacentHTML("beforeend", days.map((d, i) => `<label><input type="radio" name="whatif" value="${d.id}"${i ? "" : " checked"} /><span>${d.name}</span></label>`).join(""));
  whatif.addEventListener("change", event => {
    day = days.find(d => d.id === event.target.value) || days[0];
    whatif.dataset.now = day.id;
    changed = time;
    text.textContent = day.asks ? leak : day.says;
    choices.hidden = !day.asks; choices.innerHTML = yesNo;
    from.hidden = !day.from;
    if (day.from) { const link = document.createElement("a"); link.href = day.from[1]; link.textContent = day.from[0]; from.replaceChildren("From ", link); }
    says.classList.remove("is-new"); void says.offsetWidth; says.classList.add("is-new");
    paintDay();
  });
  choices.addEventListener("click", event => {
    const button = event.target.closest("[data-reply]");
    if (!button) return;
    if (button.dataset.reply === "again") { text.textContent = leak; choices.innerHTML = yesNo; }
    else { text.textContent = replies[button.dataset.reply]; choices.innerHTML = '<button type="button" data-reply="again">Ask me again</button>'; nod = time; }
    choices.firstElementChild.focus({ preventScroll: true });
  });

  const seed = i => { const n = Math.sin(i * 127.1 + 11) * 43758.5; return n - Math.floor(n); };
  function weather(t) {
    const { w, h, dpr } = room;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    const many = Math.round(w / 9);
    if (day.id === "flood") {
      ctx.strokeStyle = "rgba(240,250,255,.6)"; ctx.lineWidth = 2; ctx.lineCap = "round"; ctx.beginPath();
      for (let i = 0; i < many * 1.6; i++) { const y = (seed(i) + t * (1.1 + seed(i + 9) * .5)) % 1 * (h + 60) - 40, x = seed(i + 50) * (w + 80) - y * .16; ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 23); }
      ctx.stroke();
    } else if (day.id === "cold") {
      ctx.fillStyle = "#fff";
      for (let i = 0; i < many; i++) { const y = (seed(i) + t * (.05 + seed(i + 9) * .06)) % 1 * (h + 20) - 10, x = seed(i + 50) * w + Math.sin(t * .8 + i) * 22; ctx.beginPath(); ctx.arc(x, y, 2 + seed(i + 3) * 4, 0, TAU); ctx.fill(); }
    } else if (day.id === "power") {
      for (let i = 0; i < 90; i++) { ctx.fillStyle = `rgba(255,248,214,${.35 + .5 * Math.abs(Math.sin(t * .7 + i * 3))})`; ctx.beginPath(); ctx.arc(seed(i) * w, seed(i + 30) * h * .5, 1 + seed(i + 4) * 1.5, 0, TAU); ctx.fill(); }
    } else if (day.id === "internet") {
      // Little signals, drifting off.
      ctx.lineCap = "round"; ctx.strokeStyle = ctx.fillStyle = "#6f6a9a";
      for (let i = 0; i < 15; i++) { const k = (seed(i) + t * .05) % 1, x = seed(i + 20) * w, y = h * (.62 - k * .7), r = 6 + seed(i + 5) * 5; ctx.globalAlpha = .75 * Math.sin(k * Math.PI); ctx.lineWidth = r * .36; [1, 2].forEach(n => { ctx.beginPath(); ctx.arc(x, y, r * n, -Math.PI * .75, -Math.PI * .25); ctx.stroke(); }); ctx.beginPath(); ctx.arc(x, y, r * .3, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
  }
  function paintDay() {
    if (!room.w) return;
    const still = stillQuery.matches, t = still ? 0 : time;
    weather(t);
    const since = still ? 9 : t - changed, jump = arc(since / .4) * 34, yes = still ? 0 : arc((t - nod) / .7), shiver = day.id === "cold" && !still ? Math.sin(t * 42) * (t % 5 < .8 ? 1.6 : 0) : 0;
    const right = { mug: [70, -134], can: [82, -112], umbrella: [94, -146], beans: [78, -136], book: [58, -112] }[day.hold] || [104, -214 + (still ? 0 : wave(t, 1.6, 9))];
    answerer.pose({
      x: shiver, bob: jump + wave(t, 3.2, 1.5), squash: arc((since - .38) / .16), feet: [[-27, -jump, 0], [27, -jump, 0]], turn: .45, look: [.8, day.hold === "book" ? .3 : -.1 + yes],
      tilt: wave(t, 5.6, 2) + yes * 9, blink: still ? 0 : blink(t), sway: wave(t, 2.8, .6) + jump / 30 + (day.id === "flood" ? wave(t, .9, .6) : 0),
      mood: since < .4 ? "oh" : yes > .1 ? "joy" : day.mood, wear: day.wear || "", hold: day.hold || "", hands: [day.hold === "book" ? [-50, -112] : [-78, -98 + wave(t, 3.2, 2)], right], blush: day.id === "cold" ? .95 : .55
    });
  }
  function runDay(now) {
    time = now / 1000;
    paintDay();
    if (visible && !stillQuery.matches && !document.hidden) window.requestAnimationFrame(runDay); else visible = false;
  }
  const wake = () => { if (!visible && inView && !stillQuery.matches && !document.hidden) { visible = true; window.requestAnimationFrame(runDay); } };
  let inView = false;
  new window.IntersectionObserver(entries => { inView = entries[entries.length - 1].isIntersecting; if (inView) wake(); else visible = false; }).observe(canvas);
  document.addEventListener("visibilitychange", wake);
  stillQuery.addEventListener("change", () => { wake(); paintDay(); });
  new window.ResizeObserver(() => {
    room = { w: canvas.clientWidth, h: canvas.clientHeight, dpr: Math.min(window.devicePixelRatio || 1, 2) };
    canvas.width = Math.round(room.w * room.dpr); canvas.height = Math.round(room.h * room.dpr);
    paintDay();
  }).observe(canvas);

  /* And one Pip peering over the edge of the rucksack section. */
  const peeping = window.HookePip(document.querySelector("[data-kit-pip]"));
  // The edge it holds on to: in front of its body, and behind its hands.
  peeping.part.arms.insertAdjacentHTML("beforebegin", '<path d="M-240-134h480v80h-480Z" fill="#a94f3a"/>');
  peeping.pose({ hands: [[-104, -132], [104, -132]], look: [-.3, 1], mood: "happy", tilt: -4, blush: .7 });
})();
