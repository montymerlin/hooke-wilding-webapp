/* global window, document, MutationObserver */

// Runs the back and forward arrows on every reel.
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
  // Some reels fill in after a request, so check again whenever their contents change.
  new MutationObserver(updateArrows).observe(strip, { childList: true });
  updateArrows();
});
