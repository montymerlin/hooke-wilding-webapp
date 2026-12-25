/* global window, document */
// Sheets of paper with a heading and lines of small print, for the wilding agent's page and its cover.
// Each kind is drawn once, then tumbled as a picture.
window.HookePapers = (function () {
  const headings = ["Planning application", "Council meeting", "Consultation", "Minutes", "Question in Parliament", "Local news", "Road scheme", "Notice", "Appendix 7", "Committee report", "River permit", "Hedgerow notice"];
  const chance = seed => { const v = Math.sin(seed * 91.7 + 4.1) * 43758.5453; return v - Math.floor(v); };

  // One picture for each heading, 300 × 400.
  const print = () => headings.map((heading, k) => {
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

  // Draws one sheet. `flip` turns it over like a falling leaf, and `glow` is the lamplight round it.
  function paint(ctx, page, { x, y, size, turn, flip, alpha, glow, dpr }) {
    const w = size, h = size * 1.333;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.transform(1, flip * .12, 0, Math.cos(flip), 0, 0);
    if (glow > 0) { ctx.shadowColor = `rgb(245 200 110 / ${glow})`; ctx.shadowBlur = 46 * dpr; }
    ctx.drawImage(page, -w / 2, -h / 2, w, h);
    ctx.shadowColor = "transparent";
    // Paper turned away from the light goes darker.
    ctx.fillStyle = `rgb(15 26 39 / ${Math.min(1, Math.max(0, Math.abs(Math.sin(flip)) * .75 + .18 - glow * .3)).toFixed(3)})`;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.restore();
  }

  return { headings, chance, print, paint };
})();
