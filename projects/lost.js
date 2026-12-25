/* global window, document */
(function () {
  const { scene, clamp, lerp, ramp } = window.HookeStory;

  // When each animal loses its paint, when it gets it back, and what its label says on the way.
  const beasts = {
    beaver: { gone: [.1, .15], back: [.84, .885], notes: [[0, "in Britain’s rivers"], [.125, "gone in the 1500s"], [.85, "back since 2021"]] },
    crane: { gone: [.19, .24], back: [.905, .945], notes: [[0, "nesting in Britain"], [.215, "gone about 400 years ago"], [.92, "nesting in Dorset, 2023"]] },
    otter: { gone: [.365, .415], back: [.765, .815], notes: [[0, "along the river"], [.39, "gone from much of Dorset"], [.78, "back by itself"]] },
    vole: { gone: [.445, .495], notes: [[0, "common on the banks"], [.47, "nine in ten lost"]] },
    fritillary: { gone: [.525, .565], notes: [[0, "in woodland clearings"], [.545, "last seen 2002"]] },
    nightingale: { gone: [.595, .645], notes: [[0, "singing in the thickets"], [.62, "in three map squares now"]] }
  };
  // The year on the page at each point of the scroll. It runs forward to 2012, then winds back to 1981.
  const years = [[0, 1500], [.09, 1500], [.13, 1580], [.18, 1580], [.215, 1600], [.26, 1600], [.3, 1900], [.35, 1900], [.385, 1975], [.43, 1975], [.465, 1999], [.51, 1999], [.54, 2002], [.58, 2002], [.615, 2012], [.72, 2012], [.765, 1981], [.825, 1981], [.855, 2021], [.9, 2021], [.92, 2023], [.955, 2023], [.975, 2026], [1, 2026]];

  function yearAt(p) {
    for (let i = 1; i < years.length; i += 1) {
      const [a, from] = years[i - 1];
      const [b, to] = years[i];
      if (p <= b) return Math.round(lerp(from, to, clamp((p - a) / (b - a))));
    }
    return years[years.length - 1][1];
  }

  // The same river the backdrop was painted around: bend = 1 is the wild one, 0 the straightened one.
  function riverPath(bend) {
    const left = [];
    const right = [];
    const top = 1250 * .335 + 8;
    for (let i = 0; i <= 64; i += 1) {
      const s = i / 64;
      const y = top + (1290 - top) * s ** 1.75;
      const x = 1000 + bend * Math.sin(10.5 * (1 - s) ** .85 + .35) * (18 + 300 * s ** 1.35) + (1 - s) * 90 * (1 - .6 * bend);
      const w = 2.2 + (92 + 38 * bend) * s ** 1.9 + Math.sin(i * 2.4) * 2.4 * s;
      left.push(`${(x - w).toFixed(1)} ${y.toFixed(1)}`);
      right.unshift(`${(x + w).toFixed(1)} ${y.toFixed(1)}`);
    }
    return `M${left.join("L")}L${right.join("L")}Z`;
  }

  let parts;
  scene("valley", {
    setup(el) {
      parts = {
        year: el.querySelector(".valley__year"),
        copy: el.querySelector(".valley__copy"),
        alive: el.querySelector(".valley__alive"),
        river: el.querySelector(".valley__river path"),
        hush: el.querySelector("[data-hush]"),
        beasts: Object.entries(beasts).map(([name, b]) => {
          const node = el.querySelector(`[data-beast="${name}"]`);
          return { ...b, node, note: node.querySelector("figcaption span"), k: -1, said: "" };
        }),
        bend: -1
      };
    },
    draw(p) {
      parts.year.textContent = yearAt(p);
      parts.beasts.forEach(b => {
        const k = 1 - ramp(p, ...b.gone) + (b.back ? ramp(p, ...b.back) : 0);
        if (Math.abs(k - b.k) > .002) b.node.style.setProperty("--k", (b.k = k).toFixed(3));
        const said = b.notes.reduce((text, [from, words]) => (p >= from ? words : text), "");
        if (said !== b.said) b.note.textContent = b.said = said;
      });
      // The land thins a little with each loss, most of all when the river is straightened.
      const lost = ramp(p, .1, .24) * .2 + ramp(p, .265, .34) * .55 + ramp(p, .36, .64) * .25;
      const found = ramp(p, .77, 1) * .68;
      parts.alive.style.opacity = (1 - lost + found).toFixed(3);
      const bend = 1 - ramp(p, .265, .345) + ramp(p, .84, 1) * .62;
      if (Math.abs(bend - parts.bend) > .003) parts.river.setAttribute("d", riverPath(parts.bend = bend));
      const hush = ramp(p, .665, .69) - ramp(p, .735, .755);
      parts.hush.style.setProperty("--hush", hush.toFixed(3));
      parts.copy.style.opacity = (1 - hush).toFixed(3);
    }
  });

  let herd = [];
  scene("herd", {
    setup(el) { herd = [...el.querySelectorAll("image")]; },
    draw(p) {
      const lead = ramp(p, .16, .55) * (herd.length + 12);
      herd.forEach((v, i) => v.style.setProperty("--on", clamp((lead - i) / 12, .12, 1).toFixed(2)));
    }
  });
  scene("reach", {
    draw(p, { el }) {
      el.style.setProperty("--d", ramp(p, .16, .55).toFixed(3));
      el.style.setProperty("--f", ramp(p, .3, .5).toFixed(3));
    }
  });
  // The pools grow by area, so the plan is right at every moment of the scroll.
  let plan;
  scene("family", {
    setup(el) {
      plan = {
        stage: el.querySelector(".scene__stage"),
        water: el.querySelector("[data-water]"),
        when: el.querySelector("[data-when]"),
        pools: [...el.querySelectorAll(".pool")].map(node => ({ node, at: node.getAttribute("transform").split(" scale")[0], from: +node.dataset.from, to: +node.dataset.to }))
      };
    },
    draw(p) {
      const t = ramp(p, .2, .4);
      plan.pools.forEach(pool => pool.node.setAttribute("transform", `${pool.at} scale(${Math.sqrt(lerp(pool.from ** 2, pool.to ** 2, t)).toFixed(3)})`));
      plan.water.textContent = `${Math.round(lerp(3319, 9323, t)).toLocaleString("en-GB")} m²`;
      plan.when.textContent = t > .98 ? "of open water, January 2024" : t < .02 ? "of open water, January 2021" : "of open water";
      const rain = ramp(p, .42, .46) - ramp(p, .62, .65);
      const votes = ramp(p, .8, .84);
      plan.stage.classList.toggle("is-raining", rain > .5 || votes > .5);
      plan.stage.style.setProperty("--votes", votes.toFixed(3));
      plan.stage.style.setProperty("--rain", rain.toFixed(3));
      plan.stage.style.setProperty("--drawn", ramp(p, .45, .55).toFixed(3));
      plan.stage.style.setProperty("--walk", (ramp(p, .02, .1) * (1 - rain) * (1 - votes)).toFixed(3));
    }
  });
  scene("mink", { draw(p, { el }) { el.style.setProperty("--d", ramp(p, .16, .5).toFixed(3)); } });
})();
