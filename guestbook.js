/* global window, document */
// Guestbook: shows approved notes and sends new ones for approval.
(() => {
  const SPOTS = {
    "wildflower-meadow": "Wildflower Meadow",
    "toad-pond": "Toad Pond",
    "old-mill-pond": "Old Mill Pond",
    "orchard": "Orchard",
    "wild-veg-garden": "Wild Veg Garden",
    "standing-stones": "Standing Stones",
    "the-bat-egg": "The Bat Egg",
    "our-sweet-track": "Our Sweet Track",
    "public-bridleway": "Public Bridleway",
    "giant-chair": "Giant Chair",
    "hen-henge": "Hen Henge",
    "mount-scotland": "Mount Scotland",
  };
  const MAX_PHOTOS = 4;
  const MAX_EDGE = 1600;
  const PRODUCTION = /(^|\.)hooke\.farm$/.test(window.location.hostname);

  const $ = (id) => document.getElementById(id);
  const form = $("gbForm");
  const wall = $("gbWall");
  const startedAt = Date.now();
  let photos = []; // { blob, url, name }

  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === "text") node.textContent = v;
      else if (k === "class") node.className = v;
      else node.setAttribute(k, v);
    }
    for (const child of [].concat(children || [])) if (child) node.append(child);
    return node;
  }

  // ---- The wall of notes ----------------------------------------------------

  function noteCard(entry, index) {
    const card = el("article", { class: "gb-note", id: "note-" + entry.id, style: `--tilt:${((index * 37) % 5) - 2}` });
    const photosList = entry.photos || [];
    if (photosList.length) {
      const strip = el("div", { class: `gb-note__photos gb-note__photos--${Math.min(photosList.length, 3)}` });
      photosList.forEach((p, i) => {
        const btn = el("button", { type: "button", class: "gb-note__photo", "aria-label": `Open photo ${i + 1} from ${entry.name}` }, [
          el("img", { src: p.url, alt: "", loading: "lazy", width: p.width, height: p.height }),
        ]);
        btn.addEventListener("click", () => openViewer(p.url, `Shared by ${entry.name}${entry.from ? ", " + entry.from : ""}`));
        strip.append(btn);
      });
      card.append(strip);
    }
    if (entry.message) card.append(el("p", { class: "gb-note__message", text: entry.message }));
    card.append(el("p", { class: "gb-note__sig" }, [el("span", { text: entry.name }), entry.from ? el("small", { text: entry.from }) : null]));
    const when = entry.season ? `${entry.season}${entry.year ? " " + entry.year : ""}` : "";
    if (entry.spot && SPOTS[entry.spot] || when) {
      const meta = el("p", { class: "gb-note__meta" });
      if (entry.spot && SPOTS[entry.spot]) {
        meta.append(el("a", { href: `./index.html?feature=${entry.spot}`, title: "See it on the farm map" }, [el("span", { class: "gb-note__metaLabel", text: "Favourite spot: " }), SPOTS[entry.spot]]));
      }
      if (when) meta.append(el("span", { text: when }));
      card.append(meta);
    }
    return card;
  }

  const postedAt = (e) => Date.parse(e.approvedAt || e.createdAt || 0) || 0;
  const yearOf = (e) => e.year || new Date(postedAt(e)).getFullYear() || null;
  let allEntries = [];
  let shownYear = "";

  function drawYears() {
    const years = [...new Set(allEntries.map(yearOf).filter(Boolean))].sort((a, b) => b - a);
    const group = $("gbYears");
    group.hidden = years.length < 2;
    group.replaceChildren(...["", ...years].map((y) => {
      const chip = el("button", { type: "button", class: "chip", "aria-pressed": String(String(y) === shownYear), text: y || "All years" });
      chip.addEventListener("click", () => { shownYear = String(y); drawYears(); render(); });
      return chip;
    }));
  }

  function render() {
    const entries = shownYear ? allEntries.filter((e) => String(yearOf(e)) === shownYear) : allEntries;
    // Deal the notes across columns left to right, so newest-first reads across the rows.
    const count = window.innerWidth >= 1000 ? 3 : window.innerWidth >= 640 ? 2 : 1;
    const columns = Array.from({ length: count }, () => el("div", { class: "gb-wall__col" }));
    entries.forEach((entry, i) => columns[i % count].append(noteCard(entry, i)));
    wall.replaceChildren(...columns);
    wall.dataset.columns = String(count);
    wall.removeAttribute("aria-busy");
    $("gbEmpty").hidden = allEntries.length > 0;
    if (window.location.hash.startsWith("#note-")) {
      const target = document.getElementById(window.location.hash.slice(1));
      if (target) { target.classList.add("is-highlighted"); target.scrollIntoView({ block: "center" }); }
    }
  }

  let lastCount = 0;
  window.addEventListener("resize", () => {
    const count = window.innerWidth >= 1000 ? 3 : window.innerWidth >= 640 ? 2 : 1;
    if (count !== lastCount && allEntries.length) { lastCount = count; render(); }
  });

  async function loadNotes() {
    let entries = [];
    try {
      const res = await fetch("/api/guestbook", { headers: { Accept: "application/json" } });
      if (res.ok) entries = (await res.json()).entries || [];
    } catch {
      /* Opened without the API (e.g. a plain static server): fall through. */
    }
    if (!PRODUCTION && window.__GUESTBOOK_DEMO__) {
      entries = entries.concat(window.__GUESTBOOK_DEMO__);
      $("gbSample").hidden = false;
    }
    // Newest first. The year chips filter by the year of the visit (or of the post).
    allEntries = entries.sort((a, b) => postedAt(b) - postedAt(a));
    drawYears();
    render();
  }

  // ---- Photo viewer ---------------------------------------------------------

  const viewer = $("gbViewer");
  function openViewer(src, caption) {
    $("gbViewerImg").src = src;
    $("gbViewerCap").textContent = caption;
    viewer.showModal();
  }
  $("gbViewerClose").addEventListener("click", () => viewer.close());
  viewer.addEventListener("click", (e) => { if (e.target === viewer) viewer.close(); });

  // ---- The form -------------------------------------------------------------

  const spotSelect = $("gbSpot");
  for (const [id, label] of Object.entries(SPOTS)) spotSelect.append(el("option", { value: id, text: label }));
  const yearSelect = $("gbYear");
  const thisYear = new Date().getFullYear();
  yearSelect.append(el("option", { value: "", text: "Year" }));
  for (let y = thisYear; y >= thisYear - 5; y--) yearSelect.append(el("option", { value: String(y), text: String(y) }));

  // Re-draws each photo at a sensible size. Re-encoding drops the camera's
  // metadata (including GPS) and keeps uploads small.
  async function shrink(file) {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close && bitmap.close();
    return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode"))), "image/jpeg", 0.84));
  }

  function setStatus(text, tone) {
    const status = $("gbStatus");
    status.textContent = text || "";
    status.dataset.tone = tone || "";
  }

  function drawPreviews() {
    const list = $("gbPreviews");
    list.replaceChildren(...photos.map((p, i) => {
      const remove = el("button", { type: "button", class: "gb-preview__remove", "aria-label": `Remove ${p.name}`, text: "×" });
      remove.addEventListener("click", () => {
        URL.revokeObjectURL(p.url);
        photos.splice(i, 1);
        drawPreviews();
      });
      return el("li", { class: "gb-preview" }, [el("img", { src: p.url, alt: p.name }), remove]);
    }));
    $("gbConsentRow").hidden = photos.length === 0;
    $("gbDrop").hidden = photos.length >= MAX_PHOTOS;
  }

  async function addFiles(fileList) {
    const files = Array.from(fileList || []).filter((f) => f.type.startsWith("image/") || /\.(heic|heif)$/i.test(f.name));
    const room = MAX_PHOTOS - photos.length;
    if (files.length > room) setStatus(`You can share up to ${MAX_PHOTOS} photos, so we've kept the first ${room}.`, "warn");
    else setStatus("");
    for (const file of files.slice(0, room)) {
      try {
        const blob = await shrink(file);
        photos.push({ blob, url: URL.createObjectURL(blob), name: file.name });
      } catch {
        setStatus(`We couldn't read “${file.name}”. Try a JPEG, or take a screenshot of it.`, "error");
      }
    }
    drawPreviews();
  }

  form.addEventListener("input", () => { if ($("gbStatus").dataset.tone === "error") setStatus(""); });
  $("gbFiles").addEventListener("change", (e) => { addFiles(e.target.files); e.target.value = ""; });
  const drop = $("gbDrop");
  ["dragenter", "dragover"].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add("is-over"); }));
  ["dragleave", "drop"].forEach((t) => drop.addEventListener(t, () => drop.classList.remove("is-over")));
  drop.addEventListener("drop", (e) => { e.preventDefault(); addFiles(e.dataTransfer.files); });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = new FormData(form);
    if (!String(data.get("name")).trim()) { setStatus("Please add your first name.", "error"); form.elements.name.focus(); return; }
    if (String(data.get("message")).trim().length < 2 && !photos.length) { setStatus("Please write a note or add a photo.", "error"); form.elements.message.focus(); return; }
    if (photos.length && data.get("photoConsent") !== "yes") { setStatus("Please tick the box about sharing your photos.", "error"); form.elements.photoConsent.focus(); return; }

    data.set("startedAt", String(startedAt));
    photos.forEach((p, i) => data.append("photos", p.blob, `photo-${i + 1}.jpg`));
    const send = $("gbSend");
    send.disabled = true;
    setStatus(photos.length ? "Sending your note and photos…" : "Sending your note…");
    try {
      const res = await fetch("/api/guestbook", { method: "POST", body: data });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "Something went wrong. Please try again.");
      form.reset();
      photos.forEach((p) => URL.revokeObjectURL(p.url));
      photos = [];
      drawPreviews();
      setStatus("");
      form.hidden = true;
      $("gbThanks").hidden = false;
      $("gbThanks").focus();
    } catch (err) {
      const offline = err instanceof TypeError;
      setStatus(offline ? "We couldn't reach the farm's server. Please check your connection and try again." : err.message, "error");
    } finally {
      send.disabled = false;
    }
  });

  // ---- Opening and closing the form ------------------------------------------
  const compose = $("gbCompose");
  function openCompose() {
    if (compose.open) return;
    compose.showModal();
    document.body.classList.add("is-modal-open");
    if (!form.hidden) form.elements.name.focus();
    if (window.location.hash !== "#leave-a-note") history.replaceState(null, "", "#leave-a-note");
  }
  compose.addEventListener("close", () => {
    document.body.classList.remove("is-modal-open");
    if (window.location.hash === "#leave-a-note") history.replaceState(null, "", window.location.pathname + window.location.search);
    if (!$("gbThanks").hidden) { $("gbThanks").hidden = true; form.hidden = false; }
  });
  compose.addEventListener("click", (e) => { if (e.target === compose) compose.close(); });
  $("gbClose").addEventListener("click", () => compose.close());
  document.querySelectorAll("#gbOpen, [data-open-compose]").forEach((b) => b.addEventListener("click", openCompose));
  // Links and QR codes can open the form directly: guestbook.html#leave-a-note
  if (window.location.hash === "#leave-a-note") openCompose();
  window.addEventListener("hashchange", () => { if (window.location.hash === "#leave-a-note") openCompose(); });

  $("gbAnother").addEventListener("click", () => {
    $("gbThanks").hidden = true;
    form.hidden = false;
    form.elements.name.focus();
  });

  loadNotes();
})();
