import { test } from "node:test";
import assert from "node:assert/strict";
import { richToHtml, blocksToHtml } from "../scripts/lib/richtext.mjs";
import { rt, para, heading, block } from "./helpers.mjs";

test("escapes text and keeps formatting", () => {
  assert.equal(richToHtml([rt("a < b & "), rt("bold", { bold: true }), rt(" it", { italic: true })]), "a &lt; b &amp; <strong>bold</strong><em> it</em>");
});

test("drops unsafe links", () => {
  assert.doesNotMatch(richToHtml([rt("x", { href: "javascript:alert(1)" })]), /href/);
  assert.match(richToHtml([rt("x", { href: "https://ok.example" })]), /href="https:\/\/ok.example"/);
});

test("blocks: paragraphs, headings, lists, images", async () => {
  const html = await blocksToHtml(
    [
      heading("Abstract"),
      para("First."),
      block("bulleted_list_item", { rich_text: [rt("one")] }),
      block("bulleted_list_item", { rich_text: [rt("two")] }),
      block("image", { type: "external", external: { url: "https://img.example/a.png" }, caption: [] }),
    ],
    async () => "/media/a.png"
  );
  assert.match(html, /<h4>Abstract<\/h4>/);
  assert.match(html, /<p>First.<\/p>/);
  assert.match(html.replace(/\n/g, ""), /<ul><li>one<\/li><li>two<\/li><\/ul>/);
  assert.match(html, /src="\/media\/a.png"/);
});
