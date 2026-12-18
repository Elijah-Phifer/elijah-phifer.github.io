# elijahphifer.com

My personal site. The words and lists live in Notion, and GitHub Actions rebuilds the site every night (and whenever I push or press **Run workflow**). It's one page with a day sky in light mode and the night sky in dark mode, plus my CV at `/cv` and as a PDF, both built from the same Notion data.

## Where things come from

| On the site | Edit it in |
| --- | --- |
| Bio, links, positions, education, experience, awards, photo | Notion › Website › **Profile** |
| CV sections (research interests, education, research, teaching, industry, awards, talks, service, leadership, skills, references) | Notion › Website › **Profile**, one heading per section. Awards with **On CV** unticked stay off the CV |
| Papers on the CV | Notion › Website › **Publications**, rows with **Show on CV** ticked |
| News on the About screen | Notion › Website › **News** |
| Papers | Notion › Website › **Publications** |
| Project cards and the Tandem channel text | Notion › Website › **Projects** |
| Events (talks, outreach) and posts | Notion › Website › **Media** (Kind = event or talk shows under Events; post, video or podcast shows under Posts) |
| Substack posts and YouTube videos | Pulled from their feeds once the Substack address and YouTube channel ID are filled in on the Profile page |
| Citation counts, PDF and DOI links | OpenAlex (author A5130555930), added each night |
| GitHub stars on project cards | The project's **Repo** link |

A row shows up only when **Show on site** is ticked. **Order** puts rows first (1, 2, 3…); rows without a number follow, newest first.

If Notion can't be read, or comes back with no papers, the nightly run stops and the live site stays as it was.

## Light and dark

The site is light from 7 AM to 7 PM in the visitor's own time and dark the rest of the day. The sun/moon button switches it, and that choice lasts until the next 7 AM or 7 PM.

## The CV

`npm run cv` writes `cv/build/cv.tex` from the Notion data and compiles it with XeLaTeX into `public/assets/images/etc/Elijah_Phifer_CV.pdf`, using the Wilson Resume layout in `cv/structure.tex` and the Erewhon fonts in `cv/fonts/`. The nightly run installs TeX Live first, so the PDF always matches the site. Papers still under review show as "Phifer, E., et al." The `/cv` page is the same CV in HTML, styled to match the PDF.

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
npm run cv        # builds the CV PDF (needs XeLaTeX)
npm test          # unit tests plus a full sync against a fake Notion workspace
npm run build     # static site in dist/
```

- `scripts/sync.mjs` reads Notion and the feeds and writes `src/data/site.json`. Notion images and files are downloaded into `public/media/` because Notion's own file links expire after an hour.
- `src/components/` holds one file per section of the page; `public/assets/site/` holds the styles, scripts (theme, sounds, boot screen) and CV fonts.
- The sky is a photo collage built in `src/components/Scene.astro`, with its layout and motion in `site.css`. The photos in `public/assets/site/scene/` are free [Unsplash](https://unsplash.com/license) photos (no credit needed): `day.webp` (photo-1678989400539-51724d43b9ac), `night.webp` (photo-1465101046530-73398c7f28ca), monstera leaves (photo-1617173944883-6ffbd35d584d, photo-1657628397617-5b2352d6a881), blue morpho butterflies (photo-1557912407-eb2900cf49e8, photo-1559529606-f8a35ed84683), a glass sphere (photo-1791004403612-4e33306d4a26), daisies (photo-1717614598079-baeb44e09063), water behind the footer (photo-1601142754133-ae7aa279c3d5) and bubbles behind the boot screen (photo-1791739566503-344839ac3e33). The leaves, butterflies, sphere and daisies were cut out of their backgrounds. To swap a photo, replace the `.webp` file with the same name.
- `public/assets/vendor/` holds Font Awesome and Academicons, so the icons load with the site.
- `npm run cv` needs XeLaTeX (`texlive-xetex texlive-latex-extra texlive-pictures texlive-fonts-recommended lmodern` on Ubuntu).
- Old addresses (`/publications.html`, `/events.html`, `/showcase.html`, and paper links like `/#rose26-walking-packages`) still work.
