#!/usr/bin/env node
// Checks data/nature-news.js before it is published: every story meets the rules, newest first, no repeats, photos in place.
// Usage: node tools/check_nature_news.js

import fs from "node:fs";
import vm from "node:vm";
import { storyProblems } from "../api/_lib/news.js";

const file = new URL("../data/nature-news.js", import.meta.url);
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(file, "utf8"), sandbox, { filename: file.pathname });
const entries = sandbox.window.__HOOKE_NEWS__;

const problems = [];
const ids = new Set();
const urls = new Set();

entries.forEach((entry, index) => {
  const found = storyProblems(entry);
  if (ids.has(entry.id)) found.push("id is used twice");
  if (urls.has(entry.url)) found.push("this source is already listed");
  ids.add(entry.id);
  urls.add(entry.url);
  if (index && entry.date > entries[index - 1].date) found.push("is newer than the entry above it");
  if (entry.photo?.src && !fs.existsSync(new URL("../" + entry.photo.src, import.meta.url))) found.push("photo file not found: " + entry.photo.src);
  problems.push(...found.map(text => (entry.id || "entry " + (index + 1)) + ": " + text));
});

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(entries.length + " news entries, all fine.");
