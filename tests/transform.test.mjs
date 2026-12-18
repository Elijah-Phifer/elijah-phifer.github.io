import { test } from "node:test";
import assert from "node:assert/strict";
import { mapPublication, mapNews, mapProject, mapMedia, mapProfile, parseAuthors, shown, onCv, siteSort, slugify } from "../scripts/lib/transform.mjs";
import { rt, title, text, select, num, url, check, date, multi, page, heading, para, table, row, block } from "./helpers.mjs";

test("authors: me in bold, corresponding mark, co-author links", () => {
  const a = parseAuthors("Elijah Phifer, David Wright; April Wright#", { "April Wright": "https://example.org/april" });
  assert.equal(a.length, 3);
  assert.equal(a[0].me, true);
  assert.equal(a[1].url, null);
  assert.deepEqual(a[2], { name: "April Wright", corresponding: true, me: false, url: "https://example.org/april" });
});

test("publication: links, DOI, status, slug", () => {
  const p = mapPublication(
    page({
      Title: title("The Walking Packages: A Survival Analysis of ROS Repositories"),
      Authors: text("Juliana Freitas, Elijah Phifer"),
      Venue: text("RoSE '26"),
      "Venue details": text(", Vienna, 2026"),
      Year: num(2026),
      Status: select("Published"),
      Award: text("Best Paper Award"),
      PDF: url("https://example.org/paper.pdf"),
      DOI: text("10.1234/abc"),
      Code: url(null),
      "Show on site": check(),
    })
  );
  assert.equal(p.year, 2026);
  assert.equal(p.status, "Published");
  assert.equal(p.award, "Best Paper Award");
  assert.equal(p.slug, slugify("The Walking Packages: A Survival Analysis of ROS Repositories"));
  assert.deepEqual(p.links.map((l) => l.label), ["PDF", "DOI"]);
  assert.equal(p.links[1].url, "https://doi.org/10.1234/abc");
  assert.equal(p.authors[1].me, true);
});

test("news keeps links in the title and the Featured flag", () => {
  const n = mapNews(page({ Title: title("Starting at ", rt("LSU", { href: "https://lsu.edu" })), Date: date("2025-08-25"), Featured: check() }));
  assert.match(n.titleHtml, /<a href="https:\/\/lsu.edu"[^>]*>LSU<\/a>/);
  assert.equal(n.featured, true);
  assert.equal(n.date, "2025-08-25");
});

test("project and media rows", () => {
  const pr = mapProject(page({ Name: title("Get-A-Grip"), Tags: multi("robotics", "hardware"), Order: num(4), Repo: url("https://github.com/x/y") }));
  assert.deepEqual(pr.tags, ["robotics", "hardware"]);
  assert.equal(pr.order, 4);
  assert.equal(pr.repo, "https://github.com/x/y");
  const m = mapMedia(page({ Title: title("STEM Day"), Kind: select("post"), Where: text("LinkedIn"), "Posted by": text("") }));
  assert.equal(m.kind, "post");
  assert.equal(m.where, "LinkedIn");
});

test("only rows with Show on site ticked are used", () => {
  assert.equal(shown(page({ "Show on site": check(true) })), true);
  assert.equal(shown(page({ "Show on site": check(false) })), false);
  assert.equal(shown(page({ "Show on site": check(true) }, { in_trash: true })), false);
});

test("Order comes first, then newest", () => {
  const out = siteSort([{ id: "a", date: "2024-01-01" }, { id: "b", date: "2026-01-01" }, { id: "c", date: "2020-01-01", order: 1 }]);
  assert.deepEqual(out.map((x) => x.id), ["c", "b", "a"]);
});

test("profile page: details table, sections, co-authors", async () => {
  const blocks = [
    block("callout", { rich_text: [rt("How to edit")] }),
    heading("Bio"),
    para("I'm a PhD student at ", rt("LSU", { href: "https://lsu.edu" }), "."),
    heading("Details"),
    table(row("Field", "Value"), row("Name", "Elijah Phifer"), row("Email", "e@example.org"), row("GitHub", "Elijah-Phifer"), row("Substack", "https://x.substack.com/")),
    heading("Positions"),
    table(row("Position", "Logo"), row("Research Assistant", "LSU")),
    heading("Education"),
    table(row("School", "Position", "Dates", "Logo"), row("SELU", "B.S.", "2021 - 2025", "SELU")),
    heading("Experience"),
    table(row("Organization", "Role", "Dates", "Logo"), row("NRL", "Intern", "2024 - present", "NRL")),
    heading("Awards"),
    table(row("Year", "Award"), row("2026", "Best Paper")),
    heading("Co-authors"),
    table(row("Name", "Link"), row("April Wright", "https://example.org/a"), row("No Link", "")),
  ];
  const p = await mapProfile(blocks, null);
  assert.equal(p.name, "Elijah Phifer");
  assert.equal(p.email, "e@example.org");
  assert.equal(p.substack, "https://x.substack.com");
  assert.match(p.bioHtml, /<p>I'm a PhD student at <a href="https:\/\/lsu.edu"/);
  assert.doesNotMatch(p.bioHtml, /How to edit/);
  assert.deepEqual(p.positions, [{ name: "Research Assistant", logo: "/assets/images/badges/tiger_logo.png" }]);
  assert.equal(p.education[0].logo, "/assets/images/badges/lion_logo.png");
  assert.equal(p.experience[0].position, "Intern");
  assert.deepEqual(p.awards, [{ date: "2026", name: "Best Paper", onCv: true }]);
  assert.deepEqual(p.coauthors, { "April Wright": "https://example.org/a" });
});

test("profile page: CV sections, line breaks in Details, awards kept off the CV", async () => {
  const blocks = [
    heading("Details"),
    table(row("Field", "Value"), row("Name", "Elijah Phifer"), row("CV name", "Elijah Phifer II"), row("Location", "Baton Rouge"), row("Website", "https://elijahphifer.com/")),
    heading("Research interests"),
    para("Robots and people."),
    heading("Education"),
    table(row("School", "Degree", "Dates", "Details", "Logo"), block("table_row", { cells: [[rt("SELU")], [rt("BS, CS")], [rt("2021 - 2025")], [rt("Major:", { bold: true }), rt(" CS\nMinor: Math")], [rt("SELU")]] })),
    heading("Research experience"),
    table(row("Role", "Place", "Dates", "Details", "Logo"), row("Intern", "US Naval Research Laboratory (on leave)", "2024 - Present", "One\nTwo", "NRL")),
    heading("Talks and presentations"),
    table(row("Role", "Details"), block("table_row", { cells: [[rt("Presenter")], [rt("Evolution 2025", { italic: true }), rt(", 2025")]] })),
    heading("Skills"),
    table(row("Skill", "Details"), row("Languages", "Python, R")),
    heading("Awards"),
    table(row("Year", "Award", "On CV"), row("2026", "Best Paper", ""), row("2024", "Club", "no")),
    heading("References"),
    para("Available upon request."),
  ];
  const p = await mapProfile(blocks, null);
  assert.equal(p.cvName, "Elijah Phifer II");
  assert.equal(p.website, "elijahphifer.com");
  assert.equal(p.interestsHtml, "Robots and people.");
  assert.equal(p.education[0].position, "BS, CS");
  assert.deepEqual(p.education[0].details, ["<strong>Major:</strong> CS", "Minor: Math"]);
  assert.deepEqual(p.research[0].details, ["One", "Two"]);
  assert.equal(p.experience[0].name, "US Naval Research Laboratory");
  assert.equal(p.experience[0].position, "Intern");
  assert.deepEqual(p.talks, [{ label: "Presenter", detailsHtml: "<em>Evolution 2025</em>, 2025" }]);
  assert.deepEqual(p.skills, [{ label: "Languages", detailsHtml: "Python, R" }]);
  assert.deepEqual(p.awards.map((a) => a.onCv), [true, false]);
  assert.equal(p.referencesHtml, "Available upon request.");
});

test("co-author links match with or without middle initials", () => {
  const a = parseAuthors("April M. Wright", { "April Wright": "https://example.org/a" });
  assert.equal(a[0].url, "https://example.org/a");
});

test("Show on CV is read on its own", () => {
  assert.equal(onCv(page({ "Show on CV": check(true), "Show on site": check(false) })), true);
  assert.equal(onCv(page({ "Show on CV": check(false) })), false);
});
