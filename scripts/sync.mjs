#!/usr/bin/env node
// Nightly content sync: Notion (+ outside feeds) -> src/data/site.json and public/media/.
//
//   NOTION_TOKEN       Notion integration key (GitHub repo secret). Without it, the build keeps
//                      the content already in src/data/site.json and only refreshes the feeds.
//   NOTION_SITE_PAGE   Id of the "Website" page in Notion (default below).
//   GITHUB_TOKEN       Optional, raises the GitHub API limit for project stats.
//   ALLOW_EMPTY=1      Publish even if Notion returns no papers (normally a sign something broke).
//
// If Notion can't be read, this exits with an error so the workflow stops and the live site stays.

import { readFile, writeFile, readdir, rm, appendFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { createClient } from "./lib/notion.mjs";
import { createMediaStore } from "./lib/media.mjs";
import { blocksToHtml, richToText } from "./lib/richtext.mjs";
import { mapNews, mapPublication, mapProject, mapMedia, mapProfile, shown, onCv, siteSort } from "./lib/transform.mjs";
import * as feeds from "./lib/feeds.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA = path.join(root, "src/data/site.json");
const MEDIA_DIR = path.join(root, "public/media");
const SITE_PAGE = process.env.NOTION_SITE_PAGE || "43a10712873281ec95c5ed3230ddba86";
const ME = "Elijah Phifer";

const log = { info: (...a) => console.log(...a), warn: (...a) => console.warn("WARNING:", ...a) };
const summary = [];

async function fromNotion(token) {
  const notion = createClient(token);
  const media = createMediaStore({ dir: MEDIA_DIR, log });

  log.info("Reading the Website page in Notion…");
  const top = await notion.children(SITE_PAGE, { deep: false });
  const find = (type, title) =>
    top.find((b) => b.type === type && (b[type]?.title || "").trim().toLowerCase() === title.toLowerCase());
  const dbs = {};
  for (const name of ["News", "Publications", "Projects", "Media"]) {
    const b = find("child_database", name);
    if (!b) throw new Error(`The "${name}" database is missing from the Website page (keep its name as is).`);
    dbs[name] = b.id;
  }
  const profilePage = find("child_page", "Profile");
  if (!profilePage) throw new Error('The "Profile" page is missing from the Website page.');

  log.info("Profile…");
  const profile = await mapProfile(await notion.children(profilePage.id), media);

  const body = async (id) => blocksToHtml(await notion.children(id), (b) => media.saveBlock(b));
  const all = {};
  const rows = async (name) => {
    all[name] = await notion.queryDatabase(dbs[name]);
    const visible = all[name].filter(shown);
    log.info(`${name}: ${visible.length} shown of ${all[name].length}`);
    return visible;
  };

  const news = [];
  for (const p of await rows("News")) {
    const n = mapNews(p);
    const img = p.properties?.Image?.files?.[0];
    if (img) n.image = await media.save(img);
    n.bodyHtml = await body(p.id);
    news.push(n);
  }

  const publications = [];
  for (const p of await rows("Publications")) {
    const pub = mapPublication(p, { coauthors: profile.coauthors, me: ME });
    pub.abstractHtml = await body(p.id);
    publications.push(pub);
  }

  // The CV lists papers with "Show on CV" ticked, which can include posters that aren't on the site.
  const cvPublications = all.Publications.filter(onCv).map((p) => {
    const onSite = publications.find((x) => x.id === p.id);
    return onSite || mapPublication(p, { coauthors: profile.coauthors, me: ME });
  });
  log.info(`CV: ${cvPublications.length} papers and posters`);

  const projects = [];
  for (const p of await rows("Projects")) {
    const pr = mapProject(p);
    const img = p.properties?.Image?.files?.[0];
    if (img) pr.image = await media.save(img);
    projects.push(pr);
  }

  const mediaItems = [];
  for (const p of await rows("Media")) {
    const m = mapMedia(p);
    for (const f of p.properties?.Photos?.files || []) {
      const src = await media.save(f);
      if (src) m.photos.push({ src, caption: f.name && !/\.(jpe?g|png|gif|webp|heic)$/i.test(f.name) ? f.name : "" });
    }
    m.bodyHtml = await body(p.id);
    mediaItems.push(m);
  }

  if (!process.env.ALLOW_EMPTY) {
    if (!publications.length) throw new Error("Notion returned no papers with Show on site ticked; not publishing (set ALLOW_EMPTY=1 to override).");
    if (!profile.bioHtml) throw new Error("The Profile page has no Bio text; not publishing.");
  }

  // Remove downloaded files that nothing uses any more.
  if (existsSync(MEDIA_DIR)) {
    for (const f of await readdir(MEDIA_DIR)) if (!media.used.has(f)) await rm(path.join(MEDIA_DIR, f));
  }

  return {
    source: "notion",
    profile,
    news: siteSort(news),
    publications: siteSort(publications, "year"),
    projects: siteSort(projects),
    media: siteSort(mediaItems),
    cv: { publications: cvPublications },
    _notion: notion,
  };
}

async function addFeeds(site, notion) {
  const p = site.profile;
  site.feeds = { substack: [], youtube: [] };
  const ghToken = process.env.GITHUB_TOKEN;

  if (p.substack) {
    try {
      site.feeds.substack = await feeds.substack(p.substack);
      log.info(`Substack: ${site.feeds.substack.length} posts`);
    } catch (e) {
      log.warn(`Substack feed skipped: ${e.message}`);
    }
  }
  if (p.youtube) {
    try {
      site.feeds.youtube = await feeds.youtube(p.youtube);
      log.info(`YouTube: ${site.feeds.youtube.length} videos`);
    } catch (e) {
      log.warn(`YouTube feed skipped: ${e.message}`);
    }
  }
  for (const pr of site.projects) {
    if (!pr.repo) continue;
    try {
      pr.github = await feeds.githubRepo(pr.repo, { token: ghToken });
    } catch (e) {
      log.warn(`GitHub stats for ${pr.name} skipped: ${e.message}`);
    }
  }
  if (p.openalex) {
    try {
      const { matched, unmatched } = await feeds.openAlex(p.openalex, site.publications);
      for (const { pub, citations, doi, oaUrl } of matched) {
        if (notion && pub.citations !== citations) {
          try {
            await notion.updatePage(pub.id, { Citations: { number: citations } });
          } catch (e) {
            log.warn(`Couldn't save the citation count to Notion for "${pub.title}": ${e.message}`);
          }
        }
        pub.citations = citations;
        if (oaUrl && !pub.links.some((l) => l.label === "PDF")) pub.links.unshift({ label: "PDF", url: oaUrl });
        if (doi && !pub.links.some((l) => l.label === "DOI")) pub.links.push({ label: "DOI", url: doi });
      }
      log.info(`OpenAlex: ${matched.length} papers matched`);
      if (unmatched.length) {
        summary.push("### Papers on OpenAlex that aren't on the site", ...unmatched.map((w) => `- ${w.title} (${w.year ?? "?"})`));
      }
    } catch (e) {
      log.warn(`OpenAlex skipped: ${e.message}`);
    }
  }
}

async function main() {
  const token = process.env.NOTION_TOKEN;
  const seed = JSON.parse(await readFile(DATA, "utf8"));
  let site;
  let notion = null;
  if (token) {
    site = await fromNotion(token);
    notion = site._notion;
    delete site._notion;
  } else {
    log.warn("NOTION_TOKEN isn't set, so the site uses the content already saved in src/data/site.json.");
    site = { ...seed, source: seed.source || "snapshot" };
    summary.push("Notion isn't connected yet (no NOTION_TOKEN secret), so this build used the saved snapshot.");
  }
  await addFeeds(site, notion);
  site.generatedAt = new Date().toISOString();

  const ordered = {
    generatedAt: site.generatedAt,
    source: site.source,
    profile: site.profile,
    news: site.news,
    publications: site.publications,
    projects: site.projects,
    media: site.media,
    feeds: site.feeds,
    cv: site.cv || { publications: site.publications },
  };
  await writeFile(DATA, JSON.stringify(ordered, null, 2) + "\n");
  log.info(`Wrote ${path.relative(root, DATA)}`);

  if (process.env.GITHUB_STEP_SUMMARY) {
    const counts = `**Site content:** ${site.publications.length} papers · ${site.news.length} news · ${site.projects.length} projects · ${site.media.length} media items (source: ${site.source})`;
    await appendFile(process.env.GITHUB_STEP_SUMMARY, [counts, "", ...summary, ""].join("\n"));
  }
}

main().catch((e) => {
  console.error(`\nSync failed: ${e.message}`);
  console.error("The live site was left as it is.");
  process.exit(1);
});
