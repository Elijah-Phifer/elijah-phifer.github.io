# elijahphifer.com

My personal site. The words and lists live in Notion, and GitHub Actions rebuilds the site every night (and whenever I push or press **Run workflow**). The teach-pendant look from the old Jekyll site is kept as is.

## Where things come from

| On the site | Edit it in |
| --- | --- |
| Bio, links, positions, education, experience, awards, photo, CV | Notion › Website › **Profile** |
| News on the About screen | Notion › Website › **News** |
| Papers | Notion › Website › **Publications** |
| Project cards and the Tandem channel text | Notion › Website › **Projects** |
| Events (talks, outreach) and posts | Notion › Website › **Media** (Kind = event or talk shows under Events; post, video or podcast shows under Posts) |
| Substack posts and YouTube videos | Pulled from their feeds once the Substack address and YouTube channel ID are filled in on the Profile page |
| Citation counts, PDF and DOI links | OpenAlex (author A5130555930), added each night |
| GitHub stars on project cards | The project's **Repo** link |

A row shows up only when **Show on site** is ticked. **Order** puts rows first (1, 2, 3…); rows without a number follow, newest first.

If Notion can't be read, or comes back with no papers, the nightly run stops and the live site stays as it was.

## One-time setup

1. **Notion key.** At <https://www.notion.so/profile/integrations> create an internal integration called "Website build" with *Read content*. Add *Update content* too if you want citation counts written back into Notion; without it that step is skipped. Copy its key.
2. **Connect it to the page.** Open the Website page in Notion, then ••• › Connections › add "Website build".
3. **Repo secret.** In this repo: Settings › Secrets and variables › Actions › New repository secret, name `NOTION_TOKEN`, value = the key.
4. **Pages source.** Settings › Pages › Build and deployment › Source: **GitHub Actions**. (The custom domain stays elijahphifer.com.)

Until step 3 is done, builds use the snapshot saved in `src/data/site.json`.

## Publish from my phone (optional)

1. Create a fine-grained token at <https://github.com/settings/personal-access-tokens> for this repo only, with **Actions: Read and write**.
2. In the Shortcuts app, make a shortcut called "Publish site" with one **Get Contents of URL** action:
   - URL: `https://api.github.com/repos/Elijah-Phifer/elijah-phifer.github.io/actions/workflows/site.yml/dispatches`
   - Method: POST
   - Headers: `Authorization` = `Bearer <token>`, `Accept` = `application/vnd.github+json`
   - Request body (JSON): `ref` = `main`
3. Run it after editing Notion; the site updates in about two minutes.

## Working on the code

```sh
npm install
npm run sync      # pulls from Notion if NOTION_TOKEN is set, otherwise keeps the snapshot
npm run dev       # http://localhost:4321
npm test          # unit tests plus a full sync against a fake Notion workspace
npm run build     # static site in dist/
```

- `scripts/sync.mjs` reads Notion and the feeds and writes `src/data/site.json`. Notion images and files are downloaded into `public/media/` because Notion's own file links expire after an hour.
- `src/components/` holds one file per screen of the pendant; `public/assets/pendant/` holds the original styles, sounds and scripts.
- Old addresses (`/publications.html`, `/events.html`, `/showcase.html`, and paper links like `/#rose26-walking-packages`) still work.
