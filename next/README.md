# Kingshot alliances site

Static site (GitHub Pages). No build step: edit a file, upload it, done.

## Where do I change...?

| I want to change | File |
|---|---|
| Form links, Buffs / Swordland / KvK web-app URLs | `config.js` (**your own copy, never overwrite**) |
| A picture (home, KvK, buttons...), its crop or its shape | `config-images.js` (+ the file in `images/`) |
| Colors, fonts, buttons, banner (all pages) | `css/base.css` |
| KvK look / KvK behaviour | `css/kvk.css` / `js/kvk.js` |
| Swordland look (language tiles, Plan banner) / behaviour | `css/swordland.css` / `js/swordland.js` |
| Buffs Poll look / behaviour | `css/buffs.css` / `js/buffs.js` |
| Page texts, buttons, the order of the views | `index.html` |
| Helpers shared by all pages, config fallbacks | `js/core.js` |
| Which page opens for which address (#kvk, #val...) | `js/main.js` |

## Changing a picture
1. Put the new image in `images/` (JPG, ~50 KB is ideal).
2. In `config-images.js` change `file`, and `ratio` (width / height, e.g. `'2172 / 724'`) so the banner is not cropped wrongly.
3. `focus` chooses which part stays visible when cropped (`'center top'`, `'center'`...).
Places available: default, kvk (and commented examples for home, events, swordland, buffs). A page without its own entry uses `default`.

## Order the scripts load (index.html)
config.js -> config-images.js -> js/core.js -> js/swordland.js -> js/kvk.js -> js/buffs.js -> js/main.js

## Google Apps Script (.gs files)
Not part of the site; they live in the Google Sheets. Unchanged by this reorganization.

## After changing css/js/images files
Browsers keep old copies of these files. In `index.html` every css/js file ends with `?v=...` (for example `css/base.css?v=20261130a`).
When you upload a new version of any of them, change that text (for example to `?v=20261201a`) in all those lines, so everybody gets the new files at once.

## ICE alliance (Swordland)
Same pages as VAL, with the forms in English, Chinese and Thai. In your own `config.js` add:

    LINKS.swordlandIce = { en: '…', zh: '…', th: '…' };   // or put swordlandIce: { … } inside LINKS
    const TEAMS_URL_ICE = 'https://script.google.com/macros/s/…/exec';   // web app of the ICE Swordland sheet

Routes: `#ice` (ICE menu), `#ice-swordland`, `#ice-swordland-plan`.
