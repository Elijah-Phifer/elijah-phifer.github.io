import { test } from "node:test";
import assert from "node:assert/strict";
import { venueLine, legacyId, byYear, monthYear, longDate } from "../src/lib/format.mjs";

test("venue line by status", () => {
  assert.equal(venueLine({ status: "Published", venueHtml: "RoSE", venueDetailsHtml: ", Vienna, 2026", year: 2026 }), "In <i>RoSE</i>, Vienna, 2026");
  assert.equal(venueLine({ status: "Under review", year: 2026 }), "<i>Under review</i>, 2026");
  assert.equal(venueLine({ status: "Submitted", venueHtml: "Paleobiology", year: 2024 }), "Submitted to <i>Paleobiology</i>");
  assert.equal(venueLine({ status: "Preprint", year: 2025 }), "Preprint, 2025");
  assert.match(venueLine({ status: "Published", venueHtml: "X", year: 2026, award: "Best Paper Award" }), /badge-success">Best Paper Award/);
});

test("old paper addresses still resolve", () => {
  assert.equal(legacyId("The Walking Packages: A Survival Analysis of ROS Repositories"), "rose26-walking-packages");
  assert.equal(legacyId("pAIrStudio: A Preliminary Study"), "cain27-pairstudio");
  assert.equal(legacyId("Something new"), null);
});

test("papers group by year, published first", () => {
  const g = byYear([
    { title: "a", year: 2026, status: "Under review" },
    { title: "b", year: 2024, status: "Submitted" },
    { title: "c", year: 2026, status: "Published" },
  ]);
  assert.deepEqual(g.map(([y]) => y), [2026, 2024]);
  assert.deepEqual(g[0][1].map((p) => p.title), ["c", "a"]);
});

test("dates", () => {
  assert.equal(monthYear("2026-11-11"), "Nov 2026");
  assert.equal(longDate("2026-06-02"), "June 2, 2026");
});
