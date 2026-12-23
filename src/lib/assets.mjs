// Adds a fingerprint of a file's contents to its address (site.css?v=1a2b3c4d), so a browser that saved
// an older copy fetches the new one as soon as the page changes instead of mixing old styles with new pages.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";

export function versioned(url, root = process.cwd()) {
  const hash = createHash("sha256").update(readFileSync(path.join(root, "public", url))).digest("hex").slice(0, 8);
  return `${url}?v=${hash}`;
}
