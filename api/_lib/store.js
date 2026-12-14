// Guestbook storage. Production uses Vercel Blob; the local dev server swaps in
// a folder on disk by setting globalThis.__GUESTBOOK_STORE__.
//
// Layout in the store:
//   guestbook/entries/<id>.json   one file per post, with its status
//   guestbook/approved.json       the public list, newest first
//   guestbook/photos/<id>-<n>-<random>.jpg
import { put, get, del } from "@vercel/blob";

export const APPROVED_PATH = "guestbook/approved.json";
export const entryPath = (id) => `guestbook/entries/${id}.json`;

const blobStore = {
  configured: () => Boolean(process.env.BLOB_READ_WRITE_TOKEN),

  async readJson(pathname) {
    const res = await get(pathname, { access: "public", useCache: false });
    if (!res || res.statusCode !== 200) return null;
    const text = await new Response(res.stream).text();
    return { data: JSON.parse(text), etag: res.blob.etag };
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

export async function readApproved() {
  const found = await store().readJson(APPROVED_PATH);
  return found ? found : { data: { entries: [] }, etag: undefined };
}

// Rewrites the public list. Retries if two approvals land at the same moment.
export async function updateApproved(change) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const { data, etag } = await readApproved();
    const next = { entries: change(data.entries || []), updatedAt: new Date().toISOString() };
    try {
      await store().writeJson(APPROVED_PATH, next, { ifMatch: etag });
      return next;
    } catch (err) {
      if (err && err.name === "BlobPreconditionFailedError" && attempt < 3) continue;
      throw err;
    }
  }
}
