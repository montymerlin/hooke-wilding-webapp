// Guestbook and nature news storage. Production uses Vercel Blob; the local dev server swaps in
// a folder on disk by setting globalThis.__GUESTBOOK_STORE__.
//
// Layout in the store:
//   guestbook/entries/<id>.json   one file per post, with its status
//   guestbook/approved.json       the public list, newest first
//   guestbook/photos/<id>-<n>-<random>.jpg
//   news/briefs/<id>.json         the stories offered in one weekly email
//   news/approved.json            the stories on the site, newest first
//   news/photos/<story>-<random>.jpg
import { put, head, del, BlobNotFoundError } from "@vercel/blob";

export const APPROVED_PATH = "guestbook/approved.json";
export const entryPath = (id) => `guestbook/entries/${id}.json`;
export const NEWS_PATH = "news/approved.json";
export const briefPath = (id) => `news/briefs/${id}.json`;

const blobStore = {
  configured: () => Boolean(process.env.BLOB_READ_WRITE_TOKEN),

  // Reads a JSON file and the ETag that a conditional put() will compare
  // against. The ETag must come from the Blob API (head), not from the public
  // CDN: the CDN serves a cached copy for a while after each write, so its
  // ETag goes stale and every conditional write fails with "ETag mismatch".
  // The body is fetched with the ETag in the query string so it can't come
  // from an older cached copy either.
  async readJson(pathname) {
    let meta;
    try {
      meta = await head(pathname);
    } catch (err) {
      if (err instanceof BlobNotFoundError) return null;
      throw err;
    }
    const url = new URL(meta.url);
    url.searchParams.set("v", meta.etag);
    const res = await fetch(url, { cache: "no-store" });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`Couldn't read ${pathname}: ${res.status}`);
    return { data: await res.json(), etag: meta.etag };
  },

  async writeJson(pathname, data, { ifMatch } = {}) {
    await put(pathname, JSON.stringify(data, null, 2), {
      access: "public",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json",
      cacheControlMaxAge: 60,
      ...(ifMatch ? { ifMatch } : {}),
    });
  },

  async putPhoto(pathname, bytes) {
    const blob = await put(pathname, bytes, {
      access: "public",
      addRandomSuffix: true,
      contentType: "image/jpeg",
    });
    return blob.url;
  },

  async remove(urlsOrPathnames) {
    if (urlsOrPathnames.length) await del(urlsOrPathnames);
  },
};

export function store() {
  return globalThis.__GUESTBOOK_STORE__ || blobStore;
}

export async function readApproved(path = APPROVED_PATH) {
  const found = await store().readJson(path);
  return found ? found : { data: { entries: [] }, etag: undefined };
}

// Rewrites a public list. Retries if two approvals land at the same moment.
export async function updateApproved(change, path = APPROVED_PATH) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const { data, etag } = await readApproved(path);
    const next = { entries: change(data.entries || []), updatedAt: new Date().toISOString() };
    try {
      await store().writeJson(path, next, { ifMatch: etag });
      return next;
    } catch (err) {
      if (err && err.name === "BlobPreconditionFailedError" && attempt < 3) continue;
      throw err;
    }
  }
}
