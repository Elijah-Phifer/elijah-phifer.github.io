import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

// Runs public/assets/site/theme.js in a bare sandbox (no document, no storage) and returns its API.
function loadTheme() {
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(readFileSync(new URL("../public/assets/site/theme.js", import.meta.url), "utf8"), ctx);
  return ctx.EPTheme;
}
const at = (h, m = 0) => new Date(2026, 11, 18, h, m);

test("light from 7 AM to 7 PM, dark otherwise", () => {
  const T = loadTheme();
  assert.equal(T.auto(at(6, 59)), "night");
  assert.equal(T.auto(at(7)), "day");
  assert.equal(T.auto(at(18, 59)), "day");
  assert.equal(T.auto(at(19)), "night");
  assert.equal(T.auto(at(23)), "night");
});

test("the next switch is the coming 7 AM or 7 PM", () => {
  const T = loadTheme();
  assert.equal(T.nextSwitch(at(3)), at(7).getTime());
  assert.equal(T.nextSwitch(at(12)), at(19).getTime());
  assert.equal(T.nextSwitch(at(21)), new Date(2026, 11, 19, 7).getTime());
});

test("a visitor's choice holds until the next switch, even without storage", () => {
  const T = loadTheme();
  T.override("night", at(10));
  assert.equal(T.current(at(15)), "night");
  assert.equal(T.current(at(19, 30)), "night"); // past 7 PM it's night by the clock anyway
  assert.equal(T.current(new Date(2026, 11, 19, 8)), "day"); // next morning the clock wins again
  T.override("day", at(10)); // picking the clock's own theme clears the choice
  assert.equal(T.current(at(11)), "day");
});
