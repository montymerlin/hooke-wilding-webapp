/* global window, document */
// Brings each card's stage and date up to date from data/projects-data.js, and draws the plants.
(function () {
  const { stages, stageMark, plant } = window.HookeStory;
  const projects = window.HOOKE_PROJECTS || [];
  const find = slug => projects.find(p => p.slug === slug);

  document.querySelectorAll("[data-stage-of]").forEach(mark => {
    const project = find(mark.dataset.stageOf);
    if (project) mark.innerHTML = stageMark(project.stage);
  });
  document.querySelectorAll("[data-date-of]").forEach(date => {
    const project = find(date.dataset.dateOf);
    if (project) date.textContent = "Updated " + new Date(project.updated + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  });
  document.querySelectorAll("[data-stage-key] > div").forEach((group, i) => group.insertAdjacentHTML("afterbegin", plant(stages[i].id)));
})();
