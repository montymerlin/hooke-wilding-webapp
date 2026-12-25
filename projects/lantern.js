/* global window, document */
(function () {
  const { scene, lerp, ramp, queue } = window.HookeStory;

  /* Lights in the valley, as shares of the painting's width and height. The last one is the lantern, and it isn't a real house. */
  const lights = [[.274, .282], [.454, .318], [.456, .331], [.446, .333], [.641, .366], [.649, .379], [.657, .377], [.431, .39], [.401, .39], [.403, .403], [.634, .438], [.461, .45], [.452, .447], [.439, .452], [.236, .487], [.243, .494], [.536, .498], [.544, .499], [.549, .494], [.581, .51], [.589, .546], [.597, .547], [.604, .544], [.862, .33], [.905, .345], [.823, .29], [.79, .372], [.71, .2], [.74, .165], [.56, .16], [.47, .13], [.36, .19], [.88, .12], [.95, .22], [.33, .12], [.62, .11]];
  const home = [.578, .612];
  const jitter = i => { const n = Math.sin(i * 91.7 + 3) * 43758.5; return n - Math.floor(n); };
  // They go out from the far side of the valley towards us.
  const order = lights.map((l, i) => [i, l[1] + jitter(i) * .16]).sort((a, b) => a[1] - b[1]).reduce((all, [i], n) => { all[i] = n / lights.length; return all; }, []);

  let canvas, ctx, view, box = { w: 0, h: 0, dpr: 1 };
  scene("valley", {
    live: true,
    setup(el) {
      canvas = el.querySelector("canvas"); ctx = canvas.getContext("2d"); view = el;
      const fit = () => {
        box = { w: canvas.clientWidth, h: canvas.clientHeight, dpr: Math.min(window.devicePixelRatio || 1, 2) };
        canvas.width = Math.round(box.w * box.dpr); canvas.height = Math.round(box.h * box.dpr);
        queue();
      };
      fit();
      new window.ResizeObserver(fit).observe(canvas);
    },
    draw(p, { now, still }) {
      const { w, h, dpr } = box;
      if (!w) return;
      const night = ramp(p, .37, .5), gone = ramp(p, .64, .8);
      view.style.setProperty("--night", night.toFixed(3));
      view.style.setProperty("--gone", gone.toFixed(3));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      if (night <= 0) return;
      // The painting is fitted like `object-fit: cover; object-position: 60% 50%`, so the lights have to be too.
      const wide = Math.max(w, h * 1.6), high = wide / 1.6, spot = ([x, y]) => [(w - wide) * .6 + x * wide, (h - high) * .5 + y * high];
      const clock = still ? 0 : now / 1000, unit = wide / 1440;
      const glow = (x, y, r, a, white) => {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(255,${white ? 236 : 205},${white ? 178 : 118},${a})`); g.addColorStop(.18, `rgba(255,190,92,${a * .55})`); g.addColorStop(1, "rgba(255,170,70,0)");
        ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
      };
      ctx.globalCompositeOperation = "lighter";
      lights.forEach((l, i) => {
        const comes = ramp(night, jitter(i + 40) * .6 + .1, jitter(i + 40) * .6 + .4), out = lerp(.62, .765, order[i]);
        // Each one falters for a moment before it goes.
        const falter = p > out - .012 && p < out ? .35 + .5 * Math.abs(Math.sin(p * 2400 + i)) : 1;
        const on = comes * (p < out ? falter : 0);
        if (on > .01) { const [x, y] = spot(l), r = (15 + 13 * l[1] + jitter(i) * 9) * unit; glow(x, y, r, .85 * on); glow(x, y, r * .28, on, true); }
      });
      const [x, y] = spot(home), alone = ramp(p, .7, .88), breathe = 1 + Math.sin(clock * 2.1) * .03 + Math.sin(clock * 5.3) * .018;
      glow(x, y, lerp(26, 300, alone) * unit * breathe, night * lerp(.9, .62, alone));
      glow(x, y, lerp(7, 40, alone) * unit * breathe, night, true);
      ctx.globalCompositeOperation = "source-over";
    }
  });

  // It asks, you answer, and it does as it's told.
  const asks = document.querySelector("[data-asks]"), says = asks.querySelector("[data-asks-says]"), choices = asks.querySelector(".asks__choices");
  const question = says.textContent;
  const replies = { yes: "Done, it’s off. I’ll put a note on the kitchen list to check the pipe.", no: "All right, I’ll leave it running. I’ll ask again at noon." };
  asks.addEventListener("click", event => {
    const reply = event.target.closest("[data-reply]");
    if (!reply) return;
    if (reply.dataset.reply === "again") {
      says.textContent = question;
      choices.innerHTML = '<button type="button" data-reply="yes">Turn it off</button><button type="button" data-reply="no">Leave it on</button>';
    } else {
      says.textContent = replies[reply.dataset.reply];
      choices.innerHTML = '<button type="button" data-reply="again">Ask me again</button>';
    }
    choices.firstElementChild.focus({ preventScroll: true });
  });

  const books = [
    { name: "Water", cover: "#3f6d7c", w: 86, h: 290, asks: "Can we drink from the stream?", says: "Not straight from it. Boil it hard for a full minute to kill the germs, then let it cool. Boiling won’t take out farm chemicals or fuel, so the bottled water comes first.", from: ["CDC, drinking water advisories", "https://www.cdc.gov/healthywater/emergency/drinking/drinking-water-advisories/"] },
    { name: "Power cuts", cover: "#2f4a35", w: 74, h: 262, asks: "The power’s off. What about the freezer?", says: "Keep the door shut. A full freezer should stay frozen for up to 48 hours, or 24 if it’s half full. The fridge has about four. To report a power cut, or ask about one, ring 105.", from: ["GOV.UK, food safety in a power cut", "https://www.gov.uk/government/publications/food-safety-in-a-power-cut-advice-for-consumers/food-safety-in-a-power-cut-advice-for-consumers"] },
    { name: "First aid", cover: "#a94f3a", w: 80, h: 306, asks: "I’ve burnt my hand on the stove", says: "Hold it under cool running water for 20 minutes, and take off any rings. Then lay cling film over it, without wrapping it round. If it’s very big or deep, ring 999.", from: ["NHS, burns and scalds", "https://www.nhs.uk/conditions/burns-and-scalds/treatment/"] },
    { name: "Growing", cover: "#6d8a45", w: 96, h: 276, asks: "What can we sow in November?", says: "Broad beans. Pick a hardy one such as ‘Aquadulce’, and push the beans in 5cm deep or a little more. Cover them when it’s bitterly cold, and you could be picking in late spring.", from: ["RHS, broad beans", "https://www.rhs.org.uk/vegetables/broad-beans"] },
    { name: "The larder", cover: "#c08a2e", w: 72, h: 250, asks: "This tin’s past its date. Can we eat it?", says: "Look at which date it is. “Best before” is about quality, so it may still be fine, if a bit past its best. “Use by” is about safety, so don’t eat it after that.", from: ["GOV.UK, best before and use-by dates", "https://www.gov.uk/understanding-food-labelling/best-before-and-use-by-dates"] },
    { name: "Maps", cover: "#4a5f7a", w: 88, h: 298, asks: "Which way is the sea?", says: "Follow the water. The River Hooke starts here and joins the Frome at Maiden Newton, and the Frome runs all the way to Poole Harbour.", from: ["Hooke from above", "/projects/valley-map.html"] },
    { name: "Wildlife", cover: "#7a4a5c", w: 78, h: 268, asks: "What’s that noise in the dark?", says: "If it’s a “ke-wick” and then a long hoot, that’s two tawny owls, a female and a male. If it’s a shriek, it’s probably a barn owl.", from: ["Our own field guide", "/field-guide.html?species=tawny-owl"] },
    { name: "Everything else", cover: "#54452f", w: 118, h: 316, asks: "And if it isn’t on the shelf?", says: "Then there’s Wikipedia. The whole of it in English, with pictures, comes to about 110 gigabytes. That fits on a memory card smaller than a stamp.", from: ["Wikipedia, on Kiwix", "https://en.wikipedia.org/wiki/Kiwix"] }
  ];
  const library = document.querySelector("[data-library]"), shelf = library.querySelector("[data-shelf]"), book = library.querySelector("[data-book]");
  const part = name => library.querySelector(`[data-${name}]`);
  shelf.innerHTML = books.map((b, i) => `<button type="button" aria-pressed="${i === 0}" style="--cover: ${b.cover}; --w: ${b.w}px; --h: ${b.h}px"><span>${b.name}</span></button>`).join("");
  shelf.addEventListener("click", event => {
    const chosen = event.target.closest("button");
    if (!chosen) return;
    const all = [...shelf.children], b = books[all.indexOf(chosen)];
    all.forEach(n => n.setAttribute("aria-pressed", String(n === chosen)));
    part("book-asks").textContent = b.asks;
    part("book-says").textContent = b.says;
    part("book-source").textContent = b.from[0];
    part("book-source").href = b.from[1];
    book.style.setProperty("--cover", b.cover);
    book.classList.remove("is-turning"); void book.offsetWidth; book.classList.add("is-turning");
    // On a phone the open book can be off the top of the screen.
    if (book.getBoundingClientRect().top < 60) book.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  });

  const internet = part("internet"), small = part("library-small"), smallPrint = small.textContent;
  internet.addEventListener("click", () => {
    const on = internet.getAttribute("aria-checked") !== "true";
    internet.setAttribute("aria-checked", String(on));
    part("internet-says").textContent = on ? "on" : "off";
    library.classList.toggle("is-off", !on);
    small.textContent = on ? smallPrint : "Same shelf, same answers. That’s the point of it. " + smallPrint;
  });
})();
