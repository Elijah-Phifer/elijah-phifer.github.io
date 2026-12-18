// Outside feeds the build pulls in. Each one is optional: a failure is logged and skipped,
// and never stops the site from publishing.

import { XMLParser } from "fast-xml-parser";
import { normTitle } from "./transform.mjs";

const xml = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@" });
const arr = (x) => (x == null ? [] : Array.isArray(x) ? x : [x]);
const day = (s) => {
  const t = Date.parse(s || "");
  return Number.isNaN(t) ? "" : new Date(t).toISOString().slice(0, 10);
};
const stripHtml = (s) => String(s || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

async function get(fetchImpl, url, headers = {}) {
  const res = await fetchImpl(url, { headers: { "User-Agent": "personal-site-build", ...headers } });
  if (!res.ok) throw new Error(`${res.status} from ${new URL(url).host}`);
  return res;
}

/** Substack: https://NAME.substack.com (or a custom domain) -> latest posts. */
export async function substack(baseUrl, { fetchImpl = fetch, limit = 6 } = {}) {
  const url = `${baseUrl.replace(/\/+$/, "")}/feed`;
  const doc = xml.parse(await (await get(fetchImpl, url)).text());
  return arr(doc?.rss?.channel?.item)
    .slice(0, limit)
    .map((i) => ({
      title: stripHtml(i.title),
      link: i.link,
      date: day(i.pubDate),
      summary: stripHtml(i.description).slice(0, 220),
    }))
    .filter((i) => i.title && /^https?:/.test(i.link || ""));
}

/** YouTube channel id (UC...) -> latest videos. */
export async function youtube(channelId, { fetchImpl = fetch, limit = 6 } = {}) {
  const url = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`;
  const doc = xml.parse(await (await get(fetchImpl, url)).text());
  return arr(doc?.feed?.entry)
    .slice(0, limit)
    .map((e) => {
      const link = arr(e.link).find((l) => l["@rel"] === "alternate")?.["@href"] || arr(e.link)[0]?.["@href"];
      const vid = e["yt:videoId"];
      return {
        title: stripHtml(e.title),
        link,
        date: day(e.published),
        thumb: vid ? `https://i.ytimg.com/vi/${vid}/hqdefault.jpg` : null,
      };
    })
    .filter((v) => v.title && /^https:\/\/(www\.)?youtube\.com\//.test(v.link || ""));
}

/** GitHub repo URL -> stars, description, last push. */
export async function githubRepo(repoUrl, { fetchImpl = fetch, token } = {}) {
  const m = /github\.com\/([^/]+)\/([^/#?]+)/i.exec(repoUrl || "");
  if (!m) return null;
  const headers = { Accept: "application/vnd.github+json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const r = await (await get(fetchImpl, `https://api.github.com/repos/${m[1]}/${m[2].replace(/\.git$/, "")}`, headers)).json();
  return {
    stars: r.stargazers_count ?? 0,
    description: r.description || "",
    pushedAt: (r.pushed_at || "").slice(0, 10),
    language: r.language || "",
  };
}

/** OpenAlex author id -> works, matched to the site's publications by title. */
export async function openAlex(authorId, publications, { fetchImpl = fetch } = {}) {
  const id = authorId.replace(/^https?:\/\/openalex\.org\//, "");
  const url = `https://api.openalex.org/works?filter=author.id:${encodeURIComponent(id)}&per-page=100&select=id,doi,title,display_name,cited_by_count,publication_year,open_access`;
  const json = await (await get(fetchImpl, url)).json();
  const works = json.results || [];
  const byTitle = new Map(publications.map((p) => [normTitle(p.title), p]));
  const matched = [];
  const unmatched = [];
  for (const w of works) {
    const title = w.display_name || w.title || "";
    const pub = byTitle.get(normTitle(title));
    const oaUrl = /^https?:/.test(w.open_access?.oa_url || "") ? w.open_access.oa_url : null;
    if (pub) matched.push({ pub, citations: w.cited_by_count ?? 0, doi: w.doi || null, oaUrl });
    else unmatched.push({ title, year: w.publication_year, doi: w.doi || null });
  }
  return { matched, unmatched };
}
