// Checks the TV page (tv/) as a remote and as a pointer would use it.
// Serve the repository root first (python3 -m http.server 8000), then: node tools/test_tv.cjs
// To run some of the checks: node tools/test_tv.cjs remote pointer
// Optional: PLAYWRIGHT_MODULE, CHROMIUM_EXECUTABLE, TV_URL, TV_SCREENSHOTS.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const assert = require("node:assert/strict");
const path = require("node:path");
const url = process.env.TV_URL || "http://127.0.0.1:8000/tv/";
const shots = process.env.TV_SCREENSHOTS;

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_EXECUTABLE || undefined });
  const errors = [];
  async function open({ width = 1920, height = 1080, at = "2026-05-06T10:00:00+01:00", reducedMotion = "reduce", ...more } = {}) {
    const context = await browser.newContext({ viewport: { width, height }, timezoneId: "Europe/London", reducedMotion, ...more });
    const page = await context.newPage();
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("response", (answer) => { if (answer.status() >= 400) errors.push(`${answer.status()} ${answer.url()}`); });
    await page.clock.install({ time: new Date(at) });
    await page.goto(url);
    const press = async (...keys) => { for (const key of keys) await page.keyboard.press(key); };
    const on = (id) => page.locator(`#${id}`).isVisible();
    const settled = (id) => page.waitForFunction((name) => { const el = document.getElementById(name); return el && el.getBoundingClientRect().height > 0 && getComputedStyle(el).visibility === "visible" && !el.hidden; }, id);
    const shot = (name) => shots && page.screenshot({ path: path.join(shots, `tv-${name}.png`) });
    return { page, press, on, settled, shot, close: () => context.close() };
  }

  // Everything the page can show has a file behind it.
  async function files() {
    const { page, close } = await open();
    const missing = await page.evaluate(async () => {
      const wanted = [];
      for (const item of window.__FIELD_GUIDE__.species) {
        if (item.range === "further" || item.range === "lost") continue;
        wanted.push(`img/species/${item.id}.webp`);
        const own = item.photos || [], more = window.__FIELD_GUIDE_PHOTOS__[item.id] || [];
        wanted.push(`/${(item.leadWithExtraPhotos ? [...more, ...own] : [...own, ...more])[0].src}`);
      }
      for (const id of ["robin", "wren", "blue-tit", "blackbird", "jay", "chaffinch", "song-thrush", "bullfinch", "great-tit", "long-tailed-tit", "tawny-owl", "goldfinch"]) wanted.push(`films/${id}.mp4`, `/heard-a-birdy/assets/kat/${id}.webp`, `/assets/field-guide/paintings/${id}.webp`, `/assets/field-guide/sounds/${id}.mp3`);
      wanted.push(...["song-thrush-dawn", "wren-dawn", "great-tit-dawn", "chaffinch-dawn", "blackbird-dusk", "wren-dusk", "tawny-owl-dusk", "tawny-owl-night"].map((name) => `films/${name}.mp4`));
      wanted.push("img/paper.webp", ...["dawn", "day", "dusk", "night"].map((time) => `img/sky-${time}.webp`));
      const found = await Promise.all(wanted.map(async (src) => [(await fetch(src, { method: "HEAD" })).ok, src]));
      return found.filter(([ok]) => !ok).map(([, src]) => src);
    });
    assert.deepEqual(missing, [], "Every photograph, painting, song and film is there");
    await close();
  }

  // Arrow keys: every place on the map and every species, with nothing spilling out of its box.
  async function remote() {
    const { page, press, on, settled, shot, close } = await open();
    assert.equal(await page.locator("#greeting").innerText(), "A quiet morning");
    await press("ArrowDown"); await settled("tiles"); await shot("menu");
    await press("ArrowUp"); assert.match(await page.locator("#songSwitch").getAttribute("class"), /is-on/);
    await press("Enter"); assert.equal(await page.locator("#songSwitch").innerText(), "Birdsong is off");
    await press("Enter", "ArrowDown", "Enter"); await settled("farm");

    const place = () => page.evaluate(() => document.querySelector(".pin.is-on").dataset.place);
    const places = await page.locator(".pin").count(); assert.equal(places, 22);
    const seen = new Map([[await place(), []]]), queue = [await place()];
    while (queue.length) { // walk back to each place, then try all four arrows from it
      const from = queue.shift();
      for (const key of ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]) {
        await page.evaluate((id) => document.querySelector(`[data-place="${id}"].pin`).click(), from);
        await press(key); const to = await place();
        if (!seen.has(to)) {
          seen.set(to, [...seen.get(from), key]); queue.push(to);
          await page.waitForFunction(() => document.getElementById("world").getAnimations().length === 0);
          assert.ok(await page.evaluate(() => { const pin = document.querySelector(".pin.is-on").getBoundingClientRect(); return pin.left > 0 && pin.top > 0 && pin.bottom < innerHeight && pin.right < document.getElementById("place").getBoundingClientRect().left; }), `${to} is in view beside its card`);
          const box = await page.evaluate(() => { const card = document.getElementById("place"); return { figure: card.querySelector("figure").clientHeight, spill: card.scrollHeight - card.clientHeight }; });
          assert.ok(box.figure > 330 && box.spill <= 0, `${to}: the photograph keeps its room beside the words (${JSON.stringify(box)})`);
        }
      }
    }
    assert.equal(seen.size, places, `The arrows reach every place; missed some of ${places}`);
    await shot("farm");

    await press("Escape"); await page.waitForFunction(() => document.getElementById("farm").hidden);
    await settled("tiles"); // Back goes one step out, to the menu
    await press("ArrowRight", "Enter"); await settled("guide");
    const species = new Set(), spills = [];
    const tabs = await page.locator("#tabs button").count(); assert.equal(tabs, 8);
    assert.ok(await page.locator("#tabs").evaluate((el) => el.scrollWidth <= el.clientWidth), "The groups fit on one line");
    for (let tab = 0; tab < tabs; tab++) {
      if (tab) await press("ArrowUp", "ArrowRight", "ArrowDown");
      for (let last = ""; ;) {
        const now = await page.evaluate(() => {
          const words = document.querySelector("#guide .words"), strip = document.getElementById("strip"), credit = document.getElementById("credit").getBoundingClientRect();
          return { name: document.getElementById("species").textContent, spill: words.scrollHeight - words.clientHeight, clash: strip.lastElementChild.getBoundingClientRect().right > credit.left, picked: strip.querySelectorAll(".is-on").length };
        });
        if (now.name === last) break;
        last = now.name; species.add(last);
        if (now.spill > 0 || now.clash || now.picked !== 1) spills.push(now);
        await press("ArrowRight");
      }
    }
    assert.equal(species.size, await page.evaluate(() => window.__FIELD_GUIDE__.species.filter((item) => item.range !== "further" && item.range !== "lost").length), "Every species at Hooke can be reached");
    assert.deepEqual(spills, [], "The words fit, whatever the species");

    await press("Escape"); await settled("tiles"); await press("ArrowRight", "Enter"); await settled("cams");
    await press("Enter"); await settled("alert"); await shot("visit");
    await press("Escape"); await page.waitForFunction(() => document.getElementById("alert").hidden); assert.ok(await on("cams"));
    await press("Enter"); await settled("alert"); await page.clock.runFor(21000); await page.waitForFunction(() => document.getElementById("alert").hidden); assert.ok(await on("cams"), "A visit ends by itself");

    await press("Escape"); await page.waitForFunction(() => document.getElementById("cams").hidden); await press("ArrowRight", "Enter"); await settled("day");
    await press("ArrowDown", "ArrowDown"); assert.match(await page.locator(".ht-bird").nth(1).getAttribute("class"), /is-chosen/);
    await press("Enter"); await page.waitForFunction(() => /^Robin, /.test(document.querySelector(".ht-said").textContent)); await shot("day");
    assert.ok(await page.locator("#day").evaluate((el) => el.querySelector(".ht-note").getBoundingClientRect().bottom <= el.getBoundingClientRect().bottom), "The whole day fits on the screen");

    // Left alone, it goes home. Leaving that way must not trap the Back button.
    await page.clock.runFor(181000); await page.waitForFunction(() => !document.getElementById("painting").hidden && !document.querySelector(".menu-on"));
    await press("Enter"); await settled("tiles"); await press("Escape"); await page.waitForFunction(() => !document.querySelector(".menu-on"));
    await close();
  }

  // A pointer, as in the Fire Stick's own browser, at the size of its window.
  async function pointer() {
    const { page, settled, on, shot, close } = await open({ width: 960, height: 470 });
    await page.mouse.move(400, 100); await page.mouse.click(400, 100); await settled("tiles");
    await page.locator("#tiles button").nth(1).click(); await settled("farm");
    await page.waitForFunction(() => getComputedStyle(document.getElementById("menu")).visibility === "hidden"); // it takes half a second to slide away
    const place = () => page.evaluate(() => document.querySelector(".pin.is-on").dataset.place);
    const seen = new Set([await place()]), queue = [...seen];
    while (queue.length) {
      const from = queue.shift();
      await page.evaluate((id) => document.querySelector(`[data-place="${id}"].pin`).click(), from);
      await page.waitForFunction(() => document.getElementById("world").getAnimations().length === 0);
      const open = await page.evaluate(() => {
        return [...document.querySelectorAll(".pin")].filter((pin) => {
          const box = pin.getBoundingClientRect(), x = box.left + box.width / 2, y = box.top + box.height / 2;
          return x > 0 && y > 0 && x < innerWidth && y < innerHeight && document.elementFromPoint(x, y) === pin;
        }).map((pin) => pin.dataset.place);
      });
      for (const id of open) if (!seen.has(id)) { seen.add(id); queue.push(id); }
    }
    assert.equal(seen.size, 22, `A pointer can reach every place (${22 - seen.size} missing)`);
    await shot("pointer"); assert.ok(await on("back")); await page.locator("#back").click(); await page.waitForFunction(() => document.getElementById("farm").hidden);
    await page.locator("#tiles button").nth(2).click(); await settled("guide");
    await page.setViewportSize({ width: 960, height: 540 }); // Silk, once its address bar has gone
    assert.ok(await page.evaluate(() => document.querySelector("#tabs").lastElementChild.getBoundingClientRect().right < document.getElementById("back").getBoundingClientRect().left), "Back stays clear of the groups");
    await page.locator("#tabs button").nth(1).click(); const first = await page.locator("#species").innerText();
    await page.locator("#strip button").nth(3).click(); assert.notEqual(await page.locator("#species").innerText(), first);
    await page.locator("#hear").click();
    await page.locator("#back").click(); await page.waitForFunction(() => document.getElementById("guide").hidden);
    await page.locator("#tiles button").nth(4).click(); await settled("day"); await page.locator(".ht-bird").nth(2).click();
    await page.waitForFunction(() => /^Blackbird, /.test(document.querySelector(".ht-said").textContent));
    await close();
  }

  // Birds arrive, land, and give way to anyone holding the remote. Owls come after dark.
  async function arrivals() {
    // The note as it is really written: every word of it, in the bare paper beside the bird.
    const noteFits = (page) => page.evaluate(() => {
      const note = document.getElementById("fact"), scale = document.getElementById("tv").getBoundingClientRect().width / 1920;
      const facts = Object.values(window.__FIELD_GUIDE_BIRDSONG__).map((bird) => bird.fact && bird.fact.text), lines = [...note.children];
      return facts.includes(lines.map((line) => line.textContent).join(" ")) && lines.every((line) => line.getBoundingClientRect().right < 560 * scale);
    });
    const { page, press, on, settled, shot, close } = await open({ at: "2026-12-24T22:00:00Z", reducedMotion: "no-preference" });
    assert.equal(await page.locator("#greeting").innerText(), "After dark"); assert.equal(await page.locator(".perch").count(), 0);
    assert.equal(await page.locator("#sun").innerText(), "Sunrise at 8:12 am");
    assert.equal(await page.locator("#clock").innerText(), "10:00"); assert.equal(await page.locator("#today").innerText(), "Thursday 24 December");
    await page.clock.runFor(4200); await page.clock.runFor(800); await settled("arrival");
    assert.match(await page.locator("#film").getAttribute("src"), /tawny-owl-night/); assert.ok(await on("film"));
    await page.clock.runFor(9000);
    assert.ok(await noteFits(page), "The fact is written beside the bird, word for word");
    await page.clock.runFor(11000); await page.waitForFunction(() => document.getElementById("arrival").hidden);
    assert.equal(await page.locator(".perch b").innerText(), "Tawny owl"); await shot("night");
    await press("Enter"); await settled("tiles"); await page.clock.runFor(120000); assert.equal(await on("arrival"), false, "No bird interrupts the menu");
    await press("ArrowLeft", "ArrowLeft", "Enter"); await page.waitForFunction(() => !document.querySelector(".menu-on")); await page.clock.runFor(1200); await settled("arrival");
    await press("Escape"); assert.equal(await on("arrival"), false, "Any button skips the film"); assert.ok(await on("painting"));
    await close();

    const day = await open({ at: "2026-05-06T10:00:00+01:00" });
    assert.equal(await day.page.locator(".perch").count(), 3);
    await day.page.clock.runFor(4200); await day.page.clock.runFor(800); await day.settled("arrival"); await day.page.waitForFunction(() => { const film = document.getElementById("film"); return film.paused && film.currentTime > 14; }); // with reduced motion, the finished painting
    const facts = await day.page.evaluate(() => { // every fact stays clear of the painting beside it, and of the top and bottom of the screen
      const note = document.getElementById("fact"), scale = document.getElementById("tv").getBoundingClientRect().width / 1920;
      return Object.entries(window.__FIELD_GUIDE_BIRDSONG__).filter(([, bird]) => bird.fact).map(([id, bird]) => { note.textContent = bird.fact.text; const box = note.getBoundingClientRect(); return [id, note.scrollWidth <= note.clientWidth && box.top > 60 * scale && box.bottom < 1020 * scale]; }).filter(([, fits]) => !fits);
    });
    assert.deepEqual(facts, [], "Every fact fits");
    await day.page.clock.runFor(12000); await day.page.waitForFunction(() => document.querySelectorAll(".perch").length === 4);
    await day.page.clock.runFor(6 * 60000); await day.page.waitForFunction(() => document.querySelectorAll(".perch").length === 5); // about five minutes later, another
    await day.close();

    // The birds, and the sky they are painted on, change with the light. A window taller than a TV has plain paper.
    for (const [at, greeting, film, height] of [["2026-12-24T07:50:00Z", "First light", /(song-thrush|wren|great-tit|chaffinch)-dawn\.mp4$/], ["2026-12-24T16:20:00Z", "Going to roost", /(blackbird|wren|tawny-owl)-dusk\.mp4$/], ["2026-12-24T12:00:00Z", "A quiet afternoon", /films\/[a-z-]+\.mp4$/], ["2026-12-24T22:00:00Z", "After dark", /tawny-owl\.mp4$/, 1440]]) {
      const low = await open({ at, height, reducedMotion: "no-preference" });
      assert.equal(await low.page.locator("#greeting").innerText(), greeting);
      await low.page.clock.runFor(4200); await low.page.clock.runFor(800); await low.settled("arrival");
      assert.match(await low.page.locator("#film").getAttribute("src"), film);
      await low.page.clock.runFor(9000); assert.ok(await noteFits(low.page), `The fact fits (${greeting})`);
      await low.close();
    }
  }

  // The time is right on every screen, and changes on the minute.
  async function time() {
    const { page, press, settled, close } = await open({ at: "2026-05-06T10:00:40+01:00" });
    const told = () => page.evaluate(() => [...document.querySelectorAll("#clock, .time")].filter((el) => el.getClientRects().length).map((el) => el.textContent));
    assert.deepEqual(await told(), ["10:00"]);
    await page.clock.runFor(21000); assert.deepEqual(await told(), ["10:01"]);
    await press("Enter"); await settled("tiles");
    for (const id of ["farm", "guide", "cams", "day"]) {
      await press(...(id === "farm" ? [] : ["ArrowRight"]), "Enter"); await settled(id); assert.deepEqual(await told(), ["10:01 am"], id);
      if (id === "cams") { await press("Enter"); await settled("alert"); assert.deepEqual(await told(), ["10:01 am", "10:01 am"], "a visit, over its camera"); await press("Escape"); await page.waitForFunction(() => document.getElementById("alert").hidden); }
      await press("Escape"); await page.waitForFunction((name) => document.getElementById(name).hidden, id); await settled("tiles");
    }
    await close();
  }

  // The stage fills any window without scrolling.
  async function sizes() {
    for (const [width, height] of [[1920, 1080], [960, 540], [1280, 720], [1024, 768], [390, 844]]) {
      const { page, shot, close } = await open({ width, height });
      const box = await page.evaluate(() => { const r = document.getElementById("tv").getBoundingClientRect(); return { w: r.width, h: r.height, scroll: document.documentElement.scrollWidth }; });
      assert.ok(Math.abs(box.w - width) < 2 && (Math.abs(box.h - height) < 2 || height > width) && box.scroll <= width, `${width} by ${height} (${JSON.stringify(box)})`);
      await shot(`${width}`); await close();
    }
  }

  try {
    const named = process.argv.slice(2);
    const tests = [files, remote, pointer, arrivals, time, sizes].filter((test) => !named.length || named.includes(test.name));
    const results = await Promise.allSettled(tests.map((test) => test().then(() => console.log("ok", test.name), (error) => { console.error("FAILED", test.name, error.stack); throw error; })));
    assert.deepEqual(errors, [], "No errors on the page");
    if (results.some((result) => result.status === "rejected")) process.exitCode = 1;
  } finally { await browser.close(); }
})();
