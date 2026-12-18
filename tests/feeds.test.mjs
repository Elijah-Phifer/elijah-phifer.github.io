import { test } from "node:test";
import assert from "node:assert/strict";
import { openAlex, substack, youtube, githubRepo } from "../scripts/lib/feeds.mjs";

const fakeFetch = (body, { ok = true, status = 200 } = {}) => async () => ({
  ok,
  status,
  json: async () => body,
  text: async () => body,
});

test("OpenAlex works match papers by title and bring citations, DOI and PDF", async () => {
  const pubs = [{ title: "The Walking Packages: A Survival Analysis of ROS Repositories", links: [] }];
  const body = {
    results: [
      { display_name: "The Walking Packages: A Survival Analysis of ROS Repositories", cited_by_count: 1, doi: "https://doi.org/10.13140/rg.2.2.30054.18249", publication_year: 2026, open_access: { oa_url: "https://ceur-ws.org/Vol-4243/paper2.pdf" } },
      { display_name: "Some Other Paper", cited_by_count: 0, doi: null, publication_year: 2025 },
    ],
  };
  const { matched, unmatched } = await openAlex("A5130555930", pubs, { fetchImpl: fakeFetch(body) });
  assert.equal(matched.length, 1);
  assert.equal(matched[0].citations, 1);
  assert.equal(matched[0].oaUrl, "https://ceur-ws.org/Vol-4243/paper2.pdf");
  assert.deepEqual(unmatched.map((u) => u.title), ["Some Other Paper"]);
});

test("Substack RSS", async () => {
  const rss = `<?xml version="1.0"?><rss><channel><item><title>Post one</title><link>https://x.substack.com/p/one</link><pubDate>Tue, 15 Dec 2026 12:00:00 GMT</pubDate><description>&lt;p&gt;Hello there&lt;/p&gt;</description></item></channel></rss>`;
  const items = await substack("https://x.substack.com", { fetchImpl: fakeFetch(rss) });
  assert.deepEqual(items, [{ title: "Post one", link: "https://x.substack.com/p/one", date: "2026-12-15", summary: "Hello there" }]);
});

test("YouTube feed", async () => {
  const feed = `<?xml version="1.0"?><feed xmlns:yt="http://www.youtube.com/xml/schemas/2015"><entry><yt:videoId>abc123</yt:videoId><title>My video</title><link rel="alternate" href="https://www.youtube.com/watch?v=abc123"/><published>2026-12-01T10:00:00+00:00</published></entry></feed>`;
  const v = await youtube("UCxyz", { fetchImpl: fakeFetch(feed) });
  assert.equal(v.length, 1);
  assert.equal(v[0].thumb, "https://i.ytimg.com/vi/abc123/hqdefault.jpg");
  assert.equal(v[0].date, "2026-12-01");
});

test("GitHub repo stats, and errors are reported", async () => {
  const r = await githubRepo("https://github.com/Elijah-Phifer/EnlightDen", { fetchImpl: fakeFetch({ stargazers_count: 3, description: "d", pushed_at: "2025-05-01T00:00:00Z", language: "Python" }) });
  assert.deepEqual(r, { stars: 3, description: "d", pushedAt: "2025-05-01", language: "Python" });
  await assert.rejects(githubRepo("https://github.com/a/b", { fetchImpl: fakeFetch({}, { ok: false, status: 404 }) }), /404/);
});
