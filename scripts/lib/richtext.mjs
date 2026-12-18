// Turn Notion rich text and blocks into small, safe HTML strings for the site.

export function esc(s = "") {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function safeHref(href) {
  if (!href) return null;
  // Relative Notion links ("/abc123") point inside his workspace and mean nothing on the site.
  if (/^(https?:|mailto:)/i.test(href)) return href;
  return null;
}

/** Notion rich_text array -> HTML. */
export function richToHtml(rich = []) {
  return (rich || [])
    .map((t) => {
      let s = esc(t.plain_text ?? t.text?.content ?? "").replace(/\n/g, "<br>");
      const a = t.annotations || {};
      if (a.code) s = `<code>${s}</code>`;
      if (a.bold) s = `<strong>${s}</strong>`;
      if (a.italic) s = `<em>${s}</em>`;
      if (a.strikethrough) s = `<s>${s}</s>`;
      if (a.underline) s = `<u>${s}</u>`;
      const href = safeHref(t.href || t.text?.link?.url);
      if (href) s = `<a href="${esc(href)}" target="_blank" rel="noopener">${s}</a>`;
      return s;
    })
    .join("");
}

/** Notion rich_text array -> plain text. */
export function richToText(rich = []) {
  return (rich || []).map((t) => t.plain_text ?? t.text?.content ?? "").join("");
}

/**
 * Blocks (already fetched, with .children for tables/lists) -> HTML.
 * fileUrl(block) is called for image/pdf/file blocks and returns a site path (or null).
 */
export async function blocksToHtml(blocks = [], fileUrl = async () => null) {
  const out = [];
  let list = null; // "ul" | "ol"
  const closeList = () => {
    if (list) out.push(`</${list}>`);
    list = null;
  };
  for (const b of blocks) {
    const t = b.type;
    const data = b[t] || {};
    if (t === "bulleted_list_item" || t === "numbered_list_item") {
      const want = t === "bulleted_list_item" ? "ul" : "ol";
      if (list !== want) {
        closeList();
        out.push(`<${want}>`);
        list = want;
      }
      const inner = b.children?.length ? await blocksToHtml(b.children, fileUrl) : "";
      out.push(`<li>${richToHtml(data.rich_text)}${inner}</li>`);
      continue;
    }
    closeList();
    switch (t) {
      case "paragraph": {
        const h = richToHtml(data.rich_text);
        if (h.trim()) out.push(`<p>${h}</p>`);
        break;
      }
      case "heading_1":
      case "heading_2":
      case "heading_3":
        out.push(`<h4>${richToHtml(data.rich_text)}</h4>`);
        break;
      case "quote":
        out.push(`<blockquote>${richToHtml(data.rich_text)}</blockquote>`);
        break;
      case "image": {
        const src = await fileUrl(b);
        if (src) {
          const cap = richToText(data.caption);
          out.push(`<img class="post-img" loading="lazy" src="${esc(src)}" alt="${esc(cap)}">`);
        }
        break;
      }
      case "divider":
        out.push("<hr>");
        break;
      default:
        // Callouts are notes to himself in Notion; tables, embeds, etc. are not shown in body text.
        break;
    }
  }
  closeList();
  return out.join("\n");
}
