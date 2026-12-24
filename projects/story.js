/* global window, document */
/*
  The scroll engine shared by the project stories. No dependencies.

  <section class="scene" data-scene="valley" style="--length: 700">   a tall section whose stage stays pinned
    <div class="scene__stage"> … <ol class="steps"><li data-at="0 .1"> … 

  A story's own script calls HookeStory.scene("valley", { setup, draw }) and draws from the progress it is given:
  0 when the stage pins, 1 when it lets go. `data-measure="pass"` measures an ordinary section instead, from
  entering at the bottom of the window (0) to leaving at the top (1). Set `live: true` for scenes that keep moving
  while nobody scrolls. With reduced motion on, progress is not smoothed and live scenes only draw on scroll.
*/
(function () {
  const root = document.documentElement;
  const stillQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const scenes = [];
  let words = [];
  let queued = false;

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  // Every story opens on its headline scene, whose pictures drift a little as it leaves.
  const handlers = {
    opening: { draw(p, { el, still }) { el.style.setProperty("--p", still ? .5 : clamp(p).toFixed(3)); } }
  };
  const lerp = (a, b, t) => a + (b - a) * t;
  // How far v has travelled from a to b, eased at both ends.
  const ramp = (v, a, b) => {
    const t = clamp((v - a) / (b - a));
    return t * t * (3 - 2 * t);
  };

  const stages = [
    { id: "idea", name: "Idea", note: "A thought worth writing down." },
    { id: "exploring", name: "Exploring", note: "Reading, asking and sketching. Nothing is promised." },
    { id: "making", name: "Making", note: "Being built, planted or tried out." },
    { id: "living", name: "Living", note: "Out in the world and looked after." }
  ];
  const ground = '<path d="M4 70h40" fill="none" stroke="currentColor" stroke-width="1.5"/>';
  const stem = d => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`;
  const leaf = d => `<path d="${d}" fill="var(--leaf, #7f9a5e)" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>`;
  const plants = {
    idea: ground + '<ellipse cx="24" cy="77" rx="6" ry="4.4" fill="var(--seed, #b98d55)" stroke="currentColor" stroke-width="1.2"/>',
    exploring: ground + stem("M24 70c0-10 1-17 0-25") + leaf("M24 47c-3-9-10-11-15-10 1 7 7 12 15 10Z") + leaf("M24 45c2-10 9-13 15-12 0 8-7 13-15 12Z"),
    making: ground + stem("M24 70c1-18-1-32 0-49") + leaf("M24 58c-4-8-12-9-17-7 2 7 9 11 17 7Z") + leaf("M24 50c3-9 11-11 17-9-1 7-9 12-17 9Z") + leaf("M24 36c-3-8-10-10-14-8 1 6 7 11 14 8Z") + leaf("M24 28c2-8 8-10 13-9 0 6-6 11-13 9Z") + leaf("M24 21c-3-5-2-9 0-12 3 3 3 8 0 12Z"),
    living: ground + stem("M24 70c1-18-1-30 0-45") + leaf("M24 60c-4-8-12-9-17-7 2 7 9 11 17 7Z") + leaf("M24 50c3-9 11-11 17-9-1 7-9 12-17 9Z")
      + [0, 45, 90, 135, 180, 225, 270, 315].map(a => `<ellipse cx="24" cy="9" rx="4" ry="8.5" transform="rotate(${a} 24 17)" fill="var(--petal, #e3b23c)" stroke="currentColor" stroke-width="1"/>`).join("")
      + '<circle cx="24" cy="17" r="5" fill="#6d4a2c" stroke="currentColor" stroke-width="1"/>'
  };
  const plant = id => `<svg class="plant-${id}" viewBox="0 0 48 84" aria-hidden="true">${plants[id]}</svg>`;
  const day = iso => new Date(iso + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

  function stageMark(id) {
    const stage = stages.find(s => s.id === id);
    return `${plant(id)}<span>${stage.name}</span>`;
  }

  function fillFromData() {
    const slug = document.body.dataset.project;
    const project = (window.HOOKE_PROJECTS || []).find(p => p.slug === slug);
    if (!project) return;
    document.querySelectorAll("[data-stage-mark]").forEach(n => { n.innerHTML = stageMark(project.stage); });
    document.querySelectorAll("[data-ladder]").forEach(list => {
      list.innerHTML = stages.map(s => `<li${s.id === project.stage ? ' aria-current="step"' : ""}>${plant(s.id)}<strong>${s.name}</strong></li>`).join("");
    });
    document.querySelectorAll("[data-stage-note]").forEach(n => { n.textContent = stages.find(s => s.id === project.stage).note; });
    document.querySelectorAll("[data-next-step]").forEach(n => { n.textContent = project.next || ""; });
    document.querySelectorAll("[data-log]").forEach(list => {
      list.replaceChildren(...project.updates.map(u => {
        const li = document.createElement("li");
        const time = document.createElement("time");
        time.dateTime = u.date;
        time.textContent = day(u.date);
        li.append(time, u.text);
        if (u.link) {
          const a = document.createElement("a");
          a.href = u.link.href;
          a.textContent = u.link.label;
          li.append(" ", a);
        }
        return li;
      }));
    });
  }

  function splitWords() {
    words = [...document.querySelectorAll("[data-words]")].map(el => {
      const spans = [];
      const walk = node => {
        [...node.childNodes].forEach(child => {
          if (child.nodeType !== 3) return walk(child);
          const parts = child.textContent.split(/(\s+)/).map(bit => {
            if (!bit.trim()) return document.createTextNode(bit);
            const span = document.createElement("span");
            span.className = "w";
            span.textContent = bit;
            spans.push(span);
            return span;
          });
          child.replaceWith(...parts);
        });
      };
      walk(el);
      return { el, spans, last: -1 };
    });
  }

  function inkWords(vh) {
    words.forEach(w => {
      const box = w.el.getBoundingClientRect();
      if (box.top > vh * 1.1 || box.bottom < -40) return;
      const t = clamp((vh * .86 - box.top) / (vh * .42 + box.height * .75));
      if (Math.abs(t - w.last) < .002) return;
      w.last = t;
      const lead = t * (w.spans.length + 5);
      w.spans.forEach((s, i) => s.style.setProperty("--o", clamp((lead - i) / 5).toFixed(3)));
    });
  }

  function measure(s, vh) {
    const box = s.el.getBoundingClientRect();
    s.near = box.top < vh * 1.25 && box.bottom > -vh * .25;
    s.target = s.pass
      ? clamp((vh - box.top) / (box.height + vh))
      : clamp(-box.top / Math.max(1, box.height - vh));
  }

  function showSteps(s) {
    s.steps.forEach(step => {
      const on = s.p >= step.from && s.p < step.to;
      if (on !== step.on) step.el.classList.toggle("is-on", (step.on = on));
      const past = s.p >= step.to;
      if (past !== step.past) step.el.classList.toggle("is-past", (step.past = past));
    });
  }

  function frame(now) {
    queued = false;
    const vh = window.innerHeight;
    const still = stillQuery.matches;
    let more = false;
    scenes.forEach(s => {
      measure(s, vh);
      if (!s.near) { s.p = s.target; if (s.drawn !== s.p) paint(s, now, still); return; }
      const gap = s.target - s.p;
      s.p = still || s.p < 0 || Math.abs(gap) < .0004 ? s.target : s.p + gap * .14;
      if (s.p !== s.target) more = true;
      if (s.live && !still && !document.hidden) more = true;
      if (s.p !== s.drawn || s.live) paint(s, now, still);
    });
    if (!still) inkWords(vh);
    if (more) queue();
  }

  function paint(s, now, still) {
    s.drawn = s.p;
    showSteps(s);
    if (s.draw) s.draw(s.p, { now, still, el: s.el });
  }

  function queue() {
    if (queued) return;
    queued = true;
    window.requestAnimationFrame(frame);
  }

  function start() {
    root.classList.add("has-story");
    fillFromData();
    splitWords();
    document.querySelectorAll("[data-scene]").forEach(el => {
      const given = handlers[el.dataset.scene] || {};
      const s = {
        el, pass: el.dataset.measure === "pass", p: -1, target: 0, drawn: null, draw: given.draw, live: !!given.live,
        steps: [...el.querySelectorAll("[data-at]")].map(li => {
          const [from, to] = li.dataset.at.split(" ").map(Number);
          return { el: li, from: from <= 0 ? -1 : from, to: to >= 1 ? 2 : to, on: null, past: null };
        })
      };
      if (given.setup) given.setup(el);
      scenes.push(s);
    });
    const seen = new window.IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add("is-in"); seen.unobserve(e.target); }
    }), { rootMargin: "0px 0px -12% 0px" });
    document.querySelectorAll("[data-arrive]").forEach(n => seen.observe(n));
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", () => { scenes.forEach(s => { s.drawn = null; }); queue(); });
    document.addEventListener("visibilitychange", queue);
    stillQuery.addEventListener("change", queue);
    queue();
  }

  window.HookeStory = { scene: (name, handler) => { handlers[name] = handler; }, clamp, lerp, ramp, stages, plant, stageMark, day, queue };
  // Deferred scripts run before DOMContentLoaded, so every story has registered its scenes by then.
  if (document.readyState === "complete") start();
  else document.addEventListener("DOMContentLoaded", start);
})();
