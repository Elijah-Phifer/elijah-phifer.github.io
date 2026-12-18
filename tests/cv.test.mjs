import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cvName, cvAuthors, cvVenue, groupPublications, buildCv } from "../src/lib/cv.mjs";
import { htmlToTex, texEscape, renderCvTex } from "../scripts/lib/tex.mjs";

const A = (...names) => names.map((name) => ({ name, me: name === "Elijah Phifer" }));

test("names in the CV's style", () => {
  assert.equal(cvName("Elijah Phifer"), "Phifer, E.");
  assert.equal(cvName("April M. Wright#"), "Wright, A. M.");
  assert.equal(cvName("K. Languirand"), "Languirand, K.");
  assert.equal(cvName("et al."), "et al.");
});

test("author lists: ampersand before the last, none before et al.", () => {
  assert.equal(cvAuthors(A("Juliana Freitas", "Elijah Phifer", "Felipe Fronchetti")), "Freitas, J., <strong>Phifer, E.</strong>, &amp; Fronchetti, F.");
  assert.equal(cvAuthors(A("Elijah Phifer", "et al.")), "<strong>Phifer, E.</strong>, et al.");
  assert.equal(cvAuthors(A("Elijah Phifer")), "<strong>Phifer, E.</strong>");
});

test("venue lines by status, with the award", () => {
  assert.equal(cvVenue({ status: "Published", venueHtml: "RoSE", venueDetailsHtml: ", Vienna, 2026", year: 2026, award: "Best Paper Award" }), 'In <em>RoSE</em>, Vienna, 2026. <span class="cv-award">(Best Paper Award)</span>');
  assert.equal(cvVenue({ status: "Under review", venueHtml: "", year: 2026 }), "<em>Under review</em>, 2026.");
  assert.match(cvVenue({ status: "Submitted", venueHtml: "Paleobiology", links: [{ label: "Preprint", url: "https://x.org/p.pdf" }] }), /^Submitted to <em>Paleobiology<\/em>\. Preprint: <a href="https:\/\/x.org\/p.pdf">x.org\/p.pdf<\/a>$/);
  assert.equal(cvVenue({ status: "Published", type: "Poster", venueHtml: "Evolution 2025", venueDetailsHtml: ", June 2025, Athens, GA", year: 2025 }), "<em>Evolution 2025</em>, June 2025, Athens, GA.");
});

test("papers are grouped and numbered; posters aren't numbered", () => {
  const g = groupPublications([
    { id: "a", title: "A", authors: A("Elijah Phifer"), status: "Published", type: "Workshop", year: 2026 },
    { id: "b", title: "B", authors: A("Elijah Phifer"), status: "Under review", year: 2026 },
    { id: "c", title: "C", authors: A("Elijah Phifer"), status: "Published", type: "Poster", year: 2025 },
    { id: "d", title: "D", authors: A("Elijah Phifer"), status: "Submitted", type: "Journal", year: 2024 },
  ]);
  assert.deepEqual(g.map((x) => x.title), ["Peer-Reviewed Workshop Papers", "Under Review", "Posters"]);
  assert.deepEqual(g.flatMap((x) => x.items.map((i) => i.number)), [1, 2, 3, null]);
});

test("LaTeX: escapes, bold, italics, links", () => {
  assert.equal(texEscape("C/C++/C# & 50% _x_"), "C/C++/C\\# \\& 50\\% \\_x\\_");
  assert.equal(htmlToTex("<strong>Phifer, E.</strong>, &amp; <em>RoSE &#39;26</em>"), "\\textbf{Phifer, E.}, \\& \\textit{RoSE '26}");
  assert.equal(htmlToTex('<a href="https://x.org/a_b">x.org</a>'), "\\href{https://x.org/a\\_b}{x.org}");
  assert.equal(htmlToTex("<em>unclosed"), "\\textit{unclosed}");
  assert.equal(htmlToTex("<u>gone</u> kept"), "gone kept");
});

test("the CV from the saved site data has every section and no phone number", () => {
  const site = JSON.parse(readFileSync(new URL("../src/data/site.json", import.meta.url)));
  const cv = buildCv(site);
  const tex = renderCvTex(cv);
  for (const s of ["Education", "Publications", "Research Experience", "Skills", "References"]) assert.ok(cv.sections.some((x) => x.title === s), s);
  assert.doesNotMatch(tex, /Phone|\(\d{3}\) \d{3}-\d{4}/);
  assert.match(tex, /\\input\{structure\.tex\}/);
});
