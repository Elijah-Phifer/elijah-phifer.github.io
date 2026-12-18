// The CV, built from the same Notion data as the site.
// buildCv(site) returns plain sections of small HTML strings. The /cv page renders them as HTML,
// and scripts/cv.mjs turns the same sections into LaTeX for the PDF, so both always say the same.

import { esc, stripHtml } from "./format.mjs";
import { siteSort } from "../../scripts/lib/transform.mjs";

// ---- Names ----------------------------------------------------------------------------------

/** "Elijah Phifer" -> "Phifer, E."; "April M. Wright" -> "Wright, A. M."; "K. Languirand" -> "Languirand, K." */
export function cvName(name) {
  const n = String(name || "").replace(/#$/, "").trim();
  if (!n || /^et al\.?$/i.test(n)) return "et al.";
  const parts = n.split(/\s+/);
  if (parts.length === 1) return n;
  const last = parts.pop();
  const initials = parts.map((p) => p.split("-").map((x) => `${x[0].toUpperCase()}.`).join("-")).join(" ");
  return `${last}, ${initials}`;
}

/** Author list in the CV's style: "Freitas, J., <b>Phifer, E.</b>, &amp; Fronchetti, F." */
export function cvAuthors(authors = []) {
  const names = authors.map((a) => {
    const s = esc(cvName(a.name));
    return a.me ? `<strong>${s}</strong>` : s;
  });
  if (names.length <= 1) return names.join("");
  const etal = names[names.length - 1] === "et al.";
  if (etal) return names.join(", ");
  return `${names.slice(0, -1).join(", ")}, &amp; ${names[names.length - 1]}`;
}

const endsSentence = (html) => /[.?!]$/.test(stripHtml(html));
const dot = (html) => (html && !endsSentence(html) ? `${html}.` : html);
const bare = (u) => u.replace(/^https?:\/\//, "").replace(/\/$/, "");

/** The part after the title: where it appeared, or where it stands. */
export function cvVenue(p) {
  const v = p.venueHtml ? `<em>${p.venueHtml}</em>` : "";
  const d = p.venueDetailsHtml || "";
  const yearInDetails = p.year && stripHtml(d).includes(String(p.year));
  const tail = d + (p.year && !yearInDetails ? `, ${p.year}` : "");
  const status = (p.status || "").toLowerCase();
  const preprint = p.links?.find((l) => l.label === "Preprint");
  let s;
  if ((p.type || "").toLowerCase() === "poster") s = v ? `${v}${tail}.` : `<em>Poster</em>${tail}.`;
  else if (status === "under review") s = v ? `${v} (under review).` : `<em>Under review</em>${p.year ? `, ${p.year}` : ""}.`;
  else if (status === "submitted") s = v ? `Submitted to ${v}${d}.` : `<em>Submitted</em>.`;
  else if (status === "accepted") s = v ? `Accepted at ${v}${tail}.` : `<em>Accepted</em>${p.year ? `, ${p.year}` : ""}.`;
  else if (status === "preprint") s = `${v ? `${v}${tail} ` : ""}<em>Preprint</em>${!v && p.year ? `, ${p.year}` : ""}.`;
  else s = v ? `In ${v}${tail}.` : p.year ? `${p.year}.` : "";
  if (preprint && ["submitted", "under review", "preprint"].includes(status)) {
    s += ` Preprint: <a href="${esc(preprint.url)}">${esc(bare(preprint.url))}</a>`;
  }
  if (p.award) s += ` <span class="cv-award">(${esc(p.award)})</span>`;
  return s;
}

export function cvPublication(p) {
  return [dot(cvAuthors(p.authors)), dot(p.titleHtml || esc(p.title)), cvVenue(p)].filter(Boolean).join(" ");
}

// ---- Publication groups -----------------------------------------------------------------------

const TYPE_GROUPS = [
  ["Journal Articles", ["journal"]],
  ["Conference Papers", ["full", "conference"]],
  ["Peer-Reviewed Workshop Papers", ["workshop", "short"]],
];

export function groupPublications(pubs = []) {
  const groups = new Map();
  const add = (title, p) => {
    if (!groups.has(title)) groups.set(title, []);
    groups.get(title).push(p);
  };
  for (const p of pubs) {
    const status = (p.status || "").toLowerCase();
    const type = (p.type || "").toLowerCase();
    if (status === "in preparation") continue;
    if (type === "poster") add("Posters", p);
    else if (status === "under review" || status === "submitted") add("Under Review", p);
    else if (status === "preprint") add("Preprints", p);
    else add(TYPE_GROUPS.find(([, t]) => t.includes(type))?.[0] || "Other Publications", p);
  }
  const order = [...TYPE_GROUPS.map(([t]) => t), "Other Publications", "Under Review", "Preprints", "Posters"];
  let n = 0;
  return order
    .filter((t) => groups.has(t))
    .map((title) => {
      const numbered = title !== "Posters";
      const items = siteSort(groups.get(title), "year").map((p) => ({
        id: p.id,
        number: numbered ? ++n : null,
        html: cvPublication(p),
      }));
      return { title, numbered, items };
    });
}

// ---- Whole CV ---------------------------------------------------------------------------------

/** "PhD, Computer Science" -> ["PhD", "Computer Science"] */
function splitDegree(deg = "") {
  const i = deg.indexOf(",");
  return i < 0 ? [deg.trim(), ""] : [deg.slice(0, i).trim(), deg.slice(i + 1).trim()];
}

export function buildCv(site) {
  const p = site.profile || {};
  const pubs = site.cv?.publications || site.publications || [];
  const website = p.website || "";
  const linkedin = p.linkedin ? `linkedin.com/in/${p.linkedin.replace(/^.*linkedin\.com\/in\//, "").replace(/\/$/, "")}` : "";

  const contact = {
    left: [
      p.email && { label: "Email", text: p.email, href: `mailto:${p.email}` },
      website && { label: "Website", text: website, href: `https://${website}/` },
    ].filter(Boolean),
    right: [
      p.location && { label: "Location", text: p.location },
      linkedin && { label: "LinkedIn", text: linkedin, href: `https://www.${linkedin}/` },
    ].filter(Boolean),
  };

  const sections = [];
  const push = (title, kind, data) => {
    const empty = Array.isArray(data) ? !data.length : !data;
    if (!empty) sections.push({ title, kind, data });
  };

  push(
    "Education",
    "education",
    (p.education || []).map((e) => {
      const [deg, field] = splitDegree(e.degree || e.position || "");
      return {
        date: e.date,
        lines: [`${esc(deg)}; ${esc(e.name)}`, field && esc(field), ...(e.details || [])].filter(Boolean),
      };
    })
  );
  push("Research Interests", "paragraph", p.interestsHtml);
  push("Publications", "publications", groupPublications(pubs));
  push(
    "Awards and Honors",
    "awards",
    (p.awards || []).filter((a) => a.onCv !== false).map((a) => ({ date: a.date, html: dot(esc(a.name)) }))
  );
  const entries = (rows) =>
    (rows || []).map((r) => ({
      head: `${esc(r.date)}: ${r.titleHtml || esc(r.title)}`,
      placeHtml: r.placeHtml || esc(r.place),
      details: r.details || [],
    }));
  push("Research Experience", "entries", entries(p.research));
  push("Teaching and Mentoring", "entries", entries(p.teaching));
  push("Industry Experience", "inline-entries", entries(p.industry));
  const lines = (rows, sep = ",") =>
    (rows || []).map((r) => `<strong>${esc(r.label)}${sep === ":" ? ":" : ""}</strong>${sep === ":" ? " " : ", "}${r.detailsHtml}`);
  push("Talks and Presentations", "lines", lines(p.talks));
  push("Service and Outreach", "lines", lines(p.service));
  push("Leadership and Memberships", "lines", lines(p.leadership));
  push(
    "Selected Projects",
    "lines",
    (site.projects || []).map((pr) => {
      const meta = [pr.context, pr.year].filter(Boolean).join(", ");
      let s = `<strong>${esc(pr.name)}</strong>${meta ? ` (${esc(meta)})` : ""}.`;
      if (pr.summary) s += ` ${esc(dot(pr.summary))}`;
      if (pr.link) s += ` <a href="${esc(pr.link)}">${esc(bare(pr.link))}</a>`;
      return s;
    })
  );
  push("Skills", "lines", lines(p.skills, ":"));
  push("References", "paragraph", p.referencesHtml);

  return { name: p.cvName || p.name || "", contact, sections };
}
