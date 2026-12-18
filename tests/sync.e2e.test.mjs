// Runs the real sync script against a fake Notion workspace in a scratch copy of the project.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, readdirSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function scratch() {
  const dir = mkdtempSync(path.join(tmpdir(), "site-sync-"));
  for (const p of ["scripts", "tests", "src/data", "package.json"]) cpSync(path.join(root, p), path.join(dir, p), { recursive: true });
  symlinkSync(path.join(root, "node_modules"), path.join(dir, "node_modules"), "dir");
  return dir;
}

function runSync(dir, env = {}) {
  return spawnSync(process.execPath, ["--import", "./tests/e2e/mock-notion.mjs", "scripts/sync.mjs"], {
    cwd: dir,
    env: { PATH: process.env.PATH, NOTION_TOKEN: "test-token", ...env },
    encoding: "utf8",
  });
}

test("sync reads Notion, hides unticked rows, saves files, adds OpenAlex data", () => {
  const dir = scratch();
  const r = runSync(dir);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const site = JSON.parse(readFileSync(path.join(dir, "src/data/site.json"), "utf8"));
  assert.equal(site.source, "notion");
  assert.equal(site.news.length, 1);
  assert.equal(site.publications.length, 2);
  const walking = site.publications.find((p) => p.title.startsWith("The Walking"));
  assert.equal(walking.citations, 1);
  assert.deepEqual(walking.links.map((l) => l.label), ["PDF", "DOI"]);
  assert.match(walking.abstractHtml, /We study ROS packages/);
  assert.equal(walking.authors[1].me, true);
  assert.equal(walking.authors[2].url, "https://example.org/ff");
  assert.match(site.profile.photo, /^\/media\/[0-9a-f]{14}\.jpeg$/);
  assert.equal(site.profile.cv, "/media/Elijah_Phifer_CV.pdf");
  assert.equal(site.media.length, 2);
  assert.match(site.media[0].photos[0].src, /^\/media\//);
  const files = readdirSync(path.join(dir, "public/media"));
  assert.ok(files.includes("Elijah_Phifer_CV.pdf"));
  assert.equal(files.length, 3);
});

test("if Notion refuses, sync fails and leaves the saved content alone", () => {
  const dir = scratch();
  const before = readFileSync(path.join(dir, "src/data/site.json"), "utf8");
  const r = runSync(dir, { MOCK_NOTION_DOWN: "1" });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /live site was left as it is/);
  assert.equal(readFileSync(path.join(dir, "src/data/site.json"), "utf8"), before);
});
