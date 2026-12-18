// Guards the saved snapshot that the site falls back to when Notion isn't connected.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const site = JSON.parse(readFileSync(new URL("../src/data/site.json", import.meta.url)));

test("snapshot has the content the pages need", () => {
  assert.ok(site.profile?.name);
  assert.ok(site.profile.bioHtml.length > 50);
  assert.ok(site.publications.length > 0);
  for (const p of site.publications) {
    assert.ok(p.title && p.slug && Array.isArray(p.authors) && Array.isArray(p.links), p.title);
  }
  for (const key of ["news", "projects", "media"]) assert.ok(Array.isArray(site[key]), key);
});
