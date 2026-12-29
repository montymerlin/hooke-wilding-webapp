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
- **Build settings:** application preset **Other**, root directory `./`, no build or install command and no output-directory override. The pages are static. The guestbook adds serverless functions in `api/`, which Vercel installs from `package.json` and builds automatically; they need the environment variables listed under [Guestbook](#guestbook).
- **Page addresses:** a page's address is its file name without `.html`, so `guestbook.html` is `hooke.farm/guestbook` (`cleanUrls` in `vercel.json`). There is no closing slash either (`/projects`, `/tv`). Link to pages that way. Older `.html` addresses redirect, and so does `/content`, which is now `/discover`.
- **Domain:** registered through Vercel on 22 November 2026, with auto-renew enabled at purchase. Vercel manages DNS and HTTPS certificates. Manage registration and renewal in the Merlin team's Domains area.

After a push, check that the dashboard's Production Deployment is Ready and its Source commit matches the intended GitHub commit, then check the affected page at `https://hooke.farm/`. The GitHub Pages address is a legacy deployment, not the canonical public address. Use exact filename casing for assets: Vercel paths are case-sensitive even when the local filesystem is not.

Domain HTTPS, the `www` redirect and automatic deployment from `main` were verified on 22 November 2026. Editing content through the site's local Admin mode still does not publish to GitHub or Vercel; see below.

## What’s in here

- **Explore map + feature boards**: `index.html` + `app.js`
  - Hover or keyboard-focus a map pin for a photograph and short introduction. Previews remain readable under the pointer, follow the map while scrolling and dismiss with Escape. Features without a separate photograph use their original field board.
  - Click map pins or cards to open a feature.
  - Search and tag filters sit in the Wilding features header above the full-width card grid.
  - The farm map opens full screen with pins, zoom and tour controls. Portrait screens open on a pannable view, with Fit map available to show the whole painting.
  - "Show who's missing" puts six lost or returning animals on the farm map, in pencil. They are listed in `missing.js`, with pictures in `assets/explore/missing/` (`<id>.webp` in colour and `<id>-pencil.webp`). When one comes back to Hooke, add `back: true` to it and it stays painted.
  - “Tour” mode steps through pinned features.
  - Opening or reloading Explore directly plays a full-window meadow entrance. Internal navigation, feature links and reduced motion open straight on the map. “Replay meadow entrance” and `?entrance=replay` also work with reduced motion, showing a still meadow that visitors can dismiss.
  - Feature readers support enlargement, the original board and transcript, seasonal notes and photos. Link directly to a feature with `?feature=the-bat-egg`. Browser Back returns to Explore.
  - The Bat Egg, Standing Stones, Our Sweet Track and Public Bridleway have “Look closer” photo studies with dated comparisons. Each feature’s captions, date sources and pairings live in its own study file under `data/`. The first three Standing Stones photos come from the original farm board.
- **Field guide**: `field-guide.html` + `field-guide.js`
  - Opens on “Around now” (species at their best this month), then group and place tiles. A “Further afield in Dorset” collection keeps the county's heath, down and coast specialists apart from Hooke's own species. “Can you spot it?” (`?range=spot`) lists butterflies and moths that could turn up here but haven't been recorded yet, with a button that emails a sighting to the farm.
  - Group, place, month and search views open as a grid of species. Choosing one, or the Spotlight toggle (`&view=spotlight`), shows a strip of species with arrows above one species at a time. Dropdowns narrow by group, place and month. Links such as `?group=birds`, `?place=pools`, `?month=now`, `?q=owl` and `?species=robin` can be shared, and Back works between them.
  - Each species page leads with real photographs (farm photos first, then Wikimedia Commons), followed by a Heard a Bird painting for birds. It shows ID notes, where to look at Hooke with links to the Explore map, a month-by-month strip, “Easily confused with” comparisons, a song clip for birds, and sources and credits. “Recorded at Hooke” marks species with farm evidence.
  - “Look closer” opens annotated views of a photograph. Each detail specifies a label, note and crop as percentages of the original image.
  - Feature sheets on the Explore map list the species to look for at that feature.
- **Discover (videos + blogs)**: `discover.html` + `content.js`
  - A featured film leads into three sections: “Inside the farm” (a reel of farm stories), “Beyond the farm” and “Local news”. `reel.js` runs the arrows on all three reels.
  - Every farm film and article, with a few places from the Explore map, is on `farm-stories.html`, grouped by subject and searchable. Edit stories, groups, the reel and places in `data/content-data.js`; `content.js` draws both pages.
  - YouTube videos play in a modal; blog links open in a new tab.
  - The “Beyond the farm” reel shows films and books from elsewhere, and links to the full library at `inspiration.html`. Edit both in `data/inspiration-data.js` and put each picture in `assets/inspiration/`.
- **Projects**: `projects/index.html`, served at `/projects`
  - A showcase of the ideas being explored, each with its stage (idea, exploring, making or living). Titles, stages and dates come from `data/projects-data.js`. See [Projects](#projects) below.
  - Each project has its own scrolling story in `projects/`: `lost-species.html`, `butterflies.html`, `valley-map.html`, `wilding-agent.html`, `heard-a-birdy.html`, `tv-app.html`, `greenhouse.html` and `helper-robot.html`.
- **Events**: `events.html` + `events.js`
  - Days when the farm has opened its gate, newest first, each with its photographs, programme, films and articles. To add or change one, edit `data/events-data.js`, where the comment at the top explains each field, and put its photographs in `assets/events/`. Films and articles come from `data/content-data.js`.
- **Farm gallery**: `gallery.html` + `gallery.js`, with before-wilding photographs, artwork, search and a keyboard-operated viewer.
- **Guestbook**: `guestbook.html` + `guestbook.js`, with its serverless functions in `api/`. Visitors leave a note and up to four photos; each one is emailed to a moderator and appears only after they approve it. See [Guestbook](#guestbook) below.
- **Local news** (nature news in the code): `nature-news.html` + `nature-news.js`, from `data/nature-news.js`. Discover shows the newest eight in a reel. See [Nature news](#nature-news) for how stories are chosen.
- **About the farm**: `about.html` and `about.css` tell the history of the wilding project using Julia Hailes’s published accounts, the original field boards and farm photographs.
- **News by email**: `subscribe.js` + `subscribe.css`, a sign-up above the footer on Explore, Discover, the farm stories, Local news, the guestbook and About. It isn't open yet. See [News by email](#news-by-email).
- **On the TV**: `tv/` (`hooke.farm/tv`), for a television and its remote. See [The TV page](#the-tv-page) below.

The five public pages share a continuous flowering meadow footer photographed at Hooke. The planting rises once as it comes into view, with a comma butterfly and bumblebee in front. Visitors come from Hooke Farm photographs in `assets/hookewildingmisc/`, `assets/features/wildflower-meadow/` and `assets/features/toad-pond/`. The cutout details are served locally from `assets/wildlife/` and `assets/arrival/`. Tapping a visitor or activating it with the keyboard reveals its name. Reduced motion keeps the animals still.

## Parked homepage experiment

`explore-wide.html` and `explore-wide.css` retain the alternative with a centred introduction above a full-width map. Monty preferred the original layout on 22 November 2026: `index.html` remains the homepage. The alternative is unused, excluded from search indexing and not linked from the active site's navigation; keep it for future comparison.

## Run locally

This is a **static site** (no build step), but it needs a local server that understands addresses without `.html`. Opening `index.html` straight from disk shows the map, but links to other pages won't work.

```bash
# Run in the repository root. The first line is only needed once.
npm install
npm run guestbook:dev
```

Then open `http://localhost:8000/`. This also runs the guestbook (see [Trying it locally](#trying-it-locally)). Any other server that serves `about.html` at `/about` works too, such as `npx serve`.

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
  - `birds.js`, `mammals.js`, `amphibians-reptiles.js`, `butterflies-moths.js`, `insects.js`, `plants.js`, `fungi.js`, `further-afield.js`, `lost-returning.js` and `can-you-spot-it.js` add species. Months use `"all"`, `"3-10"`, `"10-3"` or `"3-4,7-8"`.
  - `lost-returning.js` holds the **Lost and returning** collection (`range: "lost"`): species Dorset has lost, nearly lost or is getting back. Each one has `returning: { status, lost, now, needs }`, where `status` is `gone`, `hanging-on`, `returning` or `debated`. If a species is found living at Hooke, move it to its group file, set `range` to `"hooke"` and add `recorded`.
  - `can-you-spot-it.js` holds the **Can you spot it?** list (`range: "spot"`), with `spot: { why }` saying why each one could be here. A species in another file joins the list if it has `spot` too. When one is found at Hooke, move it to `butterflies-moths.js`, set `range` to `"hooke"`, remove `spot` and add `recorded`.
  - A species' `trend` fills the "How it's doing" line with the change in its numbers across England (or Great Britain for moths). The butterfly figures come from the UK Butterfly Monitoring Scheme's yearly tables; update them when a new year is published.
  - `photos.js` (generated) holds the Wikimedia Commons photographs and their credits.
  - `birdsong.js` (generated) holds the Heard a Bird paintings, song clips and facts.
  - `by-feature.js` (generated) lists species per wilding feature for the Explore map.
- **Images and sounds**: `assets/field-guide/` — `hooke/` (farm photos), `photos/` (Commons), `paintings/` and `sounds/` (Heard a Bird). The UI falls back to `assets/field-guide/placeholder.svg` if an image fails to load.

### Nature news

An AI assistant can gather stories, but a person approves every one, and the page tells readers so. They reach the site in two ways:

- **The weekly email** (see [below](#the-weekly-email)). Someone in the family ticks the stories they want, and the page reads them from `/api/news`.
- **By hand**, in `data/nature-news.js`, newest first. The comment at the top explains each field.

The same rules cover both, and `api/_lib/news.js` checks the ones a computer can:

- **What belongs:** rivers, wildlife, farming and council decisions that affect land around Hooke or across Dorset. National news counts when it changes something here. Add up to five stories a week, and none in a quiet week.
- **Sources:** open the page you link to and check every fact against it. Prefer whoever made the decision, then a local news report. An AI-written summary is a lead, never a source.
- **Tone:** facts in our own words, with no opinion and no call to action. Where people disagree, say what each side says.
- **Photos:** every story has one, showing the place or subject and captioned with what it is. Use the farm's own photos or openly licensed ones (Wikimedia Commons is a good place to look), never the news source's. Save a copy up to 1100 pixels wide in `assets/news/` and credit it in the entry.
- **Leave out:** private individuals, named farms and households, single planning applications, prosecutions and allegations, party politics, and anything behind a paywall. Don't copy passages.
- **Corrections:** fix the entry and say what changed in the pull request.

After editing the file, run `node tools/check_nature_news.js` and change the `?v=` date on `data/nature-news.js` in `nature-news.html` and `discover.html`, so returning visitors get the new list.

### The weekly email

The email offers up to five stories and suggests up to three things the family could do. The approver's copy has a button that opens a page (`/api/news-review`) with a tick box beside each story. Ticked stories go on the site, and the same link takes them off again. Opening the link changes nothing by itself. The suggested actions appear only in the email: they are never stored or published.

- **Sending one:** write the content as JSON and run `python3 tools/send_weekly_email.py brief.json`; the top of that file explains the format. Keep the JSON out of this repository, which is public. A second email for the same week is refused unless you add `--again`.
- **Functions:** `api/news.js` (list approved stories; send the email) and `api/news-review.js` (the tick-box page). They share the guestbook's storage, sender and `GUESTBOOK_SECRET`.
- **Storage:** `news/briefs/<id>.json` holds the stories offered each week, `news/approved.json` the ones on the site, and `news/photos/` any photos sent with them.
- **Environment variables** (Production), on top of the guestbook's:
  - `NEWS_BRIEF_KEY`: a long random string that lets its holder send the email.
  - `NEWS_APPROVE_EMAIL`: who receives it with the button that puts stories on the site. Anyone holding that link can use it, so forwarding the email passes it on.
  - `NEWS_NOTIFY_EMAIL` (optional): who else receives it, without the button. Separate several addresses with commas in either list.
  - `NEWS_REPLY_TO` (optional): where replies go.
  - `NEWS_FROM_EMAIL` (optional): the sender, such as `Hooke Wilding Agent <news@hooke.farm>`.
- **Testing:** `node tools/test_nature_news.mjs` runs the whole flow in memory. To see the email and page, start `npm run guestbook:dev`, then send a brief with `NEWS_BRIEF_KEY=local-dev-key` and `--site http://localhost:8000`.

## The TV page

`tv/` is a full-screen page to leave on a television. The only link to it is on its project page, `projects/tv-app.html`, and `robots.txt` and a `noindex` tag keep it out of search. Left alone, it shows a painted branch that follows the real sunrise and sunset at Hooke, and about every five minutes another bird is painted and lands on it. Any button opens a menu with the farm map, the field guide, some imagined camera views and an example day of birdsong. After three quiet minutes it goes back to the painting.

- **Nothing is listening or watching yet.** The birds that arrive are examples and the camera views are photographs, and the page says so. When there is a real feed, call `arrive(id)` in `tv/tv.js` with what was heard, instead of `nextBird()`.
- **Controls:** arrow keys, Enter and Back (or Escape), which is what a remote sends to an app, and a pointer, which is how the Fire Stick's own browser treats its remote. Every step in is a browser history entry, so Back always goes one step out.
- **Content:** the field guide comes from `data/field-guide/`, so new species appear by themselves. The places and their words are in `PLACES` in `tv/tv.js`; if a default pin moves in `app.js`, move it there too.
- **Pictures and films:** `python3 tools/build_tv_images.py` makes `tv/img/`: the watercolour skies, the paper, and a small picture of each species, so run it after adding one. `python3 tools/build_tv_films.py` makes `tv/films/`, which show each painting being made on a sheet of paper that fills the screen. They are films because a small TV stick can't draw the effect smoothly.
- **Time of day:** the sky, the greeting and the birds follow the real sunrise and sunset, and every screen tells the time from the TV's own clock. By day a bird is painted on plain paper. At dawn, at dusk and after dark it is painted on the sky that's showing, which needs a film for each: the list is `LOW_LIGHT`, in both `tv/tv.js` and `tools/build_tv_films.py`. Any other bird falls back to its plain film.
- **Lettering:** handwriting (Caveat) for what a sketchbook would say, such as names, facts and passing notes; Instrument Serif for titles and reading; DM Sans only for credits and the OK button. Facts are written in the bare paper to the left of each bird, so keep new ones under about 90 characters.
- **Heard today** is `heard-today.js` and `heard-today.css` at the top of the repository. Any page can use it by loading both and adding `<div data-heard-today></div>`.
- **Checks:** serve the repository, then run `node tools/test_tv.cjs` (needs Playwright).

## Press a bird to hear it

`press-to-hear.js` and `press-to-hear.css` turn any picture of a bird into something you can press to hear it sing. Load both, then add `data-song="wren"` to the element around the picture, using a file name from `assets/field-guide/sounds/`. For a bird inside a larger painting, place a `<span class="song-spot" data-song="wren">` over it. The notes at the top of the script have the details.

- **Where it's used**: the present at `/heard-a-birdy`, the projects page, and the Heard a Birdy project page.
- **The present plays by itself**: a slow piece for harp as it's unwrapped, with a robin, a blackbird, a song thrush and a wren singing over it one at a time, then the goldfinch as it's painted. `tools/compose_opening.py` writes the music and `heard-a-birdy/gift-wrap.js` says when each bird comes in. The Birdsong switch in its header turns that off, and the browser remembers it. Pressing a bird always works.
- **How the recordings are cleaned**: `tools/clean_birdsong.py` keeps the best few seconds of each original, takes out wind, traffic and hiss, softens the harsh edges, adds a quiet echo and brings them all to a gentle level. Songs and rasping calls have their own levels, `SONG` and `CALL`. The field guide, the TV page and Heard today play the same clips.
- **Adding a recording**: find one whose licence allows reuse and changes (CC0, CC BY or CC BY-SA), add the seconds to keep to `BIRDS` in `tools/clean_birdsong.py`, run it on the original, and credit it under "Who recorded the songs" in `projects/heard-a-birdy.html`.

## Guestbook

The page opens on the approved notes; a **Leave a note** button opens the form (link straight to it with `hooke.farm/guestbook#leave-a-note`, e.g. from a QR code on the farm). A post is saved as pending, and an email goes to the moderators with the note, its photos and a **Review and approve** button. That button opens a page (`/api/guestbook-review`) where they approve or decline it; once a note is live, the same link lets them take it down. Opening the link changes nothing by itself, so email link scanners can't approve posts.

- **Functions:** `api/guestbook.js` (list approved notes; accept a new one) and `api/guestbook-review.js` (the approval page). Shared code is in `api/_lib/`. Vercel builds these automatically from `package.json`; the rest of the site stays static.
- **Storage:** a public Vercel Blob store. Each post is `guestbook/entries/<id>.json`; the public list is `guestbook/approved.json`; photos are under `guestbook/photos/` with random file names. Declining or taking down a note deletes its photos and message.
- **Privacy:** only a first name, where they're from, the note, an optional farm spot and season, and the photos are public. An optional email address stays private and is used as the reply-to on the moderator email. Browsers re-encode photos (max 1600 px) before upload, and the server strips any remaining EXIF/GPS data.
- **Spam:** a hidden honeypot field, a minimum time on the form, a limit on links, and approval before anything is shown.
- **Sample notes:** `data/guestbook-demo.js` holds made-up notes that appear on preview deployments and local runs, never on `hooke.farm`.

### Setting it up on Vercel

1. In the Vercel project, open **Storage → Create → Blob**, choose **public** access, and connect it to the project. This adds `BLOB_READ_WRITE_TOKEN`.
2. Create a [Resend](https://resend.com) account and an API key. Until a domain is verified, Resend only sends to the email address the account was created with, so sign up with the address that should receive the first notifications.
3. Add these environment variables (Production and Preview), then redeploy:
   - `RESEND_API_KEY`: the Resend key.
   - `GUESTBOOK_NOTIFY_EMAIL`: who approves notes. Separate several addresses with commas.
   - `GUESTBOOK_SECRET`: a long random string that signs the approval links (for example the output of `openssl rand -base64 32`). Changing it invalidates older links.
   - `GUESTBOOK_FROM_EMAIL` (optional): the sender, such as `Hooke Farm Guestbook <guestbook@hooke.farm>`. Leave it unset to use Resend's test sender, which only works before a domain is verified.
4. To email anyone other than the Resend account owner, add `hooke.farm` as a domain in Resend and copy the DNS records it lists into the Vercel domain's DNS settings, then set `GUESTBOOK_FROM_EMAIL`.

Until these are set, the page still loads but sending a note shows "The guestbook isn't open for new notes yet."

### Trying it locally

`npm install`, then `npm run guestbook:dev` and open `http://localhost:8000/guestbook`. Nothing leaves your machine: notes and photos are stored in `.guestbook-dev/`, and the approval email is saved to `.guestbook-dev/emails/` with its review link printed in the terminal.

## News by email

The sign-up looks ready to use, but **it isn't open yet**. When someone starts to type or presses Subscribe, the button turns grey and says "Coming soon", and the line below says so too. Nothing typed is saved or sent.

- **Adding it to a page:** load `subscribe.css` and `subscribe.js`, then copy the `<section class="subscribe">` from another page to just before the footer. Each page has its own heading and sentence; the form itself comes from `subscribe.js`.
- **Opening it:** choose the mailing list that will hold the addresses (one that juliahailes.com can share), send the form to it from the `submit` handler in `subscribe.js`, and take out `comingSoon()`. Ask people to confirm by email before adding them, and say what happens to their address.

## Admin mode (local-only curation)

The Explore page includes an **Admin mode** for local editing and curation (titles, stories, tags, images, gallery, pin positions, hide/delete).

- **Where edits are saved**: your browser’s storage (LocalStorage + SessionStorage)
  - This keeps the site usable offline, but it also means **edits do not change files in this repo**.
- **Resetting changes**: clear the site’s browser storage (or use “Reset edits” per feature in Admin).
- **Security note**: Admin “protection” is client-side for an offline site and is not intended as a real security boundary.

## Tools

### Thumbnails

The gallery grid and the Explore feature cards show small WebP copies from `assets/thumbs/`, so phones don't download full-size photos and board scans just to show a tile. The gallery viewer and feature pages still open the originals. After adding or replacing gallery photos or a feature's `thumb`, run `python3 tools/build_thumbnails.py` (needs Pillow) and commit the new files in `assets/thumbs/`. If a thumbnail is missing, the page falls back to the original image.

### Field guide photos, paintings and links

- `tools/fetch_field_guide_photos.py` downloads the Commons photos listed in `tools/field_guide_photos.json`, saves resized copies to `assets/field-guide/photos/` and writes `data/field-guide/photos.js` with each author and licence. Name species ids to fetch only those. Choose photos by hand: open-licensed, of the right species, ideally wild and in Britain.
- `tools/import_heard_a_bird.py /path/to/heard-a-bird` copies bird paintings, song clips and facts from a Heard a Bird checkout and writes `data/field-guide/birdsong.js`. The clips it copies aren't cleaned, so run `tools/clean_birdsong.py` on them afterwards.
- Species without a Heard a Bird painting can have their own illustration: add a `painting` (`src`, `alt`, `artist` for the credit line) to the species record, as in `data/field-guide/lost-returning.js`.
- `node tools/build_field_guide_links.cjs` rebuilds `data/field-guide/by-feature.js` after species, features or photos change.

```bash
python3 tools/fetch_field_guide_photos.py
node tools/build_field_guide_links.cjs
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

## Projects

- **Show a change**: set the project's `updated` date in `data/projects-data.js`. It appears on its card at `/projects`.
- **Move a project on**: change its `stage`. The plant beside its name changes with it, here and on the project's page. The stage words in the HTML are only what people see if scripts don't run.
- **Add a project**: add it to `data/projects-data.js`, add a card to `projects/index.html` with a 960 × 720 picture in `assets/projects/cards/`, and give it a page in `projects/`. A cover in the carousel is optional, and Project Greenhouse and Pip don’t have one. To add one you need: an `article` and a name button in `projects/index.html`, its look in `index.css`, and how it paints itself in `plays` in `index.js`. Point the page before it at the new one, so that “The next project” still runs through them all. Use root-absolute links (`/projects/…`), because `/projects` can be served without its trailing slash.
- **Scroll engine**: `projects/story.js` and `projects/story.css` are shared by every story. The comment at the top of `story.js` explains how a scene works. Each story then has a stylesheet and script of its own.
- **The jigsaw greenhouse**: `projects/glasshouse.js` draws it on a canvas, windows, plants and all, from a list of settings explained in the file. `greenhouse.js` uses it three times.
- **Pip, the helper robot**: `projects/pip.js` draws it in SVG and poses it like a puppet: moods, hats, things to hold, wheels or legs. `helper-robot.js` uses it four times. The house, garden and planet behind it are pictures in `assets/projects/pip/`, each in two sizes. The “What if…” answers are in `days` in `helper-robot.js`; keep each one true to the source it links to.
- **Pictures**: the large animals, butterflies and owl are cut from out-of-copyright plates, and each page credits its own at the foot. The valley painting must keep its credit line wherever it's shown.
- With reduced motion switched on, scenes follow the scroll directly and nothing moves by itself.

## Repo layout (high-level)

- **Pages**: `index.html`, `field-guide.html`, `discover.html`, `gallery.html`, `events.html`, `about.html`, `projects/`
- **Logic**: `app.js`, `field-guide.js`, `heard-today.js`, `press-to-hear.js`
- **TV page**: `tv/`
- **Styles**: `styles.css` (shared), `arrival.css`, `feature-view.css`, `field-guide.css`
- **Data**: `data/`
- **Images & PDFs**: `assets/`
- **Utility scripts**: `tools/`

## License

Copyright © 2026 Monty Bryant. All rights reserved. No open-source licence has been granted yet (see [LICENSE](LICENSE)).

If you'd like to use, fork, adapt or collaborate on this project, please get in touch by [opening an issue](https://github.com/montymerlin/hooke-wilding-webapp/issues) or through [my Linktree](https://linktr.ee/montybryant), and I'll review each request.

The locally hosted Instrument Serif and DM Sans fonts carry their SIL Open Font License notices in `assets/type/`.

Third-party material in this repository, such as Wikimedia Commons images and other people's artwork, writing or photographs, stays under its own licence or with its creator.
