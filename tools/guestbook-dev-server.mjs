// Runs the site, the guestbook and the nature news email locally without Vercel or any accounts.
//   npm run guestbook:dev   →  http://localhost:8000/guestbook
// Notes and photos are kept in .guestbook-dev/. Instead of sending email, the
// approval email is saved to .guestbook-dev/emails/ and its review link is
// printed here.
import http from "node:http";
import { promises as fs } from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = path.join(root, ".guestbook-dev");
const port = Number(process.env.PORT || 8000);

process.env.GUESTBOOK_SECRET ||= "local-dev-secret";
process.env.GUESTBOOK_NOTIFY_EMAIL ||= "moderator@example.com";
process.env.NEWS_BRIEF_KEY ||= "local-dev-key";
process.env.NEWS_APPROVE_EMAIL ||= "moderator@example.com";
process.env.NEWS_NOTIFY_EMAIL ||= "reader@example.com";

const filePath = (pathname) => path.join(dataDir, "files", pathname);

globalThis.__GUESTBOOK_STORE__ = {
  configured: () => true,
  async readJson(pathname) {
    try {
      const text = await fs.readFile(filePath(pathname), "utf8");
      return { data: JSON.parse(text), etag: String(text.length) };
    } catch {
      return null;
    }
  },
  async writeJson(pathname, data) {
    await fs.mkdir(path.dirname(filePath(pathname)), { recursive: true });
    await fs.writeFile(filePath(pathname), JSON.stringify(data, null, 2));
  },
  async putPhoto(pathname, bytes) {
    const named = pathname.replace(/\.jpg$/, `-${randomBytes(4).toString("hex")}.jpg`);
    await fs.mkdir(path.dirname(filePath(named)), { recursive: true });
    await fs.writeFile(filePath(named), bytes);
    return `http://localhost:${port}/_dev-blob/${named}`;
  },
  async remove(urls) {
    for (const u of urls) await fs.rm(filePath(new URL(u).pathname.replace(/^\/_dev-blob\//, "")), { force: true });
  },
};

globalThis.__GUESTBOOK_MAILER__ = async ({ to, subject, html, text }) => {
  const dir = path.join(dataDir, "emails");
  await fs.mkdir(dir, { recursive: true });
  const file = path.join(dir, `${Date.now()}-${randomBytes(2).toString("hex")}.html`);
  await fs.writeFile(file, html);
  console.log(`\n✉  "${subject}" to ${to.join(", ")}\n   saved: ${path.relative(root, file)}\n   ${text.match(/https?:\S+-review\S+/)?.[0] || "no approval link"}\n`);
};

const routes = {
  "/api/guestbook": await import("../api/guestbook.js"),
  "/api/guestbook-review": await import("../api/guestbook-review.js"),
  "/api/news": await import("../api/news.js"),
  "/api/news-review": await import("../api/news-review.js"),
};

const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2" };

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${port}`);
  try {
    const route = routes[url.pathname];
    if (route) {
      const handler = route[req.method];
      if (!handler) { res.writeHead(405).end(); return; }
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const request = new Request(url, { method: req.method, headers: req.headers, body: ["GET", "HEAD"].includes(req.method) ? undefined : Buffer.concat(chunks) });
      const response = await handler(request);
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
      return;
    }
    // Page addresses have no .html or closing slash, as on the live site (see vercel.json).
    const clean = url.pathname.replace(/(\/index)?\.html$/, "").replace(/\/$/, "").replace(/^\/content$/, "/discover").replace(/^\/projects\/lantern$/, "/projects/helper-robot") || "/";
    if (clean !== url.pathname) { res.writeHead(308, { Location: clean + url.search }).end(); return; }
    let file = url.pathname.startsWith("/_dev-blob/")
      ? filePath(decodeURIComponent(url.pathname.slice("/_dev-blob/".length)))
      : path.join(root, decodeURIComponent(url.pathname));
    if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
    if ((await fs.stat(file).catch(() => null))?.isDirectory()) file = path.join(file, "index.html");
    else if (!path.extname(file)) file += ".html";
    const body = await fs.readFile(file);
    res.writeHead(200, { "Content-Type": types[path.extname(file).toLowerCase()] || "application/octet-stream" });
    res.end(body);
  } catch (err) {
    if (err.code !== "ENOENT") console.error(err);
    res.writeHead(err.code === "ENOENT" ? 404 : 500).end(err.code === "ENOENT" ? "Not found" : "Server error");
  }
}).listen(port, "127.0.0.1", () => console.log(`Guestbook dev server: http://localhost:${port}/guestbook`));
