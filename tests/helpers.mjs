// Tiny builders for Notion-shaped objects used by the tests.
export const rt = (content, { bold = false, italic = false, href = null } = {}) => ({
  type: "text",
  plain_text: content,
  href,
  text: { content, link: href ? { url: href } : null },
  annotations: { bold, italic, strikethrough: false, underline: false, code: false, color: "default" },
});
export const title = (...parts) => ({ type: "title", title: parts.map((p) => (typeof p === "string" ? rt(p) : p)) });
export const text = (...parts) => ({ type: "rich_text", rich_text: parts.map((p) => (typeof p === "string" ? rt(p) : p)) });
export const select = (name) => ({ type: "select", select: name ? { name } : null });
export const num = (n) => ({ type: "number", number: n });
export const url = (u) => ({ type: "url", url: u });
export const check = (v = true) => ({ type: "checkbox", checkbox: v });
export const date = (d) => ({ type: "date", date: { start: d } });
export const multi = (...names) => ({ type: "multi_select", multi_select: names.map((name) => ({ name })) });
export const page = (properties, extra = {}) => ({ object: "page", id: extra.id || "page-" + Math.random().toString(36).slice(2), properties, archived: false, in_trash: false, ...extra });
export const block = (type, body = {}, extra = {}) => ({ object: "block", id: "b-" + Math.random().toString(36).slice(2), type, [type]: body, has_children: false, ...extra });
export const para = (...parts) => block("paragraph", { rich_text: parts.map((p) => (typeof p === "string" ? rt(p) : p)) });
export const heading = (t, level = 2) => block(`heading_${level}`, { rich_text: [rt(t)] });
export const row = (...cells) => block("table_row", { cells: cells.map((c) => [rt(c)]) });
export const table = (...rows) => block("table", { table_width: rows[0]?.table_row.cells.length, has_column_header: true }, { has_children: true, children: rows });
