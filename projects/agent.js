/* global window, document */
(function () {
  const { scene, clamp, lerp, ramp, queue } = window.HookeStory;
  const headings = ["Planning application", "Council meeting", "Consultation", "Minutes", "Question in Parliament", "Local news", "Road scheme", "Notice", "Appendix 7", "Committee report", "River permit", "Hedgerow notice"];
  const chance = seed => { const v = Math.sin(seed * 91.7 + 4.1) * 43758.5453; return v - Math.floor(v); };
  const slips = Array.from({ length: 46 }, (_, i) => ({
    page: i % headings.length, x: chance(i), y: chance(i + 50), size: .5 + .75 * chance(i + 9), speed: .55 + .7 * chance(i + 31), sway: chance(i + 17) * 6.28
  })).sort((a, b) => a.size - b.size);
  // The three that matter. The first is the one it reads.
  const kept = [{ page: 2, x: .62, y: .44 }, { page: 10, x: .84, y: .30 }, { page: 11, x: .80, y: .72 }];

  let canvas, ctx, stage, sheet, box = { w: 0, h: 0, dpr: 1 }, pages = [];

  // Each kind of paper is drawn once, then tumbled as a picture.
  function print() {
    pages = headings.map((heading, k) => {
      const c = document.createElement("canvas");
      c.width = 300;
      c.height = 400;
      const g = c.getContext("2d");
      g.fillStyle = ["#f1e8d0", "#e9dfc4", "#f5efdc", "#e3d8ba"][k % 4];
      g.fillRect(0, 0, 300, 400);
      g.fillStyle = "#2b3a40";
      g.font = "400 38px \"Instrument Serif\", serif";
      const words = heading.split(" ");
      let line = "", y = 62;
      words.forEach(word => {
        if (line && g.measureText(line + " " + word).width > 244) { g.fillText(line, 28, y); line = word; y += 38; } else line = line ? line + " " + word : word;
      });
      g.fillText(line, 28, y);
      g.fillStyle = "#a9a78f";
      for (let row = y + 34, n = 0; row < 366; row += 19, n += 1) {
        if (n % 6 === 5) continue;
        g.fillRect(28, row, 244 * (n % 6 === 4 ? .45 : .86 + .14 * chance(k * 9 + n)), 4);
      }
      return c;
    });
  }

  function paint(page, x, y, size, turn, flip, alpha, glow) {
    const w = size, h = size * 1.333;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.transform(1, flip * .12, 0, Math.cos(flip), 0, 0);
    if (glow > 0) { ctx.shadowColor = `rgb(245 200 110 / ${glow})`; ctx.shadowBlur = 46 * box.dpr; }
    ctx.drawImage(pages[page], -w / 2, -h / 2, w, h);
    ctx.shadowColor = "transparent";
    // Paper turned away from the light goes darker.
    ctx.fillStyle = `rgb(15 26 39 / ${clamp(Math.abs(Math.sin(flip)) * .75 + .18 - glow * .3).toFixed(3)})`;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.restore();
  }

  scene("papers", {
    live: true,
    setup(el) {
      stage = el;
      canvas = el.querySelector("canvas");
      ctx = canvas.getContext("2d");
      sheet = el.querySelector(".sheet");
      const fit = () => {
        const r = canvas.getBoundingClientRect();
        box = { w: r.width, h: r.height, dpr: Math.min(window.devicePixelRatio || 1, 2) };
        canvas.width = Math.round(box.w * box.dpr);
        canvas.height = Math.round(box.h * box.dpr);
        queue();
      };
      print();
      if (document.fonts) document.fonts.ready.then(() => { print(); queue(); });
      fit();
      new window.ResizeObserver(fit).observe(canvas);
    },
    draw(p, { now, still }) {
      const { w, h, dpr } = box;
      if (!w) return;
      const tall = w < 741 || w / h < .8;
      const clock = still ? 0 : now / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const noticed = ramp(p, .17, .27);
      const lifted = ramp(p, .37, .46);
      const gone = ramp(p, .36, .44);
      const sent = ramp(p, .86, .97);
      stage.style.setProperty("--lamp", (noticed * (1 - sent * .5)).toFixed(3));

      if (gone < 1) {
        const unit = tall ? 82 : 128;
        slips.forEach((s, i) => {
          const fall = (s.y + clock * .028 * s.speed + p * 2.6 * s.speed) % 1;
          const swing = clock * .5 * s.speed + s.sway + p * 16;
          const x = (tall ? s.x : .36 + s.x * .66) * w + Math.sin(swing) * 46 * s.size;
          const y = (tall ? .3 : 0) * h + (fall * 1.35 - .18) * h * (tall ? .74 : 1);
          const fade = tall ? ramp(fall, .06, .2) : 1;
          paint(s.page, x, y, unit * s.size, Math.sin(swing + .8) * .5, Math.sin(swing * .8 + i) * 1.15, lerp(.95, .16, noticed) * (1 - gone) * fade, 0);
        });
      }

      // Three pages hang in the lamplight, and then one comes close enough to read.
      const top = sheet.offsetTop + (parseFloat(window.getComputedStyle(sheet).translate.split(" ")[1]) || 0) / 100 * sheet.offsetHeight;
      const rect = { x: sheet.offsetLeft + sheet.offsetWidth / 2, y: top + sheet.offsetHeight / 2, w: Math.min(sheet.offsetWidth, sheet.offsetHeight * .9) };
      kept.forEach((k, i) => {
        const near = i === 0 ? lifted : 0;
        const alpha = noticed * (i === 0 ? 1 - ramp(p, .44, .475) : 1 - gone);
        if (alpha <= .002) return;
        const x = lerp((tall ? k.x * 1.5 - .7 : k.x) * w, rect.x, near);
        const y = lerp((tall ? .42 + k.y * .62 : k.y + .02) * h + Math.sin(clock * .8 + i * 2) * 7, rect.y, near) - (1 - noticed) * 120;
        const size = lerp((tall ? 96 : 158) * (i === 0 ? 1.2 : 1), rect.w, near);
        paint(k.page, x, y, size, [-.08, .1, -.05][i] * (1 - near) + Math.sin(clock * .6 + i) * .02 * (1 - near), (1 - noticed) * 1.2, alpha, .85 * (1 - near));
      });

      const shown = ramp(p, .44, .475) * (1 - ramp(p, .955, .99));
      const reading = shown > .001;
      stage.classList.toggle("is-reading", reading);
      if (!reading) return;
      const set = (name, value) => sheet.style.setProperty(name, value);
      set("--shown", shown.toFixed(3));
      set("--pencil", ramp(p, .70, .76).toFixed(3));
      set("--owl", (ramp(p, .47, .5) * (1 - ramp(p, .84, .865))).toFixed(3));
      set("--signed", ramp(p, .765, .83).toFixed(3));
      // On a small screen the page is longer than the space, so it slides up while it's being read.
      const beyond = Math.max(0, top + sheet.offsetHeight + 16 - h) * (ramp(p, .5, .6) - ramp(p, .66, .71));
      set("--lift", `${(-beyond - sent * h * .95).toFixed(1)}px`);
      set("--off", `${(sent * w * .06).toFixed(1)}px`);
      set("--tip", `${(sent * 7).toFixed(2)}deg`);
    }
  });

  // The jobs light up in turn as they pass the middle of the window.
  scene("hands", {
    setup(el) { el.jobs = [...el.querySelectorAll("li")]; el.list = el.querySelector("ol"); },
    draw(p, { el }) {
      const list = el.list.getBoundingClientRect();
      const line = window.innerHeight * .72;
      el.list.style.setProperty("--passed", Math.min(1, Math.max(0, (line - list.top) / list.height)).toFixed(3));
      el.jobs.forEach(job => job.classList.toggle("is-past", job.getBoundingClientRect().top < line));
    }
  });
})();
