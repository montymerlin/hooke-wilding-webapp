/* global window, document */
(function () {
  const { scene, stages, stageMark, plant, day, clamp } = window.HookeStory;
  const projects = window.HOOKE_PROJECTS || [];
  const find = slug => projects.find(p => p.slug === slug);

  document.querySelectorAll("[data-plant]").forEach((link, i) => {
    const project = find(link.dataset.plant);
    if (!project) return;
    link.style.setProperty("--n", i);
    link.querySelector("span").textContent = stages.find(s => s.id === project.stage).name;
    link.insertAdjacentHTML("afterbegin", plant(project.stage));
  });
  document.querySelectorAll("[data-stage-of]").forEach(mark => {
    const project = find(mark.dataset.stageOf);
    if (project) mark.innerHTML = stageMark(project.stage);
  });

  const key = document.querySelector("[data-stage-key]");
  key.replaceChildren(...stages.map(stage => {
    const group = document.createElement("div");
    const name = document.createElement("dt");
    const note = document.createElement("dd");
    name.textContent = stage.name;
    note.textContent = stage.note;
    group.append(name, note);
    return group;
  }));

  const news = projects.flatMap(p => p.updates.map(u => ({ ...u, project: p }))).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
  document.querySelector("[data-news]").replaceChildren(...news.map(item => {
    const li = document.createElement("li");
    const head = document.createElement("div");
    const link = document.createElement("a");
    const time = document.createElement("time");
    const text = document.createElement("p");
    link.href = item.project.href;
    link.textContent = item.project.title;
    time.dateTime = item.date;
    time.textContent = day(item.date);
    text.textContent = item.text;
    head.append(link, time);
    li.append(head, text);
    return li;
  }));

  // A panel that has been slid over still counts as on screen, so bring it back when the keyboard reaches it.
  const panels = [...document.querySelectorAll(".panel")];
  panels.forEach((panel, i) => panel.addEventListener("focusin", () => {
    const next = panels[i + 1];
    if (!next || next.getBoundingClientRect().top > window.innerHeight * .5) return;
    window.scrollTo(0, panel.parentElement.getBoundingClientRect().top + window.scrollY + panels.slice(0, i).reduce((sum, p) => sum + p.offsetHeight, 0));
  }));

  scene("panel", { draw(p, { el, still }) { el.style.setProperty("--p", still ? .5 : clamp(p).toFixed(3)); } });
})();
