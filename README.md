# elijahphifer.com

My personal site. The words and lists live in Notion, and GitHub Actions rebuilds the site every night (and whenever I push or press **Run workflow**). It looks like a mid-2000s website in a Windows 7 Aero window: a green hill by day, an aurora by night, and tabs that switch without reloading. It also has my CV at `/cv` and as a PDF, both built from the same Notion data.

## Where things come from

| On the site | Edit it in |
| --- | --- |
| Bio, links, positions, education, experience, awards, photo | Notion › Website › **Profile** |
| CV sections (research interests, education, research, teaching, industry, awards, talks, service, leadership, skills, references) | Notion › Website › **Profile**, one heading per section. Awards with **On CV** unticked stay off the CV |
| Papers on the CV | Notion › Website › **Publications**, rows with **Show on CV** ticked |
| News on the Home tab | Notion › Website › **News** |
| Papers | Notion › Website › **Publications** |
| Project cards and the Tandem channel text | Notion › Website › **Projects** |
| Events (talks, outreach) and posts. A tab appears only once it has something in it | Notion › Website › **Media** (Kind = event or talk shows under Events; post, video or podcast shows under Posts) |
| Substack posts and YouTube videos | Pulled from their feeds once the Substack address and YouTube channel ID are filled in on the Profile page |
| Citation counts, PDF and DOI links | OpenAlex (author A5130555930), added each night |
| GitHub stars on project cards | The project's **Repo** link |

A row shows up only when **Show on site** is ticked. **Order** puts rows first (1, 2, 3…); rows without a number follow, newest first.

If Notion can't be read, or comes back with no papers, the nightly run stops and the live site stays as it was.

## Light and dark

The site is light from 7 AM to 7 PM in the visitor's own time and dark the rest of the day. The Day/Night button switches it, and that choice lasts until the next 7 AM or 7 PM.

## The CV

`npm run cv` writes `cv/build/cv.tex` from the Notion data and compiles it with XeLaTeX into `public/assets/images/etc/Elijah_Phifer_CV.pdf`, using the Wilson Resume layout in `cv/structure.tex` and the Erewhon fonts in `cv/fonts/`. The nightly run installs TeX Live first (`scripts/install-latex.sh`, with the packages kept between runs). If that install fails, the site still publishes with an earlier PDF and the run shows a warning. Papers still under review show as "Phifer, E., et al." The `/cv` page is the same CV in HTML, styled to match the PDF.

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
- `src/components/` holds one file per section of the page; `public/assets/site/` holds the styles, scripts (tabs, theme, sounds) and CV fonts.
- The background is `src/components/Scene.astro` with two pictures in `public/assets/site/scene/`: `green-hills.webp` (a color-graded [Unsplash](https://unsplash.com/license) photo, photo-1634664125468-6583a2cda747 by Tali Despins) and `aurora.webp` (drawn for this site). The bubbles show only at night. To swap a picture, add it under a new name and change that name in `site.css`, so browsers don't keep showing the old one.
- Borrowed parts: icons from [KDE Oxygen](https://github.com/KDE/oxygen-icons) (LGPL 3, `public/assets/site/icons/COPYING.txt`), glass and button recipes adapted from [7.css](https://github.com/khang-nd/7.css) (MIT), and the [Selawik](https://github.com/microsoft/Selawik) font (OFL 1.1). Keep the license files and the credit in the page footer.
- `public/assets/vendor/` holds Font Awesome and Academicons, so the icons load with the site.
- `public/buzzer/` is Jingle Buzz, a buzzer game at `/buzzer`. It is plain HTML, CSS and JavaScript with no build step. The TV page runs the game and phones connect straight to it (WebRTC through [PeerJS](https://peerjs.com), whose free public server only introduces them). The prepared games are in `modes.js`, their word, song and partner lists in `packs.js`, and the 8-bit carols (all public domain) in `tunes.js`. The movie game's clues, trailers and jokes are in `movies.js`, the Christmas board with its gift list is in `board.js`, and Family Face-Off and the Christmas Wheel are in `shows.js` (the answer points are made up, not from a survey). `more.js` holds the bigger lists and the age, era, type and difficulty tags the song and movie filters use, and `guide.js` is every instruction shown on players' phones. Songs play through YouTube's own player. After editing any of these files, raise the `?v=` number in its `index.html`. Library and font licenses are in `public/buzzer/vendor/LICENSES.txt`.
- `public/jukebox/` is the Christmas jukebox at `/jukebox`, also plain files with no build step. The TV page plays YouTube videos and holds the queue and votes; phones connect to it the same way as Jingle Buzz. Edit the party playlist in `songs.js`, and the default welcome message and the per-guest limit at the top of `app.js`. The host can start from that list or from a YouTube playlist link. With a YouTube Data API key saved in the TV's browser, search keeps only music videos that look like single songs (`songsOnly` in `app.js`). The host can run everything from a controls tab in the same browser (a `BroadcastChannel`) or from a phone. The closing face-off, a bracket of the best-rated songs, is in `faceoff.js`, with its clip and voting times at the top. Karaoke night and the end-of-party recap are in `karaoke.js` (fair singer order, call-up, and applause made in the browser, so no sound file). `/jukebox/check.html` tests whether every song still plays. The default picture is `photo.jpg`; one the host uploads stays in the TV's browser and goes only to phones in that party. After editing, raise the `?v=` numbers in its `index.html`. `?broker=host:port` uses your own PeerJS server.
- `npm run cv` needs XeLaTeX (`texlive-xetex texlive-latex-extra texlive-pictures texlive-fonts-recommended lmodern` on Ubuntu).
- Old addresses (`/publications.html`, `/events.html`, `/showcase.html`, and paper links like `/#rose26-walking-packages`) still work.
