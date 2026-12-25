/* global window, document */
/*
  The jigsaw greenhouse, drawn on a canvas. No dependencies.

  const house = HookeGlasshouse(canvas);
  house.draw({ build: 1, grow: 1, open: .4, yaw: -.5 });

  Everything is worked out in metres, with y going up, then projected onto the canvas. `build` runs from 0 (loose
  windows hanging in the air) to 1 (every window in its place). The other settings are listed at `rest` below.
*/
(function () {
  const W = 5.4, D = 3.4, H = 2.05, RIDGE = 3.4;           // length, depth, height of the walls, height of the ridge
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const times = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = a => times(a, 1 / Math.hypot(...a));

  // The same "random" numbers every time, so the greenhouse always looks the same.
  function dice(seed) {
    return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // Each side of the building: where its corner is, which way is along, which way is up, which way it faces.
  const slope = Math.hypot(D / 2, RIDGE - H);
  const side = (at, along, up) => ({ at, u: unit(along), v: unit(up), n: unit(cross(unit(along), unit(up))) });
  const sides = {
    front: side([-W / 2, 0, D / 2], [1, 0, 0], [0, 1, 0]),
    back: side([W / 2, 0, -D / 2], [-1, 0, 0], [0, 1, 0]),
    right: side([W / 2, 0, D / 2], [0, 0, -1], [0, 1, 0]),
    left: side([-W / 2, 0, -D / 2], [0, 0, 1], [0, 1, 0]),
    roofFront: side([-W / 2, H, D / 2], [1, 0, 0], [0, RIDGE - H, -D / 2]),
    roofBack: side([W / 2, H, -D / 2], [-1, 0, 0], [0, RIDGE - H, D / 2])
  };

  // Paint that came off old houses.
  const paints = ["#f1ecdc", "#e8e1cc", "#f5f1e6", "#8fae9c", "#5f8391", "#a94f3a", "#d9a441", "#486556", "#b98a5a", "#c9d3c4", "#7c96a8", "#efe3c2"];

  const box = (u, v, w, h) => [[u, v], [u + w, v], [u + w, v + h], [u, v + h]];
  const pieces = [];
  function build() {
    const roll = dice(41);
    const put = (on, shape, look) => {
      const middle = shape.reduce((s, p) => [s[0] + p[0] / shape.length, s[1] + p[1] / shape.length], [0, 0]);
      const paint = look.paint || paints[Math.floor(roll() * paints.length)];
      pieces.push({ on, side: sides[on], shape, middle, paint, tint: roll(), kind: "sash", ...look });
    };
    // Cut a side into uneven rectangles, as if working with whatever turned up.
    const cut = (on, u, v, w, h, big = 1.15) => {
      if (w > big || h > big * 1.12 || (w > .95 && h > .95 && roll() < .45)) {
        const t = .36 + roll() * .28;
        if (w / h > .92 + roll() * .3) { cut(on, u, v, w * t, h, big); cut(on, u + w * t, v, w * (1 - t), h, big); }
        else { cut(on, u, v, w, h * t, big); cut(on, u, v + h * t, w, h * (1 - t), big); }
        return;
      }
      const pick = roll(), look = { across: Math.max(1, Math.round(w / (.24 + roll() * .22))), up: Math.max(1, Math.round(h / (.26 + roll() * .3))) };
      if (pick < .1 && w > .5 && h > .5) Object.assign(look, { kind: "round", across: 2, up: 2 });
      else if (pick < .22 && h > .5) Object.assign(look, { kind: "lead" });
      else if (pick < .3) Object.assign(look, { kind: "stained" });
      else if (pick < .42 && h > w * 1.05) Object.assign(look, { kind: "arch" });
      put(on, box(u, v, w, h), look);
    };
    const gable = (on, door) => {
      if (door) {
        const a = D * .36, b = D * .3;
        cut(on, 0, 0, a, H); cut(on, a + b, 0, D - a - b, H);
        put(on, box(a, 0, b, H), { kind: "door", across: 2, up: 3, paint: "#486556" });
      } else cut(on, 0, 0, D, H);
      const at = u => H + (RIDGE - H) * (1 - Math.abs(u - D / 2) / (D / 2)), a = D * .3, b = D * .7;
      put(on, [[0, H], [a, H], [a, at(a)]], { across: 1, up: 1 });
      put(on, [[a, H], [b, H], [b, at(b)], [D / 2, RIDGE], [a, at(a)]], { across: 3, up: 2, paint: "#d9a441", kind: "stained" });
      put(on, [[b, H], [D, H], [b, at(b)]], { across: 1, up: 1 });
    };
    cut("back", 0, 0, W, H, 1.3);
    gable("left");
    cut("roofBack", 0, 0, W, slope, 1.4);
    cut("front", 0, 0, W, H);
    gable("right", true);
    // The front of the roof has two solar panels at one end.
    const s = .98;
    put("roofFront", box(W - s, 0, s, slope), { kind: "solar", across: 4, up: 6, paint: "#c4ccd0" });
    put("roofFront", box(W - 2 * s, 0, s, slope), { kind: "solar", across: 4, up: 6, paint: "#c4ccd0" });
    cut("roofFront", 0, 0, W - 2 * s, slope, 1.2);

    // Walls go up first, then the roof. Every other roof window can open, and so can a few in the walls.
    pieces.forEach(p => {
      const roof = p.on.startsWith("roof"), high = p.middle[1] / (roof ? slope : RIDGE);
      p.turn = clamp((roof ? .56 + high * .3 : high * .5) + roll() * .14);
      const whole = p.shape.length === 4 && p.kind !== "solar" && p.kind !== "door";
      p.opens = whole && (roof ? p.middle[1] > slope * .42 : p.middle[1] > .9 && roll() < .42);
      const a = roll() * 6.28, far = .5 + Math.sqrt(roll()) * 4.3;
      p.loose = [Math.cos(a) * far * 1.02, 2.15 + Math.sin(a) * far * .56, .4 + roll() * 2.8];
      p.spin = [(roll() - .5) * .8, (roll() - .5) * 1.1, (roll() - .5) * .9, roll() * 6.28];
    });
  }

  // Colours are kept as numbers, because everything gets mixed with the light.
  const numbers = {};
  const rgb = hex => numbers[hex] || (numbers[hex] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)));
  const shade = (hex, k, a = 1) => { const c = rgb(hex); return `rgba(${c.map(n => Math.round(clamp(k <= 1 ? n * k : lerp(n, 255, k - 1), 0, 255))).join(",")},${a})`; };

  const shrink = (shape, by) => {
    // Move every edge of the shape inwards by the same distance.
    const n = shape.length, lines = shape.map((p, i) => {
      const q = shape[(i + 1) % n], len = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / len, ny = (q[0] - p[0]) / len;
      return [nx, ny, nx * p[0] + ny * p[1] + by];
    });
    return lines.map((b, i) => {
      const a = lines[(i + n - 1) % n], det = a[0] * b[1] - a[1] * b[0];
      return [(a[2] * b[1] - a[1] * b[2]) / det, (a[0] * b[2] - a[2] * b[0]) / det];
    });
  };
  const ring = (u, v, r, n = 26) => Array.from({ length: n }, (_, i) => [u + Math.cos(i / n * 6.283) * r, v + Math.sin(i / n * 6.283) * r]);

  /* The plants are painted once each, from translucent blobs with darker edges, then stood up inside like scenery. */
  function plants() {
    const make = (w, h, paint) => {
      const c = document.createElement("canvas"); c.width = w; c.height = h;
      const x = c.getContext("2d"); x.translate(w / 2, h); x.lineCap = "round"; x.lineJoin = "round"; paint(x, w, h); return c;
    };
    const greens = ["#5c8a4a", "#74a157", "#4a7644", "#8db765", "#3f6a42"];
    const leaf = (x, px, py, size, turn, colour, cuts = 0) => {
      x.save(); x.translate(px, py); x.rotate(turn); x.beginPath(); x.moveTo(0, 0);
      if (cuts) for (let i = 1; i <= 2 * cuts + 1; i++) {
        const t = i / (cuts + 1), k = t <= 1 ? t : 2 - t, s = t <= 1 ? -1 : 1, wide = Math.sin(Math.min(k, .98) * 3.1) * .42 + .07;
        x.quadraticCurveTo(size * (k - .1 * s), s * size * wide * 1.25, size * Math.min(1, k + (s < 0 ? .08 : -.08)), i === cuts + 1 ? 0 : s * size * wide * .8);
      }
      else { x.quadraticCurveTo(size * .4, -size * .42, size, 0); x.quadraticCurveTo(size * .4, size * .42, 0, 0); }
      x.closePath(); x.globalAlpha = .9; x.fillStyle = colour; x.fill(); x.globalAlpha = .55; x.lineWidth = 1.6; x.strokeStyle = "#2e5233"; x.stroke();
      x.globalAlpha = .4; x.beginPath(); x.moveTo(0, 0); x.lineTo(size * .86, 0); x.stroke(); x.restore();
    };
    const stalk = (x, points, wide, colour = "#54784a") => { x.beginPath(); x.moveTo(...points[0]); for (let i = 1; i < points.length; i++) x.lineTo(...points[i]); x.strokeStyle = colour; x.lineWidth = wide; x.stroke(); };
    const fruit = (x, px, py, r, colour, tall = 1) => {
      x.beginPath(); x.ellipse(px, py, r, r * tall, 0, 0, 7); x.fillStyle = colour; x.fill(); x.lineWidth = 1.4; x.strokeStyle = "rgba(70,25,15,.45)"; x.stroke();
      x.beginPath(); x.ellipse(px - r * .32, py - r * tall * .35, r * .24, r * .2 * tall, 0, 0, 7); x.fillStyle = "rgba(255,255,255,.6)"; x.fill();
    };
    const tomato = seed => make(300, 620, x => {
      const r = dice(seed);
      stalk(x, [[4, 0], [0, -600]], 6, "#b98a5a");
      stalk(x, [[0, 0], [9, -140], [-8, -300], [6, -440], [0, -560]], 7);
      for (let i = 0; i < 15; i++) {
        const y = -50 - i * 36, s = i % 2 ? 1 : -1, long = 118 - i * 4;
        stalk(x, [[0, y], [s * long * .55, y - 18]], 3);
        leaf(x, s * 14, y - 5, long, s > 0 ? -.25 - r() * .3 : Math.PI + .25 + r() * .3, greens[Math.floor(r() * 5)], 3);
        leaf(x, s * 30, y - 12, long * .6, s > 0 ? .5 : Math.PI - .5, greens[Math.floor(r() * 5)], 2);
      }
      [[-34, -118], [38, -196], [-40, -280], [34, -366], [-24, -440]].forEach(([px, py], i) => {
        for (let k = 0; k < 4; k++) fruit(x, px + (k % 2 ? 13 : -11), py + k * 17, 14 - k * .8, i > 3 ? "#a9bb4e" : k > 2 || i > 2 ? "#e59a3c" : "#d2472c");
      });
    });
    const beans = seed => make(260, 640, x => {
      const r = dice(seed);
      [[-86, 14], [0, 0], [86, -14]].forEach(([a, b]) => stalk(x, [[a, 0], [b, -628]], 5, "#b98a5a"));
      for (let i = 0; i < 46; i++) {
        const k = r(), y = -24 - k * 560, w = 92 * (1 - k * .72) + 10;
        leaf(x, (r() - .5) * w * 1.7, y, 40 + r() * 26, r() * 6.28, greens[Math.floor(r() * 5)]);
      }
      for (let i = 0; i < 17; i++) { const k = r(); fruit(x, (r() - .5) * 150 * (1 - k * .7), -90 - k * 480, 5.5, "#d2472c"); }
      for (let i = 0; i < 8; i++) { const k = r(), px = (r() - .5) * 150 * (1 - k * .6), y = -70 - k * 380; stalk(x, [[px, y], [px + 3, y + 25], [px - 2, y + 52]], 7, "#7fa653"); }
    });
    const chilli = seed => make(260, 300, x => {
      const r = dice(seed);
      stalk(x, [[0, 0], [0, -120]], 7); stalk(x, [[0, -90], [-58, -190]], 5); stalk(x, [[0, -110], [54, -210]], 5); stalk(x, [[0, -120], [4, -250]], 4);
      for (let i = 0; i < 38; i++) { const a = r() * 6.28, d = Math.sqrt(r()); leaf(x, Math.cos(a) * d * 92, -170 + Math.sin(a) * d * 88, 36 + r() * 20, r() * 6.28, greens[Math.floor(r() * 5)]); }
      for (let i = 0; i < 13; i++) { const px = (r() - .5) * 180, y = -80 - r() * 140; x.beginPath(); x.moveTo(px - 5, y); x.quadraticCurveTo(px - 4, y + 26, px + 5, y + 38); x.quadraticCurveTo(px + 9, y + 18, px + 6, y); x.closePath(); x.fillStyle = i % 4 ? "#cf3b28" : "#e8a53a"; x.fill(); x.strokeStyle = "rgba(70,25,15,.45)"; x.lineWidth = 1.2; x.stroke(); }
    });
    const salad = seed => make(420, 120, x => {
      const r = dice(seed);
      [-160, -80, 0, 80, 160].forEach((px, i) => {
        const tones = i % 2 ? ["#8a4a55", "#a25f5c", "#6f8f4c"] : ["#8db765", "#a9c96f", "#74a157"];
        for (let k = 0; k < 13; k++) leaf(x, px, -8, 58 + r() * 28, -Math.PI * (.06 + .88 * (k / 12)), tones[k % 3]);
      });
    });
    const sunflower = make(240, 700, x => {
      stalk(x, [[0, 0], [8, -200], [-4, -420], [0, -590]], 10);
      [[-130, 1], [-230, -1], [-320, 1], [-400, -1], [-470, 1]].forEach(([y, s], i) => leaf(x, 0, y, 104 - i * 9, s > 0 ? -.4 : Math.PI + .4, greens[i % 5]));
      for (let ringOf = 0; ringOf < 2; ringOf++) for (let i = 0; i < 18; i++) { x.save(); x.translate(0, -600); x.rotate((i + ringOf * .5) / 18 * 6.283); x.beginPath(); x.ellipse(58 - ringOf * 8, 0, 33, 11, 0, 0, 7); x.fillStyle = ringOf ? "#f0bd3a" : "#e09a26"; x.fill(); x.strokeStyle = "rgba(120,70,10,.4)"; x.lineWidth = 1.2; x.stroke(); x.restore(); }
      x.beginPath(); x.arc(0, -600, 32, 0, 7); x.fillStyle = "#5a3a22"; x.fill(); x.beginPath(); x.arc(0, -600, 19, 0, 7); x.fillStyle = "#74502f"; x.fill();
    });
    // What it is, where it stands, how tall it grows in metres, and when it comes up.
    return [
      { art: beans(8), at: [-2.1, 0, -1.15], tall: 2.15, from: .1 }, { art: tomato(3), at: [-1.2, 0, -1.1], tall: 2.0, from: 0 },
      { art: tomato(17), at: [-.35, 0, -1.15], tall: 2.15, from: .18 }, { art: sunflower, at: [.5, 0, -1.1], tall: 2.75, from: .25 }, { art: tomato(29), at: [1.35, 0, -1.1], tall: 1.9, from: .08 }, { art: beans(21), at: [2.15, 0, -1.05], tall: 2.0, from: .22 },
      { art: salad(5), at: [-1.75, 0, .85], tall: .42, from: .3 }, { art: chilli(6), at: [-.55, 0, 1.0], tall: .95, from: .12 }, { art: chilli(12), at: [.45, 0, .95], tall: .82, from: .34 }, { art: salad(9), at: [1.6, 0, .95], tall: .4, from: .4 }
    ];
  }

  let sprites = null;
  const rest = {
    build: 1, grow: 1,          // how finished it is, and how grown its plants are
    open: 0,                    // how far its windows are open
    spread: 1,                  // how far to the sides the loose windows hang
    yaw: -.62, pitch: .2,       // where it's seen from
    x: .5, y: .8, size: .1,     // where the middle of its floor sits on the canvas, and one metre as a share of the canvas width
    night: 0, warm: 0,          // how dark it is, and how much lamplight there is inside
    sun: .7, mist: 0, frost: 0, clock: 0, ground: 1
  };

  window.HookeGlasshouse = function (canvas) {
    if (!pieces.length) build();
    if (!sprites) sprites = plants();
    const ctx = canvas.getContext("2d");
    let w = 0, h = 0, dpr = 1;
    function fit() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    }

    function draw(settings) {
      const s = { ...rest, ...settings };
      fit();
      if (!w || !h) return;
      const metre = s.size * w, far = 15;
      const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw), cp = Math.cos(s.pitch), sp = Math.sin(s.pitch);
      const turned = p => { const x = p[0] * cy + p[2] * sy, z = -p[0] * sy + p[2] * cy; return [x, p[1] * cp - z * sp, p[1] * sp + z * cp]; };
      const see = p => { const t = turned(p), k = far / (far - t[2]) * metre; return [s.x * w + t[0] * k, s.y * h - t[1] * k, t[2]]; };
      const light = unit([.45, .8, .55]);
      const trace = points => { points.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); };
      const fill = (points, colour) => { ctx.beginPath(); trace(points); ctx.fillStyle = colour; ctx.fill(); };
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.lineJoin = "round";

      const built = s.build, bright = .74 + s.sun * .34;

      // A patch of grass, a shadow, and a floor of bark and brick.
      if (s.ground > 0) {
        ctx.globalAlpha = s.ground;
        const patch = (r, wob, colour) => fill(Array.from({ length: 60 }, (_, i) => { const a = i / 60 * 6.283, q = r * (1 + wob * (Math.sin(a * 3 + 1) + .7 * Math.sin(a * 7) + .4 * Math.sin(a * 13 + 2)) / 2); return see([Math.cos(a) * q * 1.22, 0, Math.sin(a) * q]); }), colour);
        const turf = s.frost, green = (a, b) => `rgb(${a.map((n, i) => Math.round(lerp(n, b[i], turf * .75))).join(",")})`;
        patch(4.5, .05, green([186, 203, 141], [222, 230, 226])); patch(4.1, .07, green([161, 186, 117], [206, 219, 212])); patch(3.35, .09, green([139, 168, 100], [187, 204, 194]));
        const roll = dice(9);
        ctx.lineWidth = Math.max(1, metre * .014); ctx.lineCap = "round";
        for (let i = 0; i < 230; i++) {
          const a = roll() * 6.283, r = 2.2 + Math.sqrt(roll()) * 2.2, p = [Math.cos(a) * r * 1.2, 0, Math.sin(a) * r], tall = .07 + roll() * .13, lean = roll() - .5;
          if (Math.abs(p[0]) < W / 2 + .1 && Math.abs(p[2]) < D / 2 + .1) continue;
          const b = see(p), t = see([p[0] + lean * .1, tall, p[2]]);
          ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.lineTo(t[0], t[1]); ctx.strokeStyle = green(i % 3 ? [98, 133, 78] : [196, 207, 128], [228, 238, 236]); ctx.stroke();
        }
        const up = ease(built * 2.2);
        fill([[-W / 2 - .06, 0, D / 2 + .06], [W / 2 + .06, 0, D / 2 + .06], [W / 2 + .06, 0, -D / 2 - .06], [-W / 2 - .06, 0, -D / 2 - .06]].map(see), `rgba(104,79,55,${.95 * up})`);
        fill([[-W / 2, 0, .42], [W / 2, 0, .42], [W / 2, 0, -.42], [-W / 2, 0, -.42]].map(see), `rgba(190,160,122,${up})`);
        ctx.globalCompositeOperation = "multiply";
        fill([[-W / 2, 0, -D / 2], [W / 2, 0, -D / 2], [W / 2 - 1.3, 0, -D / 2 - 1.5], [-W / 2 - .8, 0, -D / 2 - 1.5]].map(see), `rgba(90,110,80,${.32 * up * s.sun})`);
        ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
      }

      // The timber that holds it up arrives just ahead of the glass.
      const beam = (a, b, t, thick = .075) => {
        if (t <= 0) return;
        const p = see(a), q = see([lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]);
        ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.lineCap = "round";
        ctx.strokeStyle = shade("#6f4d31", bright); ctx.lineWidth = metre * thick; ctx.stroke();
        ctx.strokeStyle = shade("#a87b51", bright); ctx.lineWidth = metre * thick * .5; ctx.stroke();
      };
      const x = W / 2, z = D / 2, t1 = ease(built * 6), t2 = ease(built * 6 - .8), t3 = ease(built * 6 - 1.6);
      const facing = on => dot(turned(sides[on].n), [0, 0, 1]) > .02;
      const frame = nearSide => {
        [[-x, -z], [x, -z], [x, z], [-x, z]].forEach(([a, c]) => { if ((turned([a, 0, c])[2] > 0) === nearSide) beam([a, 0, c], [a, H, c], t1); });
        [["back", [-x, -z], [x, -z]], ["front", [-x, z], [x, z]], ["left", [-x, -z], [-x, z]], ["right", [x, -z], [x, z]]].forEach(([on, a, b]) => {
          if (facing(on) !== nearSide) return;
          beam([a[0], 0, a[1]], [b[0], 0, b[1]], t1); beam([a[0], H, a[1]], [b[0], H, b[1]], t2);
          if (on === "left" || on === "right") { beam([a[0], H, -z], [a[0], RIDGE, 0], t3); beam([a[0], H, z], [a[0], RIDGE, 0], t3); }
        });
        if (nearSide) beam([-x, RIDGE, 0], [x, RIDGE, 0], t3);
      };

      const onSide = (p, uv, out = 0) => add(add(add(p.side.at, times(p.side.u, uv[0])), times(p.side.v, uv[1])), times(p.side.n, out));
      // Where a point on a window is now: hanging in the air, on its way, in place, or in place and open.
      const place = p => {
        const t = ease((built - p.turn * .8) / .2);
        if (t >= 1) {
          const swing = p.opens ? s.open * (p.on.startsWith("roof") ? .4 : .7) : 0;
          if (swing < .01) return { t, at: (uv, out = 0) => onSide(p, uv, out) };
          const top = Math.max(...p.shape.map(q => q[1])), c = Math.cos(swing), q = Math.sin(swing);
          return { t, at: (uv, out = 0) => onSide(p, [uv[0], top - (top - uv[1]) * c + out * q], (top - uv[1]) * q + out * c) };
        }
        const still = 1 - t, bob = s.clock * .5 + p.spin[3];
        const a = (p.spin[1] + Math.sin(bob * .7) * .22) * still, b = (p.spin[0] + Math.sin(bob * .9 + 1) * .16) * still, c = (p.spin[2] + Math.sin(bob * .5 + 2) * .1) * still;
        const home = onSide(p, p.middle), k = ease(t);
        // Loose windows hang facing whoever is looking, so they are placed in the viewer's own directions.
        const right = [cy, 0, sy], front = [-sy, 0, cy];
        const loose = add(add(times(right, p.loose[0] * s.spread + (1 - s.spread) * 1.6), [0, p.loose[1] + Math.sin(bob) * .09, 0]), times(front, p.loose[2]));
        const u0 = unit(add(times(right, Math.cos(a) * Math.cos(c)), add([0, Math.sin(c), 0], times(front, -Math.sin(a)))));
        const v0 = unit(add([0, Math.cos(c) * Math.cos(b), 0], add(times(right, -Math.sin(c)), times(front, Math.sin(b)))));
        const u = unit(add(times(u0, 1 - k), times(p.side.u, k + .0001))), rough = add(times(v0, 1 - k), times(p.side.v, k + .0001));
        const v = unit(add(rough, times(u, -dot(rough, u)))), n = cross(u, v);
        const middle = add(add(times(loose, 1 - k), times(home, k)), [0, Math.sin(k * Math.PI) * .5, 0]);
        return { t, loose: true, middle, n, at: (uv, out = 0) => add(add(add(middle, times(u, uv[0] - p.middle[0])), times(v, uv[1] - p.middle[1])), times(n, out)) };
      };

      const glass = ["#cfe3e0", "#c3dcd9", "#dbe9df", "#bcd6da", "#d8e6d2"], stains = ["#d2704f", "#e3b34a", "#7fa86b", "#5f8fa6", "#c98a8f"];
      function window_(p, pos) {
        const n = pos.n || p.side.n, lit = bright * (.8 + .26 * clamp(dot(n, light)));
        const pt = (uv, out) => see(pos.at(uv, out));
        const gone = p.kind === "solar", hole = p.kind === "round" ? ring(p.middle[0], p.middle[1], Math.min(p.shape[1][0] - p.shape[0][0], p.shape[2][1] - p.shape[1][1]) * .36)
          : p.kind === "arch" ? (() => { const [a, , c] = shrink(p.shape, .06), r = (c[0] - a[0]) / 2, top = c[1] - r * .8; return [a, [c[0], a[1]], ...Array.from({ length: 13 }, (_, i) => [a[0] + r + Math.cos(i / 12 * Math.PI) * r, top + Math.sin(i / 12 * Math.PI) * r * .8])]; })()
          : shrink(p.shape, gone ? .03 : p.kind === "door" ? .1 : .055);
        const outer = p.shape.map(q => pt(q)), inner = hole.map(q => pt(q));

        // The far edge of the frame, seen when a window is loose or open.
        if (pos.t < 1 || (p.opens && s.open > .02)) { ctx.beginPath(); trace(p.shape.map(q => pt(q, -.05))); trace(hole.map(q => pt(q, -.05)).reverse()); ctx.fillStyle = shade(p.paint, lit * .62); ctx.fill(); }

        // The glass, one pane at a time. Old glass is never quite the same twice.
        ctx.save(); ctx.beginPath(); trace(inner); ctx.clip();
        const us = p.shape.map(q => q[0]), vs = p.shape.map(q => q[1]), u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs);
        const shine = pos.loose || !facing(p.on) ? .3 + .2 * s.sun : .13 + .12 * s.sun;
        for (let i = 0; i < p.across; i++) for (let j = 0; j < p.up; j++) {
          const a = lerp(u0, u1, i / p.across), b = lerp(u0, u1, (i + 1) / p.across), c = lerp(v0, v1, j / p.up), d = lerp(v0, v1, (j + 1) / p.up);
          const mix = (p.tint * 7 + i * 1.7 + j * 2.3) % 1, pick = Math.floor((p.tint * 31 + i * 3 + j * 5) % 5);
          const colour = gone ? shade(["#1f3850", "#24415b", "#1c3249"][pick % 3], .85 + .3 * s.sun) : p.kind === "stained" ? shade(stains[pick], lit, pos.loose ? .62 : .46) : shade(glass[pick], lit, shine + mix * .16);
          fill([[a, c], [b, c], [b, d], [a, d]].map(q => pt(q)), colour);
        }
        const streak = (at, wide, alpha) => { const run = (v1 - v0) * .42, m = lerp(u0 - run * .3, u1, at); fill([[m, v0], [m + wide, v0], [m + wide + run, v1], [m + run, v1]].map(q => pt(q)), `rgba(255,255,255,${alpha * (.35 + .65 * s.sun)})`); };
        streak(.12 + p.tint * .4, (u1 - u0) * .16, gone ? .12 : .34); streak(.42 + p.tint * .4, (u1 - u0) * .05, gone ? .08 : .3);
        ctx.restore();

        // Glazing bars.
        const bar = (a, b, wide, colour) => { const q = pt(a), r = pt(b); ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(r[0], r[1]); ctx.lineWidth = Math.max(.7, metre * wide); ctx.strokeStyle = colour; ctx.stroke(); };
        ctx.save(); ctx.beginPath(); trace(inner); ctx.clip(); ctx.lineCap = "butt";
        if (p.kind === "lead") {
          const gap = .2, long = v1 - v0;
          for (let q = u0 - long; q < u1; q += gap) { bar([q, v0], [q + long, v1], .012, shade("#5a625f", bright)); bar([q + long, v0], [q, v1], .012, shade("#5a625f", bright)); }
        } else {
          const wide = gone ? .008 : p.kind === "stained" ? .018 : .03, colour = gone ? "rgba(220,232,236,.55)" : p.kind === "stained" ? shade("#4d5552", bright) : shade(p.paint, lit);
          for (let i = 1; i < p.across; i++) bar([lerp(u0, u1, i / p.across), v0], [lerp(u0, u1, i / p.across), v1], wide, colour);
          for (let j = 1; j < p.up; j++) bar([u0, lerp(v0, v1, j / p.up)], [u1, lerp(v0, v1, j / p.up)], wide, colour);
        }
        ctx.restore();

        // The frame itself, with a darker line round it so that the pieces read as pieces.
        ctx.beginPath(); trace(outer); trace(inner.slice().reverse()); ctx.fillStyle = shade(p.paint, lit); ctx.fill("evenodd");
        ctx.lineWidth = Math.max(.6, metre * .011); ctx.strokeStyle = "rgba(66,48,32,.55)"; ctx.beginPath(); trace(outer); ctx.stroke(); ctx.strokeStyle = "rgba(66,48,32,.32)"; ctx.beginPath(); trace(inner); ctx.stroke();
        if (p.kind === "door") { const k = pt([p.shape[1][0] - .05, .98]); ctx.beginPath(); ctx.arc(k[0], k[1], metre * .032, 0, 7); ctx.fillStyle = shade("#d9a441", bright); ctx.fill(); }
        if (s.frost > .02 && !p.on.startsWith("back")) { ctx.beginPath(); trace(outer); ctx.fillStyle = `rgba(236,244,250,${.3 * s.frost})`; ctx.fill(); }
      }

      const all = pieces.map(p => { const pos = place(p); return { p, pos, near: facing(p.on), depth: turned(pos.loose ? pos.middle : onSide(p, p.middle))[2] }; }).sort((a, b) => a.depth - b.depth);
      frame(false);
      all.forEach(o => { if (!o.pos.loose && !o.near) window_(o.p, o.pos); });
      all.forEach(o => { if (o.pos.loose && o.depth < 0) window_(o.p, o.pos); });

      sprites.map(q => ({ q, foot: see(q.at) })).sort((a, b) => a.foot[2] - b.foot[2]).forEach(({ q, foot }) => {
        const g = ease((s.grow - q.from) / .6);
        if (g <= 0) return;
        const scale = far / (far - foot[2]) * metre, tall = q.tall * scale * lerp(.12, 1, g), wide = q.tall * q.art.width / q.art.height * scale * lerp(.3, 1, g);
        ctx.save(); ctx.translate(foot[0], foot[1]); ctx.transform(1, 0, Math.sin(s.clock * .8 + q.from * 20) * .012 * (.3 + s.open), 1, 0, 0);
        ctx.globalAlpha = Math.min(1, g * 4); ctx.drawImage(q.art, -wide / 2, -tall, wide, tall); ctx.restore();
      });

      if (s.mist > .01) for (let i = 0; i < 16; i++) {
        const drift = (s.clock * .06 + i * .137) % 1, c = see([Math.sin(i * 2.4) * 2.2, .3 + drift * 1.7, Math.cos(i * 1.7) * 1.1]), r = metre * (.5 + drift * .6);
        const g = ctx.createRadialGradient(c[0], c[1], 0, c[0], c[1], r), a = s.mist * .62 * Math.sin(drift * Math.PI);
        g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, "rgba(255,255,255,0)"); ctx.fillStyle = g; ctx.fillRect(c[0] - r, c[1] - r, 2 * r, 2 * r);
      }

      all.forEach(o => { if (!o.pos.loose && o.near) window_(o.p, o.pos); });
      frame(true);
      all.forEach(o => { if (o.pos.loose && o.depth >= 0) window_(o.p, o.pos); });

      // Night falls on whatever has been drawn, and nothing else.
      if (s.night > .01) { ctx.globalCompositeOperation = "source-atop"; ctx.fillStyle = `rgba(18,32,58,${s.night * .66})`; ctx.fillRect(0, 0, w, h); ctx.globalCompositeOperation = "source-over"; }
      if (s.warm > .01) {
        const c = see([0, 1.1, 0]), r = metre * 3.4, g = ctx.createRadialGradient(c[0], c[1], 0, c[0], c[1], r);
        g.addColorStop(0, `rgba(255,196,96,${.6 * s.warm})`); g.addColorStop(.5, `rgba(255,170,70,${.26 * s.warm})`); g.addColorStop(1, "rgba(255,170,70,0)");
        ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = g; ctx.fillRect(c[0] - r, c[1] - r, 2 * r, 2 * r); ctx.globalCompositeOperation = "source-over";
      }
    }
    return { draw };
  };
})();
