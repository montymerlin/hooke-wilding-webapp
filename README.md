# Hooke Wilding Webapp (Hooke Farm Wilding Portal)

An **offline, interactive guide** to Hooke Farm’s wilding features — built from the WW24 info boards — plus a field guide to the plants and animals that share the farm and its surrounding countryside.

[![The Explore page: a hand-painted map of Hooke Farm with a numbered pin for each wilding feature](screenshots/explore.jpg)](https://hooke.farm/)

| A wilding feature | The field guide | The farm gallery |
|---|---|---|
| ![The Toad Pond feature page, with photographs, its story and seasonal notes](screenshots/feature-toad-pond.jpg) | ![The field guide home page, with species around now and browsing by group](screenshots/field-guide.jpg) | ![The gallery, a grid of photographs of meadows, insects and the farm](screenshots/gallery.jpg) |

## Live site and deployment

The public site is **[hooke.farm](https://hooke.farm/)**. `www.hooke.farm` permanently redirects to that address (HTTP 308). The original [Vercel address](https://hooke-farm.vercel.app/) also remains available.

- **Source:** [montymerlin/hooke-wilding-webapp](https://github.com/montymerlin/hooke-wilding-webapp), production branch `main`.
- **Hosting:** Vercel project `hooke-farm`, in the Merlin team (`merlin-c518`). [Project dashboard](https://vercel.com/merlin-c518/hooke-farm) · [Domain settings](https://vercel.com/merlin-c518/hooke-farm/settings/domains).
- **Deployment:** Vercel imports the GitHub repository. Pushing to `main` automatically deploys production; a local commit alone does not publish. Other branches can be used for preview deployments before merging to `main`.
- **Build settings:** application preset **Other**, root directory `./`, no build or install command and no output-directory override. This is a static site; no runtime secrets are required.
- **Domain:** registered through Vercel on 22 November 2026, with auto-renew enabled at purchase. Vercel manages DNS and HTTPS certificates. Manage registration and renewal in the Merlin team's Domains area.

After a push, check that the dashboard's Production Deployment is Ready and its Source commit matches the intended GitHub commit, then check the affected page at `https://hooke.farm/`. The GitHub Pages address is a legacy deployment, not the canonical public address. Use exact filename casing for assets: Vercel paths are case-sensitive even when the local filesystem is not.

Domain HTTPS, the `www` redirect and automatic deployment from `main` were verified on 22 November 2026. Editing content through the site's local Admin mode still does not publish to GitHub or Vercel; see below.

## What’s in here

- **Explore map + feature boards**: `index.html` + `app.js`
  - Hover or keyboard-focus a map pin for a photograph and short introduction. Previews remain readable under the pointer, follow the map while scrolling and dismiss with Escape. Features without a separate photograph use their original field board.
  - Click map pins or cards to open a feature.
  - Search and tag filters sit in the Wilding features header above the full-width card grid.
  - The farm map opens full screen with pins, zoom and tour controls. Portrait screens open on a pannable view, with Fit map available to show the whole painting.
  - “Tour” mode steps through pinned features.
  - Opening or reloading Explore directly plays a full-window meadow entrance. Internal navigation, feature links and reduced motion open straight on the map. “Replay meadow entrance” and `?entrance=replay` also work with reduced motion, showing a still meadow that visitors can dismiss.
  - Feature readers support enlargement, the original board and transcript, seasonal notes and photos. Link directly to a feature with `?feature=the-bat-egg`. Browser Back returns to Explore.
  - The Bat Egg, Standing Stones, Our Sweet Track and Public Bridleway have “Look closer” photo studies with dated comparisons. Each feature’s captions, date sources and pairings live in its own study file under `data/`. The first three Standing Stones photos come from the original farm board.
- **Field guide**: `field-guide.html` + `field-guide.js`
  - Opens on “Around now” (species at their best this month), then group and place tiles. A “Further afield in Dorset” collection keeps the county's heath, down and coast specialists apart from Hooke's own species.
  - Group, place, month and search views open in a spotlight: a strip of species with arrows above one species at a time. A toggle switches to a grid (`&view=grid`), and dropdowns narrow by group, place and month. Links such as `?group=birds`, `?place=pools`, `?month=now`, `?q=owl` and `?species=robin` can be shared, and Back works between them.
  - Each species page leads with real photographs (farm photos first, then Wikimedia Commons), followed by a Heard a Bird painting for birds. It shows ID notes, where to look at Hooke with links to the Explore map, a month-by-month strip, “Easily confused with” comparisons, a song clip for birds, and sources and credits. “Recorded at Hooke” marks species with farm evidence.
  - “Look closer” opens annotated views of a photograph. Each detail specifies a label, note and crop as percentages of the original image.
  - Feature sheets on the Explore map list the species to look for at that feature.
- **Discover (videos + blogs)**: `content.html` + `content.js`
  - A featured film and two editorial selections lead into a searchable archive. Films and articles share a newest-first publication order, with locally stored cover photographs.
  - YouTube videos play in a modal; blog links open in a new tab.
- **Farm gallery**: `gallery.html` + `gallery.js`, with before-wilding photographs, artwork, search and a keyboard-operated viewer.
- **About the farm**: `about.html` and `about.css` tell the history of the wilding project using Julia Hailes’s published accounts, the original field boards and farm photographs.

The five public pages share a continuous flowering meadow footer photographed at Hooke. The planting rises once as it comes into view, with a comma butterfly and bumblebee in front. Visitors come from Hooke Farm photographs in `assets/hookewildingmisc/`, `assets/features/wildflower-meadow/` and `assets/features/toad-pond/`. The cutout details are served locally from `assets/wildlife/` and `assets/arrival/`. Tapping a visitor or activating it with the keyboard reveals its name. Reduced motion keeps the animals still.

## Parked homepage experiment

`explore-wide.html` and `explore-wide.css` retain the alternative with a centred introduction above a full-width map. Monty preferred the original layout on 22 November 2026: `index.html` remains the homepage. The alternative is unused, excluded from search indexing and not linked from the active site's navigation; keep it for future comparison.

## Run locally

This is a **static site** (no build step). You can open `index.html` directly, but a tiny local server is recommended.

### Option A: Python (recommended)

```bash
# Run in the repository root.
python3 -m http.server 8000 --bind 127.0.0.1
```

Then open `http://localhost:8000/index.html`.

### Option B: Any static file server

Serve the repo root directory and open `index.html`.

## Content + data model

### Wilding features (map + boards)

- **Bundled dataset used by the app**: `data/features-data.js`
  - Defines `window.__HOOKE_DATA__` (the app reads this in `app.js`).
- **Source JSON (human-readable)**: `data/features.json`
  - `features-data.js` is marked “Auto-generated from `data/features.json`”.
  - If you edit `features.json`, you’ll need to update/regenerate `features-data.js` to match.
  - If you add images into `assets/features/<feature-id>/`, you’ll also need to regenerate `features-data.js` (the browser can’t auto-scan folders at runtime in a static site).

Feature fields used by the UI include:
- **`id`** (string): stable unique id (also used for local overrides)
- **`title`** (string)
- **`tags`** (string[])
- **`thumb`** (string path)
- **`pages[0].image`** (string path)
- **`text`** (string): extracted text shown in the “original extracted text” section

### Field guide

- **Dataset**: `data/field-guide/`
  - `core.js` defines `window.__FIELD_GUIDE__` with `groups`, `places` (each linked to wilding features) and an empty `species[]`, and documents every species field.
  - `birds.js`, `mammals.js`, `amphibians-reptiles.js`, `insects.js`, `plants.js`, `fungi.js` and `further-afield.js` add species. Months use `"all"`, `"3-10"`, `"10-3"` or `"3-4,7-8"`.
  - `photos.js` (generated) holds the Wikimedia Commons photographs and their credits.
  - `birdsong.js` (generated) holds the Heard a Bird paintings, song clips and facts.
  - `by-feature.js` (generated) lists species per wilding feature for the Explore map.
- **Images and sounds**: `assets/field-guide/` — `hooke/` (farm photos), `photos/` (Commons), `paintings/` and `sounds/` (Heard a Bird). The UI falls back to `assets/field-guide/placeholder.svg` if an image fails to load.

## Admin mode (local-only curation)

The Explore page includes an **Admin mode** for local editing and curation (titles, stories, tags, images, gallery, pin positions, hide/delete).

- **Where edits are saved**: your browser’s storage (LocalStorage + SessionStorage)
  - This keeps the site usable offline, but it also means **edits do not change files in this repo**.
- **Resetting changes**: clear the site’s browser storage (or use “Reset edits” per feature in Admin).
- **Security note**: Admin “protection” is client-side for an offline site and is not intended as a real security boundary.

## Tools

### Field guide photos, paintings and links

- `tools/fetch_field_guide_photos.py` downloads the Commons photos listed in `tools/field_guide_photos.json`, saves resized copies to `assets/field-guide/photos/` and writes `data/field-guide/photos.js` with each author and licence. Choose photos by hand: open-licensed, of the right species, ideally wild and in Britain.
- `tools/import_heard_a_bird.py /path/to/heard-a-bird` copies bird paintings, song clips and facts from a Heard a Bird checkout and writes `data/field-guide/birdsong.js`.
- `node tools/build_field_guide_links.js` rebuilds `data/field-guide/by-feature.js` after species, features or photos change.

```bash
python3 tools/fetch_field_guide_photos.py
node tools/build_field_guide_links.js
```

If your environment has SSL certificate issues, the script supports an insecure mode:

```bash
HOOKE_INSECURE_SSL=1 python3 tools/fetch_commons_covers.py
```

### Populate YouTube publish dates for Discover (optional)

YouTube publish dates are not available via oEmbed and can’t be reliably scraped in-browser (CORS), so they’re best added at build/curation time.

1. Create a YouTube Data API v3 key
2. Run:

```bash
export YOUTUBE_API_KEY="YOUR_KEY"
python3 tools/build_content_youtube_dates.py --write
```

## Repo layout (high-level)

- **Pages**: `index.html`, `field-guide.html`, `content.html`, `gallery.html`, `about.html`
- **Logic**: `app.js`, `field-guide.js`
- **Styles**: `styles.css` (shared), `arrival.css`, `feature-view.css`, `field-guide.css`
- **Data**: `data/`
- **Images & PDFs**: `assets/`
- **Utility scripts**: `tools/`

## License

Copyright © 2026 Monty Bryant. All rights reserved. No open-source licence has been granted yet (see [LICENSE](LICENSE)).

If you'd like to use, fork, adapt or collaborate on this project, please get in touch by [opening an issue](https://github.com/montymerlin/hooke-wilding-webapp/issues) or through [my Linktree](https://linktr.ee/montybryant), and I'll review each request.

The locally hosted Instrument Serif and DM Sans fonts carry their SIL Open Font License notices in `assets/type/`.

Third-party material in this repository, such as Wikimedia Commons images and other people's artwork, writing or photographs, stays under its own licence or with its creator.
