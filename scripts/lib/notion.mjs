// Minimal Notion API client (fetch-based, no SDK) used by the nightly build.
// Works with the data-source API (Notion-Version 2025-09-03) and falls back to the older
// database query endpoint if a workspace or token doesn't support it yet.

const API = "https://api.notion.com/v1";
const NEW_VERSION = "2025-09-03";
const OLD_VERSION = "2022-06-28";

export class NotionError extends Error {}

export function createClient(token, { fetchImpl = fetch, retries = 3 } = {}) {
  async function call(method, path, body, version = NEW_VERSION) {
    for (let attempt = 0; ; attempt++) {
      const res = await fetchImpl(API + path, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          "Notion-Version": version,
          "Content-Type": "application/json",
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (res.status === 429 || res.status >= 500) {
        if (attempt < retries) {
          const wait = Number(res.headers.get?.("retry-after")) || 2 ** attempt;
          await new Promise((r) => setTimeout(r, wait * 1000));
          continue;
        }
      }
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const err = new NotionError(`Notion ${method} ${path} failed (${res.status}): ${json.message || res.statusText}`);
        err.status = res.status;
        err.code = json.code;
        throw err;
      }
      return json;
    }
  }

  async function paginate(fn) {
    const all = [];
    let cursor;
    do {
      const page = await fn(cursor);
      all.push(...(page.results || []));
      cursor = page.has_more ? page.next_cursor : undefined;
    } while (cursor);
    return all;
  }

  /** All child blocks of a block/page, with nested children loaded for tables and lists. */
  async function children(blockId, { deep = true } = {}) {
    const blocks = await paginate((cursor) =>
      call("GET", `/blocks/${blockId}/children?page_size=100${cursor ? `&start_cursor=${cursor}` : ""}`)
    );
    if (deep) {
      for (const b of blocks) {
        const nestable = ["table", "bulleted_list_item", "numbered_list_item", "toggle", "column_list", "column"];
        if (b.has_children && nestable.includes(b.type)) b.children = await children(b.id, { deep });
      }
    }
    return blocks;
  }

  /** Every row of a database (the site filters on "Show on site" itself). */
  async function queryDatabase(databaseId) {
    let dataSourceId = null;
    try {
      const db = await call("GET", `/databases/${databaseId}`);
      dataSourceId = db.data_sources?.[0]?.id || null;
    } catch (e) {
      if (e.status === 401 || e.status === 403) throw e;
    }
    if (dataSourceId) {
      return paginate((cursor) =>
        call("POST", `/data_sources/${dataSourceId}/query`, { page_size: 100, ...(cursor ? { start_cursor: cursor } : {}) })
      );
    }
    return paginate((cursor) =>
      call("POST", `/databases/${databaseId}/query`, { page_size: 100, ...(cursor ? { start_cursor: cursor } : {}) }, OLD_VERSION)
    );
  }

  async function updatePage(pageId, properties) {
    return call("PATCH", `/pages/${pageId}`, { properties });
  }

  return { call, children, queryDatabase, updatePage };
}
