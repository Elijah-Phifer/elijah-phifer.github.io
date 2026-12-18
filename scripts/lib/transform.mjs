// Map Notion pages and blocks to the plain data the site templates use (src/data/site.json).

import { richToHtml, richToText, blocksToHtml } from "./richtext.mjs";

// ---- Property readers ------------------------------------------------------------------------
const P = (page, name) => page?.properties?.[name];

export const read = {
  text(page, name) {
    const p = P(page, name);
    if (!p) return "";
    if (p.type === "title") return richToText(p.title).trim();
    if (p.type === "rich_text") return richToText(p.rich_text).trim();
    if (p.type === "url") return p.url || "";
    if (p.type === "select") return p.select?.name || "";
    if (p.type === "number") return p.number == null ? "" : String(p.number);
    return "";
  },
  html(page, name) {
    const p = P(page, name);
    if (!p) return "";
    if (p.type === "title") return richToHtml(p.title).trim();
    if (p.type === "rich_text") return richToHtml(p.rich_text).trim();
    return "";
  },
  num(page, name) {
    const p = P(page, name);
    return p?.type === "number" && typeof p.number === "number" ? p.number : null;
  },
  select(page, name) {
    return P(page, name)?.select?.name || "";
  },
  multi(page, name) {
    return (P(page, name)?.multi_select || []).map((o) => o.name);
  },
  date(page, name) {
    return P(page, name)?.date?.start?.slice(0, 10) || "";
  },
  url(page, name) {
    const p = P(page, name);
    if (!p) return "";
    if (p.type === "url") return (p.url || "").trim();
    return read.text(page, name);
  },
  check(page, name) {
    return P(page, name)?.checkbox === true;
  },
  files(page, name) {
    return P(page, name)?.files || [];
  },
};

export const shown = (page) => read.check(page, "Show on site") && !page.archived && !page.in_trash;

export function slugify(s, max = 6) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .slice(0, max)
    .join("-");
}

export const normTitle = (s) =>
  (s || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** Order first (lower first, blanks last), then newest first. */
export function siteSort(items, dateKey = "date") {
  return [...items].sort((a, b) => {
    const ao = a.order ?? Infinity;
    const bo = b.order ?? Infinity;
    if (ao !== bo) return ao - bo;
    return String(b[dateKey] ?? "").localeCompare(String(a[dateKey] ?? ""));
  });
}

// ---- Databases -------------------------------------------------------------------------------

export function mapNews(page) {
  return {
    id: page.id,
    titleHtml: read.html(page, "Title"),
    date: read.date(page, "Date") || (page.created_time || "").slice(0, 10),
    tag: read.select(page, "Tag"),
    link: read.url(page, "Link"),
    featured: read.check(page, "Featured"),
    order: read.num(page, "Order"),
    image: null,
    bodyHtml: "",
  };
}

export function parseAuthors(raw, coauthors = {}, me = "Elijah Phifer") {
  return (raw || "")
    .split(/\s*[,;]\s*/)
    .filter(Boolean)
    .map((s) => {
      const corresponding = s.endsWith("#");
      const name = s.replace(/#$/, "").trim();
      return {
        name,
        corresponding,
        me: normTitle(name) === normTitle(me),
        url: coauthors[name] || null,
      };
    });
}

export function mapPublication(page, { coauthors = {}, me } = {}) {
  const title = read.text(page, "Title");
  const links = [];
  for (const [label, prop] of [
    ["PDF", "PDF"],
    ["Preprint", "Preprint"],
    ["DOI", "DOI"],
    ["Code", "Code"],
  ]) {
    let u = read.url(page, prop);
    if (!u) continue;
    if (prop === "DOI" && !/^https?:/i.test(u)) u = `https://doi.org/${u.replace(/^doi:\s*/i, "")}`;
    links.push({ label, url: u });
  }
  return {
    id: page.id,
    title,
    titleHtml: read.html(page, "Title"),
    slug: slugify(title),
    authors: parseAuthors(read.text(page, "Authors"), coauthors, me),
    venueHtml: read.html(page, "Venue"),
    venueDetailsHtml: read.html(page, "Venue details"),
    year: read.num(page, "Year") ?? (Number((page.created_time || "").slice(0, 4)) || null),
    status: read.select(page, "Status"),
    type: read.select(page, "Type"),
    award: read.text(page, "Award"),
    selected: read.check(page, "Selected"),
    citations: read.num(page, "Citations"),
    order: read.num(page, "Order"),
    links,
    abstractHtml: "",
  };
}

export function mapProject(page) {
  const name = read.text(page, "Name");
  return {
    id: page.id,
    slug: slugify(name, 4),
    name,
    summary: read.text(page, "Summary"),
    context: read.text(page, "Context"),
    year: read.text(page, "Year"),
    link: read.url(page, "Link"),
    linkLabel: read.text(page, "Link label"),
    repo: read.url(page, "Repo"),
    tags: read.multi(page, "Tags"),
    featured: read.check(page, "Featured"),
    order: read.num(page, "Order"),
    image: null,
    github: null,
  };
}

export function mapMedia(page) {
  const title = read.text(page, "Title");
  return {
    id: page.id,
    slug: slugify(title, 5),
    title,
    date: read.date(page, "Date") || (page.created_time || "").slice(0, 10),
    kind: read.select(page, "Kind"),
    where: read.text(page, "Where"),
    link: read.url(page, "Link"),
    postedBy: read.text(page, "Posted by"),
    order: read.num(page, "Order"),
    photos: [],
    bodyHtml: "",
  };
}

// ---- Profile page ----------------------------------------------------------------------------

const LOGOS = {
  lsu: "/assets/images/badges/tiger_logo.png",
  selu: "/assets/images/badges/lion_logo.png",
  southeastern: "/assets/images/badges/lion_logo.png",
  nrl: "/assets/images/badges/NRLlogo.png",
};

export function logoPath(v) {
  const k = (v || "").trim();
  if (!k) return null;
  if (/^(https?:|\/)/.test(k)) return k;
  return LOGOS[k.toLowerCase()] || null;
}

/** Split the Profile page's blocks into sections by their heading text. */
export function sections(blocks) {
  const out = {};
  let cur = "_intro";
  for (const b of blocks) {
    if (/^heading_[123]$/.test(b.type)) {
      cur = richToText(b[b.type].rich_text).trim().toLowerCase();
      out[cur] = [];
      continue;
    }
    (out[cur] ||= []).push(b);
  }
  return out;
}

/** First table in a section -> array of row objects keyed by the header row. */
export function tableRows(blocks = []) {
  const table = blocks.find((b) => b.type === "table");
  if (!table) return [];
  const rows = (table.children || []).filter((r) => r.type === "table_row");
  if (!rows.length) return [];
  const cellsText = (r) => r.table_row.cells.map((c) => richToText(c).trim());
  const cellsHtml = (r) => r.table_row.cells.map((c) => richToHtml(c).trim());
  const header = cellsText(rows[0]).map((h) => h.toLowerCase());
  return rows.slice(1).map((r) => {
    const t = cellsText(r);
    const h = cellsHtml(r);
    const o = {};
    header.forEach((k, i) => {
      o[k] = t[i] ?? "";
      o[`${k}Html`] = h[i] ?? "";
    });
    return o;
  }).filter((o) => header.some((k) => o[k]));
}

export async function mapProfile(blocks, media) {
  const s = sections(blocks);
  const details = Object.fromEntries(tableRows(s["details"]).map((r) => [r.field.toLowerCase(), r.value]));
  const d = (k) => (details[k] || "").trim();
  const bioBlocks = (s["bio"] || []).filter((b) => b.type !== "callout");

  const photoBlock = (s["photo"] || []).find((b) => b.type === "image");
  const cvBlock = (s["cv"] || []).find((b) => ["pdf", "file"].includes(b.type));

  const fileUrl = (b) => media?.saveBlock(b) ?? null;

  const profile = {
    name: d("name") || "Elijah Phifer",
    tagline: d("home tagline"),
    email: d("email"),
    scholar: d("google scholar"),
    github: d("github"),
    linkedin: d("linkedin"),
    orcid: d("orcid"),
    openalex: d("openalex"),
    substack: d("substack").replace(/\/+$/, ""),
    youtube: d("youtube channel id"),
    photoCaption: d("photo caption"),
    bioHtml: await blocksToHtml(bioBlocks, fileUrl),
    positions: tableRows(s["positions"]).map((r) => ({ name: r.position, logo: logoPath(r.logo) })),
    education: tableRows(s["education"]).map((r) => ({
      name: r.school,
      position: r.position,
      date: r.dates,
      logo: logoPath(r.logo),
    })),
    experience: tableRows(s["experience"]).map((r) => ({
      name: r.organization,
      position: r.role,
      date: r.dates,
      logo: logoPath(r.logo),
    })),
    awards: tableRows(s["awards"]).map((r) => ({ date: r.year, name: r.award })),
    coauthors: Object.fromEntries(
      tableRows(s["co-authors"]).filter((r) => r.name && /^https?:/.test(r.link)).map((r) => [r.name, r.link])
    ),
    photo: null,
    cv: null,
  };
  if (photoBlock && media) profile.photo = await media.saveBlock(photoBlock);
  if (cvBlock && media) profile.cv = await media.saveBlock(cvBlock, { name: "Elijah_Phifer_CV.pdf" });
  return profile;
}
