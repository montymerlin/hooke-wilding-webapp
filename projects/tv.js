/* global window */
/* The TV changes picture as the day goes by. */
(function () {
  const { scene, clamp, ramp } = window.HookeStory;
  // When each picture comes on, in the order they sit in the page.
  const comesOn = [0, .125, .255, .305, .385, .515, .575, .665, .775, .895];
  const presses = [.512, .572, .662];

  let set, stage, screens, shown = -1;
  scene("day", {
    setup(el) {
      stage = el.querySelector(".scene__stage");
      set = el.querySelector(".set");
      screens = [...el.querySelectorAll(".set__screen img")];
    },
    draw(p) {
      let now = 0;
      comesOn.forEach((at, i) => { if (p >= at) now = i; });
      if (now !== shown) {
        shown = now;
        // Everything up to the current picture stays lit underneath, so a fade never shows the bare screen.
        screens.forEach((img, i) => img.classList.toggle("is-lit", i <= now));
      }
      set.style.setProperty("--hand", (ramp(p, .485, .515) - ramp(p, .745, .775)).toFixed(3));
      set.style.setProperty("--press", Math.max(...presses.map(at => 1 - clamp(Math.abs(p - at) / .012))).toFixed(3));
      stage.style.setProperty("--night", ramp(p, .77, .93).toFixed(3));
      stage.style.setProperty("--standin", (ramp(p, .775, .79) - ramp(p, .885, .9)).toFixed(3));
    }
  });
})();
