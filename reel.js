/* global window, document */

// Runs the back and forward arrows on every picture reel. Load it after the scripts that fill the reels.
document.querySelectorAll(".reel").forEach(reel => {
  const strip = reel.querySelector(".reel__strip");
  const [previous, next] = reel.querySelectorAll(".reel__arrows button");
  const move = direction => strip.scrollBy({
    left: direction * strip.clientWidth * 0.7,
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
  });
  const updateArrows = () => {
    previous.disabled = strip.scrollLeft < 4;
    next.disabled = strip.scrollLeft + strip.clientWidth > strip.scrollWidth - 4;
  };
  previous.addEventListener("click", () => move(-1));
  next.addEventListener("click", () => move(1));
  strip.addEventListener("scroll", updateArrows, { passive: true });
  window.addEventListener("resize", updateArrows);
  updateArrows();
});
