#!/usr/bin/env node
// Checks data/nature-news.js before it is published: every field present and in shape, newest first, no repeats.
// Usage: node tools/check_nature_news.js

import fs from "node:fs";
import vm from "node:vm";

const TOPICS = ["Rivers", "Wildlife", "Farming", "Council"];
const FIELDS = ["id", "date", "topic", "title", "summary", "source", "url"];
const PHOTO_FIELDS = ["src", "alt", "caption", "artist"];
const LICENCE_FIELDS = ["license", "licenseUrl", "sourceUrl"];
const MAX_TITLE = 80;
const MAX_SUMMARY = 300;

const file = new URL("../data/nature-news.js", import.meta.url);
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(file, "utf8"), sandbox, { filename: file.pathname });
const entries = sandbox.window.__HOOKE_NEWS__;

const problems = [];
const ids = new Set();
const urls = new Set();
const today = new Date().toISOString().slice(0, 10);

entries.forEach((entry, index) => {
  const name = entry.id || "entry " + (index + 1);
  const problem = text => problems.push(name + ": " + text);
  FIELDS.forEach(field => {
    if (typeof entry[field] !== "string" || !entry[field].trim()) problem("missing " + field);
  });
  Object.keys(entry).forEach(field => { if (field !== "photo" && !FIELDS.includes(field)) problem("unknown field " + field); });

  // Every story has a photo. Ours carry the first four fields; borrowed ones need the licence fields too.
  const photo = entry.photo || {};
  const borrowed = LICENCE_FIELDS.some(field => photo[field]);
  [...PHOTO_FIELDS, ...(borrowed ? LICENCE_FIELDS : [])].forEach(field => {
    if (typeof photo[field] !== "string" || !photo[field].trim()) problem("missing photo " + field);
  });
  if (photo.src && !fs.existsSync(new URL("../" + photo.src, import.meta.url))) problem("photo file not found: " + photo.src);
  if (!FIELDS.every(field => typeof entry[field] === "string")) return;

  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(entry.id)) problem("id should be lowercase words joined by hyphens");
  if (ids.has(entry.id)) problem("id is used twice");
  if (urls.has(entry.url)) problem("this source is already listed");
  ids.add(entry.id);
  urls.add(entry.url);

  const parsed = new Date(entry.date + "T00:00:00Z");
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== entry.date) problem("date should be a real day, as YYYY-MM-DD");
  else if (entry.date > today) problem("date is in the future");
  if (index && entry.date > entries[index - 1].date) problem("is newer than the entry above it");

  if (!TOPICS.includes(entry.topic)) problem("topic should be one of " + TOPICS.join(", "));
  if (entry.title.length > MAX_TITLE) problem("title is over " + MAX_TITLE + " characters");
  if (entry.summary.length > MAX_SUMMARY) problem("summary is over " + MAX_SUMMARY + " characters");
  if (!entry.url.startsWith("https://")) problem("url should start with https://");
});

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(entries.length + " news entries, all fine.");
