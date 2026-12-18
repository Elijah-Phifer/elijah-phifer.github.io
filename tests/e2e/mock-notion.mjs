// Preloaded with --import: replaces fetch with a fake Notion workspace shaped like the real
// Website page, so the full sync can be run without a network or a key.
import { rt, title, text, select, num, url, check, date, multi, page, heading, para, table, row, block } from "../helpers.mjs";

const SITE = "43a10712873281ec95c5ed3230ddba86";
const photo = block("image", { type: "file", file: { url: "https://prod-files-secure.s3.us-west-2.amazonaws.com/x/photo.jpeg?X-Amz=1" }, caption: [] });
const cv = block("pdf", { type: "file", file: { url: "https://prod-files-secure.s3.us-west-2.amazonaws.com/x/cv.pdf?X-Amz=1" }, caption: [] });
const tables = {};
const t = (...rows) => {
  const b = table(...rows);
  tables[b.id] = b.children;
  delete b.children;
  return b;
};
const profileBlocks = [
  block("callout", { rich_text: [rt("How to edit")] }),
  heading("Bio"),
  para("I'm a PhD student at ", rt("LSU", { href: "https://www.lsu.edu" }), "."),
  heading("Details"),
  t(row("Field", "Value"), row("Name", "Elijah Phifer"), row("Home tagline", "PhD student · HRI"), row("Email", "e@example.org"), row("OpenAlex", "A5130555930")),
  heading("Positions"),
  t(row("Position", "Logo"), row("Research Assistant", "LSU")),
  heading("Education"),
  t(row("School", "Position", "Dates", "Logo"), row("LSU", "PhD", "2025 - present", "LSU")),
  heading("Experience"),
  t(row("Organization", "Role", "Dates", "Logo"), row("NRL", "Intern", "2024 - present", "NRL")),
  heading("Awards"),
  t(row("Year", "Award"), row("2026", "Best Paper")),
  heading("Co-authors"),
  t(row("Name", "Link"), row("Felipe Fronchetti", "https://example.org/ff")),
  heading("Photo"),
  photo,
  heading("CV"),
  cv,
];

const rows = {
  News: [
    page({ Title: title("Started my PhD"), Date: date("2025-08-25"), Tag: select("career"), Featured: check(), "Show on site": check() }),
    page({ Title: title("Hidden item"), Date: date("2026-01-01"), "Show on site": check(false) }),
  ],
  Publications: [
    page({ Title: title("The Walking Packages: A Survival Analysis of ROS Repositories"), Authors: text("Juliana Freitas, Elijah Phifer, Felipe Fronchetti"), Venue: text("RoSE '26"), Year: num(2026), Status: select("Published"), Award: text("Best Paper Award"), "Show on site": check() }, { id: "pub-walking" }),
    page({ Title: title("A paper under review"), Authors: text("Elijah Phifer"), Year: num(2026), Status: select("Under review"), "Show on site": check() }, { id: "pub-review" }),
  ],
  Projects: [page({ Name: title("Tandem"), Summary: text("Robot programming with an AI partner."), Tags: multi("robotics"), Order: num(1), Featured: check(), "Show on site": check() })],
  Media: [
    page({ Title: title("STEM Day"), Date: date("2026-11-11"), Kind: select("post"), Where: text("LinkedIn"), Link: url("https://www.linkedin.com/feed/update/1"), Photos: { type: "files", files: [{ type: "file", name: "stem.jpg", file: { url: "https://prod-files-secure.s3.us-west-2.amazonaws.com/x/stem.jpg?X-Amz=1" } }] }, "Show on site": check() }),
    page({ Title: title("Talk at a conference"), Date: date("2026-06-02"), Kind: select("talk"), Where: text("Vienna"), "Show on site": check() }),
  ],
};
const DB = { News: "db-news", Publications: "db-pubs", Projects: "db-projects", Media: "db-media" };
const bodies = { "pub-walking": [heading("Abstract"), para("We study ROS packages.")] };
export const calls = [];

const json = (body, status = 200) => ({ ok: status < 400, status, statusText: "", headers: new Headers({ "content-type": "application/json" }), json: async () => body, text: async () => JSON.stringify(body) });
const bytes = (type) => ({ ok: true, status: 200, headers: new Headers({ "content-type": type }), arrayBuffer: async () => new TextEncoder().encode("fake").buffer });

globalThis.fetch = async (input, init = {}) => {
  const u = new URL(String(input));
  const method = init.method || "GET";
  calls.push(`${method} ${u.host}${u.pathname}`);
  if (process.env.MOCK_NOTION_DOWN && u.host === "api.notion.com") return json({ message: "Service unavailable" }, 401);
  if (u.host === "api.notion.com") {
    const p = u.pathname.replace(/^\/v1/, "");
    let m;
    if (p === `/blocks/${SITE}/children`) {
      return json({
        results: [
          ...Object.entries(DB).map(([name, id]) => block("child_database", { title: name }, { id })),
          block("child_page", { title: "Profile" }, { id: "profile" }),
        ],
        has_more: false,
      });
    }
    if (p === "/blocks/profile/children") return json({ results: profileBlocks, has_more: false });
    if ((m = /^\/blocks\/([^/]+)\/children$/.exec(p))) return json({ results: tables[m[1]] || bodies[m[1]] || [], has_more: false });
    if ((m = /^\/databases\/([^/]+)$/.exec(p))) return json({ data_sources: [{ id: `ds-${m[1]}` }] });
    if ((m = /^\/data_sources\/ds-([^/]+)\/query$/.exec(p))) {
      const name = Object.keys(DB).find((k) => DB[k] === m[1]);
      return json({ results: rows[name], has_more: false });
    }
    if (method === "PATCH" && p.startsWith("/pages/")) return json({ object: "page" });
    return json({ message: `unexpected ${p}` }, 404);
  }
  if (u.host.endsWith("amazonaws.com")) return bytes(u.pathname.endsWith(".pdf") ? "application/pdf" : "image/jpeg");
  if (u.host === "api.openalex.org") {
    return json({ results: [{ display_name: "The Walking Packages: A Survival Analysis of ROS Repositories", cited_by_count: 1, doi: "https://doi.org/10.13140/rg.2.2.30054.18249", publication_year: 2026, open_access: { oa_url: "https://ceur-ws.org/Vol-4243/paper2.pdf" } }] });
  }
  return json({ message: "no network in tests" }, 503);
};

