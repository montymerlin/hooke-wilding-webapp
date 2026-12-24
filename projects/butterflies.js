/* global window, document, Image */
(function () {
  const { scene, clamp, lerp, ramp, queue } = window.HookeStory;
  const all = window.HOOKE_BUTTERFLIES || [];
  const sheet = new Image();
  sheet.src = "/assets/projects/butterflies/swarm.webp";
  sheet.onload = () => { shadow = null; queue(); };

  let shadow = null; // stand-in for the Essex skipper, which has no portrait
  let canvas, ctx, tip, box = { w: 0, h: 0, dpr: 1 };
  let layouts = {};
  let pointer = null;

  // Each hold is a resting arrangement; between holds the butterflies fly from one to the next.
  const holds = [
    { from: 0, to: .095, name: "loose" },
    { from: .13, to: .225, name: "group0" },
    { from: .26, to: .355, name: "group1" },
    { from: .39, to: .485, name: "group2" },
    { from: .535, to: .755, name: "scale" },
    { from: .795, to: .875, name: "lost" },
    { from: .915, to: 1, name: "hope" }
  ];
  const chance = seed => { const v = Math.sin(seed * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  const sizeOf = b => .42 + .58 * (b.span / 73);
  // Halving and doubling are the same distance apart, so a fall looks as big as the rise that would undo it.
  const doublings = change => Math.log2(1 + change / 100);

  function arrange() {
    const { w, h } = box;
    const tall = w < 741 || w / h < .8;
    const bar = 69;
    const area = tall
      ? { x: 14, y: bar + 292, w: w - 28, h: h - bar - 316 }
      : { x: Math.max(w * .4, w / 2 - 180), y: bar + 34, w: Math.min(w * .57, 900), h: h - bar - 74 };
    layouts = { tall, area };

    [0, 1, 2].forEach(g => {
      const members = all.filter(b => b.group === g);
      const cols = tall ? 3 : members.length === 10 ? 4 : 4;
      const rows = Math.ceil(members.length / cols);
      const cw = area.w / cols;
      const ch = area.h / rows;
      const unit = Math.min(cw * .82, (ch - (tall ? 24 : 40)) * 1.72);
      layouts["group" + g] = new Map(members.map((b, i) => {
        const row = Math.floor(i / cols);
        const inRow = row === rows - 1 ? members.length - row * cols : cols;
        return [b.id, { x: area.x + area.w / 2 + (i % cols - (inRow - 1) / 2) * cw, y: area.y + (row + .5) * ch - 10, s: unit * sizeOf(b), r: 0, a: 1, label: 1 }];
      }));
    });

    // The scale: height is exact, and butterflies step sideways until they stop touching.
    const top = 2.75, bottom = -3.35;
    const yOf = d => area.y + (top - d) / (top - bottom) * area.h;
    const unit = tall ? 62 : clamp(area.w / 7.6, 74, 118);
    const placed = [];
    const mid = area.x + area.w * (tall ? .56 : .54);
    const left = area.x + (tall ? 58 : 104);
    layouts.scale = new Map([...all].filter(b => b.group < 3).sort((a, b) => Math.abs(b.change) - Math.abs(a.change)).map(b => {
      const s = unit * sizeOf(b);
      const y = yOf(doublings(b.change));
      let x = mid, hw, hh, found = false;
      // Allow a little more overlap each time round if a crowded band has no gap left.
      for (let squeeze = 1; squeeze > .3 && !found; squeeze -= .12) {
        hw = (s * .5 + 3) * squeeze;
        hh = (s * .29 + 2) * squeeze;
        for (let i = 0; i < 400 && !found; i += 1) {
          x = mid + Math.ceil(i / 2) * 5 * (i % 2 ? 1 : -1) * (b.name.length % 2 ? 1 : -1);
          if (x - s / 2 < left || x + s / 2 > area.x + area.w) continue;
          found = !placed.some(q => Math.abs(q.x - x) < q.hw + hw && Math.abs(q.y - y) < q.hh + hh);
        }
      }
      placed.push({ x, y, hw, hh });
      return [b.id, { x, y, s, r: 0, a: b.clear ? 1 : .34, label: 0 }];
    }));
    layouts.lines = [[2, "four times as many"], [1, "twice as many"], [0, "no change"], [-1, "half as many"], [-2, "a quarter"], [-3, "an eighth"]].map(([d, text]) => ({ y: yOf(d), text, zero: d === 0 }));

    const cx = area.x + area.w / 2;
    const cy = area.y + area.h / 2;
    const big = Math.min(area.w * (tall ? .66 : .5), area.h * .62, 440);
    layouts.lost = new Map([
      ["high-brown", { x: cx - (tall ? 0 : area.w * .24), y: cy - (tall ? area.h * .24 : 0), s: big, r: -.1, a: 1, label: 2 }],
      ["pearl-bordered", { x: cx + (tall ? 0 : area.w * .26), y: cy + (tall ? area.h * .24 : area.h * .02), s: big * .72, r: .12, a: 1, label: 2 }]
    ]);
    layouts.hope = new Map([["purple-emperor", { x: cx, y: cy, s: Math.min(area.w * .92, area.h * 1.2, 640), r: -.12, a: 1, label: 2 }]]);
  }

  // Where a butterfly drifts when it isn't part of the current arrangement.
  function drift(b, i, now, name) {
    const { w, h } = box;
    const { area, tall } = layouts;
    const spin = (chance(i) > .5 ? 1 : -1) * (.00009 + .00007 * chance(i + 40));
    const angle = chance(i + 9) * 6.283 + now * spin;
    const near = name === "loose";
    if (near && b.group < 3) {
      const rx = area.w * (.2 + .3 * chance(i + 3));
      const ry = area.h * (.16 + .34 * chance(i + 5));
      const x = area.x + area.w / 2 + Math.cos(angle) * rx;
      const y = area.y + area.h / 2 + Math.sin(angle * 1.31 + i) * ry;
      return { x, y, s: (tall ? 78 : 118) * sizeOf(b), r: Math.sin(angle * 1.7 + i) * .7, a: 1, label: 0 };
    }
    // Off the edge of the page.
    const side = chance(i + 21);
    return { x: w * (.3 + side), y: side > .5 ? -140 : h + 140, s: 100 * sizeOf(b), r: side * 2 - 1, a: 0, label: 0 };
  }

  const placeIn = (name, b, i, now) => (layouts[name] && layouts[name].get && layouts[name].get(b.id)) || drift(b, i, now, name);

  function shadowFor(frame) {
    if (shadow) return shadow;
    shadow = document.createElement("canvas");
    shadow.width = frame[2];
    shadow.height = frame[3];
    const c = shadow.getContext("2d");
    c.drawImage(sheet, ...frame, 0, 0, frame[2], frame[3]);
    c.globalCompositeOperation = "source-in";
    c.fillStyle = "#17303c";
    c.fillRect(0, 0, frame[2], frame[3]);
    return shadow;
  }

  function drawOne(b, at, wing, faded) {
    const own = b.frame;
    const frame = own || all.find(o => o.id === "small-skipper").frame;
    const image = own ? sheet : shadowFor(frame);
    const [fx, fy, fw, fh] = own ? frame : [0, 0, frame[2], frame[3]];
    const w = at.s * (b.id === "green-hairstreak" ? .62 : 1);
    const h = w * fh / fw;
    ctx.save();
    ctx.globalAlpha = at.a * faded * (own ? 1 : .26);
    ctx.translate(at.x, at.y);
    ctx.rotate(at.r);
    if (b.id === "green-hairstreak") ctx.drawImage(image, fx, fy, fw, fh, -w / 2, -h / 2, w, h);
    else {
      const fold = Math.cos(wing);
      ctx.save();
      ctx.transform(fold, 0, 0, 1, 0, 0);
      ctx.drawImage(image, fx, fy, fw / 2, fh, -w / 2, -h / 2, w / 2 + .4, h);
      ctx.restore();
      ctx.transform(fold, 0, 0, 1, 0, 0);
      ctx.drawImage(image, fx + fw / 2, fy, fw / 2, fh, -.4, -h / 2, w / 2, h);
    }
    ctx.restore();
    return h;
  }

  function chartLines(show) {
    if (show <= 0) return;
    const { area, tall } = layouts;
    ctx.save();
    ctx.globalAlpha = show;
    ctx.font = `500 ${tall ? 12 : 14}px "DM Sans", sans-serif`;
    ctx.fillStyle = "#17303c";
    layouts.lines.forEach(line => {
      ctx.strokeStyle = line.zero ? "#17303c" : "#8fadb8";
      ctx.lineWidth = line.zero ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(area.x, line.y);
      ctx.lineTo(area.x + area.w * show, line.y);
      ctx.stroke();
      ctx.fillText(tall ? line.text.replace(" as many", "").replace("four times", "4 times") : line.text, area.x, line.y - 6);
    });
    ctx.restore();
  }

  function draw(p, { now, still }) {
    if (!sheet.complete || !box.w) return;
    const { dpr, w, h } = box;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const clock = still ? 0 : now;
    let k = holds.findIndex((s, i) => p < (holds[i + 1] ? holds[i + 1].from : 2));
    if (k < 0) k = holds.length - 1;
    const here = holds[k];
    const next = holds[k + 1];
    const between = next ? clamp((p - here.to) / (next.from - here.to)) : 0;
    chartLines((ramp(p, .49, .53) - ramp(p, .755, .785)));

    // While the scale is up, two butterflies take turns in the light.
    const spot = p > .605 && p < .68 ? "small-tortoiseshell" : p >= .68 && p < .755 ? "dark-green" : null;
    const labels = [];
    const hits = [];
    all.forEach((b, i) => {
      const wait = chance(i + 60) * .42;
      const t = ramp(between, wait, wait + .58);
      const a = placeIn(here.name, b, i, clock);
      const c = next ? placeIn(next.name, b, i, clock) : a;
      const arc = Math.sin(t * Math.PI);
      const dx = c.x - a.x, dy = c.y - a.y;
      const flying = still ? 0 : arc * clamp(Math.hypot(dx, dy) / 160);
      const at = {
        x: a.x + dx * t + (chance(i + 7) - .5) * 220 * arc + Math.sin(clock * .006 + i) * 9 * flying,
        y: a.y + dy * t - 90 * arc * chance(i + 13) + Math.cos(clock * .008 + i * 2) * 13 * flying,
        s: lerp(a.s, c.s, t),
        r: lerp(a.r, c.r, t) + flying * clamp(dx / 500, -1, 1) * .8,
        a: lerp(a.a, c.a, t)
      };
      if (at.a < .01) return;
      const restless = here.name === "loose" && t < 1 ? .55 * (1 - t) : 0;
      const beat = still ? .08 : Math.abs(Math.sin(clock * (.0065 + .004 * chance(i)) + i)) * Math.max(flying, restless) * 1.15
        + (.09 + .2 * Math.max(0, Math.sin(clock * .0009 + i * 1.9) - .75) * 4) * (1 - flying);
      let faded = 1;
      if (spot) { faded = b.id === spot ? 1 : .16; if (b.id === spot) { at.s *= 1.5; at.a = 1; } }
      const tallness = drawOne(b, at, beat, faded);
      const label = t < .5 ? a.label * ramp(1 - t, .85, 1) : c.label * ramp(t, .85, 1);
      if (label > .05 && at.a > .5) labels.push({ b, at, y: at.y + tallness / 2, a: clamp(label), big: Math.max(a.label, c.label) > 1 });
      if (b.id === spot) labels.push({ b, at, y: at.y > box.h * .8 ? at.y - tallness / 2 - 38 : at.y + tallness / 2, a: 1, change: true });
      if (at.a > .3 && t < .02) hits.push({ b, x: at.x, y: at.y, rx: Math.max(22, at.s * .42), ry: Math.max(22, tallness * .5) });
    });

    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = "#17303c";
    labels.forEach(l => {
      ctx.globalAlpha = l.a;
      const small = layouts.tall && !l.big && !l.change;
      ctx.font = l.big ? "italic 400 27px \"Instrument Serif\", serif" : l.change ? "400 22px \"Instrument Serif\", serif" : `400 ${small ? 15 : 19}px "Instrument Serif", serif`;
      const text = l.change ? `${l.b.name}, ${percent(l.b.change)}` : l.b.name;
      if (small && ctx.measureText(text).width > box.w / 3 - 12) {
        const cut = text.lastIndexOf(" ");
        ctx.fillText(text.slice(0, cut), l.at.x, l.y + 2);
        ctx.fillText(text.slice(cut + 1), l.at.x, l.y + 16);
      } else ctx.fillText(text, l.at.x, l.y + (small ? 2 : 7));
    });
    ctx.globalAlpha = 1;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    showTip(here.name === "scale" && between === 0 ? hits : []);
  }

  const percent = n => (n > 0 ? "up " : n < 0 ? "down " : "") + Math.abs(n) + "%";
  function showTip(hits) {
    const hit = pointer && hits.filter(q => Math.abs(q.x - pointer.x) < q.rx && Math.abs(q.y - pointer.y) < q.ry)
      .sort((a, b) => Math.hypot(a.x - pointer.x, a.y - pointer.y) - Math.hypot(b.x - pointer.x, b.y - pointer.y))[0];
    tip.hidden = !hit;
    if (!hit) return;
    tip.textContent = `${hit.b.name}: ${hit.b.change ? percent(hit.b.change) : "no change"} since ${hit.b.since}${hit.b.clear ? "" : ", no clear trend"}`;
    const half = tip.offsetWidth / 2;
    tip.style.transform = `translate(${clamp(hit.x, half + 8, box.w - half - 8) - half}px, ${hit.y - hit.ry - 42}px)`;
  }

  function fit() {
    const r = canvas.getBoundingClientRect();
    box = { w: r.width, h: r.height, dpr: Math.min(window.devicePixelRatio || 1, 2) };
    canvas.width = Math.round(box.w * box.dpr);
    canvas.height = Math.round(box.h * box.dpr);
    arrange();
  }

  scene("swarm", {
    live: true,
    setup(el) {
      canvas = el.querySelector("canvas");
      ctx = canvas.getContext("2d");
      tip = el.querySelector(".swarm__tip");
      fit();
      new window.ResizeObserver(() => { fit(); queue(); }).observe(canvas);
      const stage = el.querySelector(".scene__stage");
      stage.addEventListener("pointermove", e => { const r = canvas.getBoundingClientRect(); pointer = { x: e.clientX - r.left, y: e.clientY - r.top }; queue(); });
      stage.addEventListener("pointerdown", e => { const r = canvas.getBoundingClientRect(); pointer = { x: e.clientX - r.left, y: e.clientY - r.top }; queue(); });
      stage.addEventListener("pointerleave", () => { pointer = null; queue(); });
    },
    draw
  });

  // A year in fixed places: each butterfly comes into colour in the months it flies.
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  scene("year", {
    setup(el) {
      const grid = el.querySelector("[data-year-grid]");
      el.seen = all.filter(b => b.months).map(b => {
        const [x, y, w, h] = b.frame;
        const cell = document.createElement("span");
        const bug = document.createElement("i");
        bug.className = "bug";
        bug.style.cssText = `--w: ${w}; --h: ${h}; --x: ${x / (1920 - w) * 100}%; --y: ${y / (1416 - h) * 100}%; --span: ${3 + b.span / 18}`;
        cell.append(bug, b.name);
        grid.append(cell);
        return { cell, months: b.months };
      });
      el.month = el.querySelector("[data-month]");
      el.flying = el.querySelector("[data-flying]");
      el.bar = el.querySelector(".year__bar");
    },
    draw(p, { el }) {
      const through = clamp((p - .02) / .96);
      const month = Math.min(11, Math.floor(through * 12));
      el.style.setProperty("--warm", Math.max(0, Math.sin((through - .2) / .62 * Math.PI)).toFixed(3));
      el.bar.style.setProperty("--through", through.toFixed(4));
      if (month === el.shown) return;
      el.shown = month;
      let out = 0;
      el.seen.forEach(({ cell, months }) => {
        const flying = month + 1 >= months[0] && month + 1 <= months[1];
        cell.classList.toggle("is-out", flying);
        out += flying;
      });
      el.month.textContent = MONTHS[month];
      el.flying.textContent = `${out} of 22 on the wing`;
      [...el.bar.children].forEach((letter, i) => letter.classList.toggle("is-now", i === month));
    }
  });

  // The counting box. Only what it passes over goes in the notebook.
  scene("beat", {
    setup(el) {
      el.bugs = [...el.querySelectorAll(".beat__bug")].map(node => ({ node, x: +node.dataset.x, counts: node.dataset.in === "1" }));
      el.box = el.querySelector(".beat__box");
      el.tally = el.querySelector("[data-tally]");
    },
    draw(p, { el, still }) {
      const at = still ? 104 : lerp(-18, 104, ramp(p, .22, .8));
      const front = at + el.box.offsetWidth / el.offsetWidth * 100;
      el.box.style.setProperty("--at", still ? 40 : at.toFixed(2));
      el.box.style.setProperty("--up", (50 + 13 * Math.sin((still ? 46 : at + 6) / 11)).toFixed(2));
      let n = 0;
      el.bugs.forEach(bug => {
        const counted = bug.counts && bug.x < front - 2;
        bug.node.classList.toggle("is-counted", counted);
        n += counted;
      });
      el.tally.textContent = n;
    }
  });

  scene("book", {
    setup(el) { el.rows = [...el.querySelectorAll(".book__row i")]; },
    draw(p, { el }) { el.rows.forEach((row, i) => row.style.setProperty("--d", ramp(p, .14 + i * .018, .42 + i * .018).toFixed(3))); }
  });
  scene("night", { draw(p, { el }) { el.style.setProperty("--lamp", (ramp(p, .3, .46) * (1 - ramp(p, .8, .95))).toFixed(3)); } });
})();
