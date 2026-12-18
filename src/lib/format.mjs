// Small helpers shared by the page templates.

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function parts(iso) {
  const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?/.exec(iso || "");
  return m ? { y: +m[1], m: +m[2] - 1, d: m[3] ? +m[3] : null } : null;
}

/** "2026-11-11" -> "Nov 2026" */
export function monthYear(iso) {
  const p = parts(iso);
  return p ? `${MONTHS[p.m]} ${p.y}` : "";
}

/** "2026-11-11" -> "November 11, 2026" */
export function longDate(iso) {
  const p = parts(iso);
  if (!p) return "";
  return p.d ? `${MONTHS_LONG[p.m]} ${p.d}, ${p.y}` : `${MONTHS_LONG[p.m]} ${p.y}`;
}

export function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

export function stripHtml(s) {
  return String(s ?? "").replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"').trim();
}

/** The line under a paper's authors, built from its Status, Venue, Venue details and Year. */
export function venueLine(p) {
  const v = p.venueHtml ? `<i>${p.venueHtml}</i>` : "";
  const d = p.venueDetailsHtml || "";
  const y = p.year ? `, ${p.year}` : "";
  const yearInDetails = p.year && stripHtml(d).includes(String(p.year));
  const tail = d + (yearInDetails ? "" : y);
  let line;
  switch ((p.status || "").toLowerCase()) {
    case "accepted":
      line = v ? `Accepted at ${v}${tail}` : `<i>Accepted</i>${y}`;
      break;
    case "under review":
      line = v ? `Under review at ${v}${tail}` : `<i>Under review</i>${y}`;
      break;
    case "submitted":
      line = v ? `Submitted to ${v}${d}` : `<i>Submitted</i>${y}`;
      break;
    case "preprint":
      line = v ? `${v}${tail} (preprint)` : `Preprint${y}`;
      break;
    case "in preparation":
      line = `<i>In preparation</i>${v ? ` for ${v}` : ""}`;
      break;
    default: // Published, or left blank
      line = v ? `In ${v}${tail}` : y.slice(2);
  }
  if (p.award) line += ` <span class="badge badge-success">${esc(p.award)}</span>`;
  return line;
}

// Old addresses like /#rose26-walking-packages keep working: each paper also carries its old id.
const LEGACY = [
  ["the walking packages", "rose26-walking-packages"],
  ["are we welcome here", "rose26-are-we-welcome"],
  ["from manuals to conversational ai", "cain27-manuals-to-ai"],
  ["paistudio", "cain27-pairstudio"],
  ["pairstudio", "cain27-pairstudio"],
  ["we d love your help", "chase27-newcomers"],
  ["testing character evolution models", "paleobio-rjmcmc"],
  ["enlightden", "ccsc25-enlightden"],
];
export function legacyId(title) {
  const t = String(title || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const hit = LEGACY.find(([k]) => t.startsWith(k));
  return hit ? hit[1] : null;
}

/** Papers grouped by year, newest year first. Inside a year: Order, then published before under review. */
export function byYear(pubs) {
  const groups = new Map();
  for (const p of pubs) {
    const y = p.year || "Other";
    if (!groups.has(y)) groups.set(y, []);
    groups.get(y).push(p);
  }
  const rank = (p) => STATUS_RANK[(p.status || "").toLowerCase()] ?? 2;
  for (const items of groups.values()) {
    items.sort((a, b) => {
      const ao = a.order ?? Infinity, bo = b.order ?? Infinity;
      if (ao !== bo) return ao - bo;
      return rank(a) - rank(b);
    });
  }
  return [...groups.entries()].sort((a, b) => (Number(b[0]) || 0) - (Number(a[0]) || 0));
}
const STATUS_RANK = { published: 0, "": 0, accepted: 1, "under review": 2, submitted: 3, preprint: 4, "in preparation": 5 };

export function brandIcon(where) {
  const w = String(where || "").toLowerCase();
  if (w.includes("linkedin")) return "fab fa-linkedin";
  if (w.includes("youtube")) return "fab fa-youtube";
  if (w.includes("substack")) return "fas fa-bookmark";
  if (w.includes("instagram")) return "fab fa-instagram";
  if (w.includes("tiktok")) return "fab fa-tiktok";
  if (w.includes("github")) return "fab fa-github";
  return "fas fa-bullhorn";
}

export function fmtCount(n) {
  if (n == null) return "";
  return n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k` : String(n);
}
