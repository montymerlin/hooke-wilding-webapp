/* global window */
/* The garden is one painting. The script moves a camera across it, and paints the goldfinch on the screen indoors. */
(function () {
  const { scene, clamp, lerp, ramp } = window.HookeStory;
  const WIDE = 1859, HIGH = 846, FRAMES = 35;

  // Each view names a spot on the painting, how much of its width to show, and where in the window the spot should sit.
  const wideViews = [
    { at: 0, x: 262, y: 200, w: 1120, ax: .3, ay: .46 },
    { at: .17, x: 262, y: 190, w: 900, ax: .3, ay: .46 },
    { at: .22, x: 335, y: 460, w: 880, ax: .33, ay: .56 },
    { at: .36, x: 335, y: 460, w: 780, ax: .33, ay: .56 },
    { at: .42, x: 790, y: 680, w: 900, ax: .67, ay: .72 },
    { at: .60, x: 790, y: 680, w: 800, ax: .67, ay: .72 },
    { at: .66, x: 1566, y: 275, w: 540, ax: .68, ay: .53 },
    { at: .85, x: 1566, y: 275, w: 520, ax: .68, ay: .53 },
    { at: .90, x: 1566, y: 275, w: 620, ax: .66, ay: .5 },
    { at: 1, x: 1566, y: 275, w: 780, ax: .64, ay: .46 }
  ];
  const tallViews = [
    { at: 0, x: 262, y: 180, w: 350, ax: .5, ay: .36 },
    { at: .17, x: 262, y: 180, w: 310, ax: .5, ay: .36 },
    { at: .22, x: 335, y: 460, w: 300, ax: .5, ay: .42 },
    { at: .36, x: 335, y: 460, w: 280, ax: .5, ay: .42 },
    { at: .42, x: 785, y: 690, w: 260, ax: .5, ay: .74 },
    { at: .60, x: 785, y: 690, w: 240, ax: .5, ay: .74 },
    { at: .66, x: 1566, y: 275, w: 336, ax: .5, ay: .4 },
    { at: .85, x: 1566, y: 275, w: 330, ax: .5, ay: .4 },
    { at: 1, x: 1566, y: 275, w: 384, ax: .5, ay: .4 }
  ];
  function camera(views, p) {
    let i = views.findIndex(v => v.at >= p);
    if (i < 1) i = i === 0 ? 1 : views.length - 1;
    const a = views[i - 1], b = views[i], t = ramp(p, a.at, b.at);
    const mix = key => lerp(a[key], b[key], t);
    // Long moves pull back a little on the way, so the garden stays readable.
    const back = 1 + .3 * Math.sin(t * Math.PI) * clamp(Math.hypot(b.x - a.x, b.y - a.y) / 800);
    return { x: mix("x"), y: mix("y"), w: a.w * Math.pow(b.w / a.w, t) * back, ax: mix("ax"), ay: mix("ay") };
  }

  let parts;
  scene("garden", {
    setup(el) {
      parts = {
        stage: el.querySelector(".scene__stage"),
        pan: el.querySelector(".garden__pan"),
        screen: el.querySelector(".garden__screen")
      };
    },
    draw(p) {
      const w = parts.stage.clientWidth, h = parts.stage.clientHeight;
      const tall = w < 741 || w / h < .8;
      const view = camera(tall ? tallViews : wideViews, p);
      const scale = Math.max(w / view.w, h / HIGH);
      const x = clamp(w * view.ax - view.x * scale, w - WIDE * scale, 0);
      const y = clamp(h * view.ay - view.y * scale, h - HIGH * scale, 0);
      parts.pan.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${scale.toFixed(4)})`;
      parts.pan.style.setProperty("--song", (1 - ramp(p, .3, .4)).toFixed(3));

      const sheet = ramp(p, .40, .44) * (1 - ramp(p, .60, .635));
      parts.stage.classList.toggle("is-hearing", sheet > .01);
      parts.stage.style.setProperty("--sheet", sheet.toFixed(3));
      parts.stage.style.setProperty("--heard", ramp(p, .43, .57).toFixed(3));

      const frame = Math.round(clamp((p - .655) / .175) * (FRAMES - 1));
      parts.screen.style.setProperty("--shown", ramp(p, .61, .65).toFixed(3));
      parts.screen.style.setProperty("--fx", `${frame % 6 * 20}%`);
      parts.screen.style.setProperty("--fy", `${Math.floor(frame / 6) * 20}%`);
      parts.screen.style.setProperty("--branch", ramp(p, .85, .885).toFixed(3));
      parts.screen.style.setProperty("--lands", ramp(p, .90, .94).toFixed(3));
    }
  });

  scene("flock", {
    setup(el) { el.rows = [...el.querySelectorAll(".flock__row")]; },
    draw(p, { el, still }) {
      if (still) return;
      el.rows.forEach((row, i) => {
        // On a narrow window the whole row has to pass by. On a wide one it only drifts.
        const spare = Math.max(160, row.offsetWidth - window.innerWidth + 60);
        row.style.setProperty("--slide", `${((clamp((p - .12) / .76) - .5) * spare * (i % 2 ? -1 : 1)).toFixed(1)}px`);
      });
    }
  });

  // Press a portrait to hear that bird. One sings at a time, and pressing it again stops it.
  const song = new Audio();
  song.preload = "none";
  let singer = null;
  const quiet = () => { if (singer) { singer.classList.remove("is-singing"); singer.setAttribute("aria-pressed", "false"); } singer = null; };
  song.addEventListener("ended", quiet);
  document.querySelectorAll("[data-song]").forEach(item => {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-pressed", "false");
    button.append(...item.childNodes);
    item.append(button);
    button.addEventListener("click", () => {
      const again = singer === button;
      song.pause();
      quiet();
      if (again) return;
      singer = button;
      button.classList.add("is-singing");
      button.setAttribute("aria-pressed", "true");
      song.src = `/assets/field-guide/sounds/${item.dataset.song}.mp3`;
      song.play().catch(() => { if (singer === button) quiet(); });
    });
    // The ends of each branch run off the window, so bring a bird back in when the keyboard reaches it.
    const row = item.parentElement;
    // Reaching it can scroll the page, which slides the branch too, so keep checking for a second.
    const reach = until => {
      if (!button.matches(":focus-visible")) return;
      const { left, right } = item.getBoundingClientRect();
      const over = Math.max(0, 24 - left) - Math.max(0, right + 24 - window.innerWidth);
      if (over) row.style.setProperty("--nudge", `${(parseFloat(row.style.getPropertyValue("--nudge")) || 0) + over}px`);
      if (performance.now() < until) requestAnimationFrame(() => reach(until));
    };
    button.addEventListener("focus", () => reach(performance.now() + 1000));
    row.addEventListener("focusout", event => { if (!row.contains(event.relatedTarget)) row.style.setProperty("--nudge", "0px"); });
  });
})();
