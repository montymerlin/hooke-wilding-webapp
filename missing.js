// "Show who's missing": lost and returning animals, drawn in pencil on the farm map.
(() => {
  // x, y are the centre and w the width, in % of the map. status must match the animal's field guide page.
  // Add `back: true` when an animal is living at Hooke again: it stays painted instead of pencilled.
  const animals = [
    { id: "hazel-dormouse", name: "Hazel dormouse", status: "Hanging on", x: 29.5, y: 28, w: 12.5, ratio: "1322 / 775",
      text: "Britain lost 70% of its dormice between 2000 and 2022. Some still live about two miles away, so thick hedges that join up with the woods could bring them here." },
    { id: "common-crane", name: "Common crane", status: "Returning", x: 67.8, y: 28, w: 10, ratio: "808 / 868",
      text: "Cranes stopped breeding in Britain about 400 years ago. They are back on the Somerset Levels, so a pair may fly over Hooke one day." },
    { id: "glow-worm", name: "Glow-worm", status: "Hanging on", x: 14.5, y: 44, w: 12, ratio: "1398 / 890",
      text: "It needs long grass and real darkness. It may already be here, so look for a green light on a warm, still night in June or July." },
    { id: "marsh-fritillary", name: "Marsh fritillary", status: "Hanging on", x: 91, y: 50.5, w: 9, ratio: "1030 / 924",
      text: "There are colonies nearby. It would need devil’s-bit scabious, the plant its caterpillars eat, growing in damp and lightly grazed grass." },
    { id: "water-vole", name: "Water vole", status: "Hanging on", x: 80.5, y: 53.5, w: 9.5, ratio: "1102 / 833",
      text: "Nine in ten have gone from Britain since the 1970s. A pond edge thick with plants would suit it, once mink are under control." },
    { id: "beaver", name: "Eurasian beaver", status: "Returning", x: 78, y: 68, w: 12, ratio: "1412 / 772",
      text: "Hunted to extinction in Britain by the 16th century. A family has lived in a fenced enclosure on the River Hooke since 2021." },
  ];

  const get = (id) => document.getElementById(id);
  const map = get("atlasMap");
  const toggle = get("toggleMissing");
  const card = get("missingCard");
  if (!map || !toggle || !card) return;
  const viewport = get("atlasViewport");
  const pinsToggle = get("togglePins");
  const narrow = window.matchMedia("(max-width: 740px)");
  let layer;
  let selected = null;

  function build() {
    layer = document.createElement("div");
    layer.className = "missing-layer";
    layer.setAttribute("role", "group");
    layer.setAttribute("aria-label", "Animals missing from Hooke");
    for (const animal of animals) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "missing-animal" + (animal.back ? " is-back" : "");
      button.dataset.id = animal.id;
      button.setAttribute("aria-label", animal.name + (animal.back ? ", back at Hooke" : ", missing"));
      button.setAttribute("aria-expanded", "false");
      button.setAttribute("aria-controls", "missingCard");
      button.style.cssText = `left:${animal.x}%;top:${animal.y}%;--w:${animal.w}%;aspect-ratio:${animal.ratio}`;
      for (const kind of ["-pencil", ""]) {
        const img = document.createElement("img");
        img.src = `./assets/explore/missing/${animal.id}${kind}.webp`;
        img.alt = "";
        img.className = kind ? "missing-animal__pencil" : "missing-animal__paint";
        button.append(img);
      }
      layer.append(button);
    }
    layer.addEventListener("click", (event) => {
      const button = event.target.closest(".missing-animal");
      if (!button) return;
      if (button === selected) return close();
      open(button);
      // Keyboard users go straight to the card, because it sits after the map in the page.
      if (event.detail === 0) card.focus({ preventScroll: true });
    });
    map.append(layer);
  }

  // Beside the animal on wide screens; under the map on narrow ones, where the stylesheet places it.
  function placeCard() {
    if (card.hidden) return;
    card.style.left = card.style.top = "";
    if (narrow.matches || !selected) return;
    const view = viewport.getBoundingClientRect();
    const box = selected.getBoundingClientRect();
    const gap = 12;
    const { offsetWidth: width, offsetHeight: height } = card;
    const fits = box.right + gap + width <= Math.min(innerWidth - gap, view.right);
    const left = fits ? box.right + gap : box.left - gap - width;
    const top = box.top + box.height / 2 - height / 2;
    card.style.left = Math.max(gap, Math.min(left, innerWidth - width - gap)) + "px";
    card.style.top = Math.max(gap, Math.min(top, innerHeight - height - gap)) + "px";
  }

  function open(button) {
    close();
    const animal = animals.find((item) => item.id === button.dataset.id);
    selected = button;
    button.classList.add("is-open");
    button.setAttribute("aria-expanded", "true");
    get("missingStatus").textContent = animal.back ? "Back at Hooke" : animal.status;
    get("missingName").textContent = animal.name;
    get("missingText").textContent = animal.text;
    get("missingLink").href = "./field-guide.html?range=lost&species=" + animal.id;
    card.hidden = false;
    placeCard();
    if (narrow.matches) card.scrollIntoView({ block: "nearest" });
  }

  function close(returnFocus) {
    if (!selected) return;
    const button = selected;
    selected = null;
    card.hidden = true;
    button.classList.remove("is-open");
    button.setAttribute("aria-expanded", "false");
    if (returnFocus) button.focus({ preventScroll: true });
  }

  function show(on) {
    if (on && !layer) build();
    if (!on) close();
    if (layer) layer.hidden = !on;
    map.classList.toggle("is-showing-missing", on);
    pinsToggle.hidden = on;
    get("missingNote").hidden = !on;
    toggle.setAttribute("aria-pressed", String(on));
    toggle.textContent = on ? "Back to the pins" : "Show who’s missing";
  }

  toggle.addEventListener("click", () => {
    const on = toggle.getAttribute("aria-pressed") !== "true";
    // The tour needs the pins, so end it first.
    if (on && !get("tourPanel").hidden) get("tourPanelEnd").click();
    show(on);
  });
  get("btnTour").addEventListener("click", () => show(false));
  get("missingClose").addEventListener("click", () => close(true));
  document.addEventListener("click", (event) => {
    if (selected && !card.contains(event.target) && !event.target.closest(".missing-animal")) close();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !selected) return;
    // Close the card only, not the full-screen map behind it.
    event.preventDefault();
    close(true);
  });
  for (const target of [window, viewport]) target.addEventListener("scroll", placeCard, { passive: true });
  window.addEventListener("resize", placeCard);
  document.addEventListener("fullscreenchange", () => requestAnimationFrame(placeCard));

  // ?missing=water-vole opens the map on one animal, which is how the field guide links here.
  const wanted = new URLSearchParams(location.search).get("missing");
  if (wanted !== null) {
    show(true);
    const button = [...layer.children].find((item) => item.dataset.id === wanted);
    if (button) window.addEventListener("load", () => open(button), { once: true });
  }
})();
