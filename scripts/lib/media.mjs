// Download images and files from Notion into public/media so the site never links to
// Notion's file URLs (they expire after about an hour). Files are named by a hash of the
// URL path, which stays the same until the file is replaced in Notion, so a file restored
// from the build cache is not downloaded again.

import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const EXT_BY_TYPE = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/gif": ".gif",
  "image/webp": ".webp",
  "image/svg+xml": ".svg",
  "application/pdf": ".pdf",
};

export function createMediaStore({ dir, urlBase = "/media", fetchImpl = fetch, log = console } = {}) {
  const used = new Set();

  /** fileObj: Notion file object ({type:"file",file:{url}} or {type:"external",external:{url}}). */
  async function save(fileObj, { name } = {}) {
    if (!fileObj) return null;
    const url = fileObj.type === "external" ? fileObj.external?.url : fileObj.file?.url;
    if (!url) return null;
    if (fileObj.type === "external") return url; // Hosted elsewhere; link to it directly.

    const u = new URL(url);
    const key = createHash("sha1").update(u.origin + u.pathname).digest("hex").slice(0, 14);
    let ext = path.extname(decodeURIComponent(u.pathname)).toLowerCase();
    if (!/^\.[a-z0-9]{2,5}$/.test(ext)) ext = "";
    const fileName = name ? name : `${key}${ext}`;
    const target = path.join(dir, fileName);
    used.add(fileName);
    if (!name && existsSync(target)) return `${urlBase}/${fileName}`;

    const res = await fetchImpl(url);
    if (!res.ok) throw new Error(`Download failed (${res.status}) for a Notion file`);
    const buf = Buffer.from(await res.arrayBuffer());
    let finalName = fileName;
    if (!ext && !name) {
      const type = (res.headers.get("content-type") || "").split(";")[0];
      finalName = `${key}${EXT_BY_TYPE[type] || ""}`;
      used.add(finalName);
    }
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, finalName), buf);
    log.info?.(`  saved ${finalName} (${Math.round(buf.length / 1024)} KB)`);
    return `${urlBase}/${finalName}`;
  }

  /** Save a Notion block that holds a file (image, pdf, file). */
  async function saveBlock(block, opts) {
    const data = block?.[block.type];
    return data ? save(data, opts) : null;
  }

  return { save, saveBlock, used };
}
