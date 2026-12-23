import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { versioned } from "../src/lib/assets.mjs";

test("a file's address changes when its contents do, and only then", () => {
  const root = mkdtempSync(path.join(tmpdir(), "assets-"));
  mkdirSync(path.join(root, "public"));
  const file = path.join(root, "public/a.css");
  writeFileSync(file, "one");
  const first = versioned("/a.css", root);
  assert.match(first, /^\/a\.css\?v=[0-9a-f]{8}$/);
  assert.equal(versioned("/a.css", root), first);
  writeFileSync(file, "two");
  assert.notEqual(versioned("/a.css", root), first);
});

test("the page shell never links the site's own styles or scripts without a version", () => {
  const shell = readFileSync(new URL("../src/layouts/Site.astro", import.meta.url), "utf8");
  assert.doesNotMatch(shell, /(src|href)="\/assets\/site\/[^"]+\.(css|js)"/);
});
