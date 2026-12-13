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


## Languages (new)

The site has a language bar at the top of every page: English, Italiano, Español, Deutsch, ไทย, 中文, العراقية (right-to-left).
A player picks once; it is remembered on that phone and applies to all pages. First visit: the phone's language is used, otherwise English.
A link can force a language: `index.html?lang=th`.

| To change... | Edit |
|---|---|
| A text in one language | `lang/xx.js` (en, it, es, de, th, zh, ar) - find the key, change the text |
| Add a text | add the same key to ALL seven files (English is used if one is missing) |
| The language engine | `js/i18n.js` |

Notes:
- `{n}`, `{name}` and similar in a text are filled in by the site - keep them as they are.
- The picture buttons (KvK, ICE, VAL, Swordland, Buffs...) are images, so their words do not change. Names of people, legions' types and buildings come from your Google Sheets as written there.
- The Thai, Chinese and Iraqi Arabic texts were written by me: please ask a native speaker of each to read them once and send corrections.
- Upload the new `lang/` folder with everything else. Keep your own `config.js`.

## Schedule (VAL)

A "Schedule" button on the VAL page opens the week schedule: this week and next week, one day at a time (Mon-Sun tabs).
Leadership taps "Leadership", types the code, and can add, edit and delete events. The events are saved in the Google Sheet "Schedule".

| To change... | Edit |
|---|---|
| The page | `js/schedule.js`, `css/schedule.css`, the `view-schedule` part of `index.html` |
| The button picture | `images/btn-schedule.jpg` (listed in `config-images.js`) |
| The texts | the `sched*` keys in `lang/xx.js` |

Add this line to YOUR `config.js` (the address of the Schedule web app):

    const SCHEDULE_URL = 'https://script.google.com/macros/s/.../exec';

Without it the page shows "The schedule is not set up yet" and nothing else breaks.
Event titles and descriptions are shown exactly as leadership writes them (they are not translated).

## Game Guide (VAL)
- Text of the guide: `js/guide-content.js` (English). To change a rule or add a chapter, edit it there. Chapters 3, 5, 6, 7 are marked `status: 'wip'`; change to `'live'` and add `short` + `sections` to open them.
- Page code: `js/guide.js`. Look: `css/guide.css`. Tile names and labels: `lang/*.js` (keys `gcl1..7`, `gcn1..7`, `guide*`).
- After any change to css/js/lang, bump the `?v=` number in index.html (all places).

## Flamedragon Tyrant (VAL + ICE together)
- Pages: `#flame` (Registration and Plan buttons), `#flame-reg` (form on the site), `#flame-plan` (My rallies, By hour, Matrix, For points).
- Needs `FLAME_URL` in your **config.js** (the /exec link of the Flamedragon web app): `const FLAME_URL = 'https://script.google.com/macros/s/.../exec';`
- Files: `js/flame.js`, `css/flame.css`, images `flame-page.jpg`, `flame-reg-page.jpg`, `flame-plan-page.jpg`, `flame-bg.jpg` (dragon background), `btn-flame*.jpg` (buttons), `troop-0/1/2.png` (icons). Pictures are set in `config-images.js` (`bg` = separate page background).
- Registration opens/closes at the dates leadership applies in the Google Sheet; the Plan button works after "Publish plan to the site".
- Leadership on the site: on the Flamedragon page press "Leadership" and type the code (set in the sheet menu "Set leadership code (for the site)"). The panel sets the registration dates (UTC), chooses the rally leaders and their rule (any players / TG8 T11 only), generates the rallies and publishes or unpublishes the plan. Everything is saved in the Google Sheet. Moving single players is still done in the sheet.
- Swordland leadership on the site (VAL only): VAL > Swordland > "Leadership" + code (set in the Swordland sheet menu "Set leadership code (for the site)"). Sets event, legions, hours, opponent power, plan mode and threshold, team sizes; players' power; Build teams, Generate plan, Publish / Unpublish; New Swordland (weekly reset with archive copy). Needs the new `Swordland_Planner.gs` deployed as a new version. Buildings and rally leads are still ticked in the sheet. Files: `js/swadmin.js`, `css/flame.css`.

## Tools (first page) and Rally Countdown
- First page button "Tools" (`#tools`) -> list of tools -> `#tools-rally` (Rally Countdown). More tools can be added to the list in index.html (`view-tools`) and `js/tools.js` / `css/tools.css`.
- Rally Countdown saves nothing. Arrival option: same time or 1, 2, 3 seconds apart. Pictures in `config-images.js` (`tools`, `rallycd`, buttons `tools`, `tools-rally`); the pages use the first page background.
- Rally groups: up to 4 independent groups (own name, colour, arrival gap, players, Start/Stop and landing timer). Each group has a different beep pitch. "Stop all" stops every group. Nothing is saved.
- Formation Test: the "Clear everything" button empties formation, heroes, note and run numbers (keeps name, password and the 7 conditions); it asks to confirm only if typed data was not saved.
- Formation Test Rules tab: accordion with icons (texts in lang/*.js, keys ru*; generated from /tmp/i18n/ru_keys.py). The "Before you start" list reuses the 7 condition texts (ftChk1-7).
- Buffs Poll week type (leadership mode, below the chosen players): Normal week / Busy week / No buffs. It is written in cell B3 of the "Buffs Poll" tab (Normal / Busy / No buffs). No buffs = the poll stays closed and the site says so. It stays until changed. Needs the new `Buffs_Poll.gs` deployed as a new version.

## Tools > Formation Test (1v1 tests)
- Page: `#tools-test`. Second button inside Tools (after Rally Countdown).
- Needs `FTEST_URL` in your **config.js** (the /exec link of the Formation Tests web app): `const FTEST_URL = 'https://script.google.com/macros/s/.../exec';`
- Files: `js/ftest.js`, styles at the end of `css/tools.css`. Google Sheet script: `Formation_Tests.gs` (separate sheet "Formation Tests", tabs Tests + Players).
- Players type 5 to 10 runs; the page drops the highest and lowest EI and shows the trimmed mean. Saving needs a player name + password (created on first save). "My results" shows their history and compares two tests (0.03 rule). Leadership (code) sees every test, read only.
- Players can delete a saved test (button on each test); the player name stays. Leadership has "Reset a player's password" (search, pick, Reset). Button picture: `images/btn-ftest.jpg`.
- Analysis tab (log in first): best EI / hits hardest / fewest losses / most consistent, formations compared (damage dealt vs your losses), heroes compared with your own average, and short advice. Worked out in the page from the player's saved tests. Optional "Opponent / note" box on each test (column I of the Tests tab; re-run "Set up (once)" in the sheet menu to add the new column titles).

## Buffs Poll: last week's rule and names (leadership mode)
- "Last week's rule" box: shows who cannot vote this week (travelled last week, from Poll History or Buff Picks). You can switch the rule off for everyone this week, or tick "Allow" for single players. It ends by itself on Monday.
- Each name in the list has Edit and Remove (leadership mode only). Remove frees the place. Needs the new `Buffs_Poll.gs` deployed as a new version.

## Swordland sign-up on the site (VAL)
- VAL > Swordland now shows the sign-up form itself (name, previous name, legion, teleports, squad power) instead of the Google Form buttons. The Google Forms stay under "Google Form (backup)". ICE is unchanged. Files: `js/signup.js`, styles at the end of `css/swordland.css`, texts `su*` in `lang/*.js`.
- Needs the new `Swordland_Planner.gs` deployed as a new version (pencil > New version) and `TEAMS_URL` in config.js. Answers go to the same Players tab; every answer is also written in a new tab "Signup log" (time, name, legion, teleports, replaced yes/no; keeps the last 3000).
- Spam protection (in the script, settings in `SIGNUP` at the top of that section): hidden field for robots; answers faster than 1.2 s refused; 6 answers per name per 10 min; 80 answers per minute overall; 25 brand-new names per 10 min; Players tab never grows past 600 rows from the site; names with links, symbols or starting with = + - @ are refused (spreadsheet formulas); squad power must be numbers. Menu Swordland > "Pause / resume sign-up on the site" is the emergency switch. The site form closes by itself when teams are published.
- The browser remembers only the player's last answer (to prefill "Change my answer").

## Flamedragon plan notes
- Leadership mode (Flamedragon page) > "Plan notes": one general note and one note per rally leader (heroes, tips; plain text, up to 400 characters, new lines kept). Saved in a new tab "Plan notes" of the Flamedragon sheet (you can also edit it there). Notes can be changed after publishing; players see them within a minute (no republish needed).
- Players see them in "My rallies" (under each hour's rally), in "By hour" (inside each rally card) and the general note at the top of the plan. Rallies without a note show nothing. Texts are shown as plain text (links are not clickable).
- Needs the new `Flamedragon_Planner.gs` deployed as a new version. "Start new event" in the script clears the notes.

## Swordland team setup on the site (VAL only)
After "Build teams", the leadership panel shows a **Teams, buildings and notes** card (js/swsetup.js):
- **Buildings**: Plan A / Plan B and legion tabs; tap the teams that hit each building. Green = exactly one team, yellow = nobody or several. Plan B has no Swordshrine row (final rally).
- **Rally leads**: tap players; several leads per team are allowed.
- **Notes**: a general note per legion plus one per team, **separate for Plan A and Plan B** (400 characters each). Players see them on the Plan page.
Buildings and rally leads need **Publish teams** again; notes show within about a minute. Needs the new `Swordland_Planner.gs` deployed as a new version (the "Plan notes" tab is created automatically). ICE is unchanged.

## Flamedragon registration: Availability + Objective
The form has two sections: **Availability** (All the time, Hour 1 to 6, Available on Teleport Time; "All the time" and Teleport are separate choices) and **Objective** (Maximum Rewards / Only for Minimum, required). "Only for Minimum" players are listed under "For points", never put in rallies, and do not have to choose hours. The Registrations sheet gets two columns, Teleport and Objective (created automatically at the first registration). Leadership's player list shows the objective and Teleport. Needs the new `Flamedragon_Planner.gs` deployed as a new version.

## Flamedragon: edit the plan on the site (leadership)
Leadership mode > **Edit the plan** (js/flameedit.js): pick an hour (H1 to H6); each rally shows its players and free seats. Tap ⇄ to move a player (to another rally, swap with a player of a full rally, or reserve), or "Add a player" on a free seat. "Do the same in the other hours" applies the move to every possible hour. Nothing is saved until **Save plan** (writes the Join columns in the Sheet); then press **Publish plan**.
Rules: players not available at teleport time, "Only for Minimum" players and players not available that hour can never be placed (the script refuses). A weaker player in a "TG8 T11 only" rally is allowed (shown in orange, listed in the checks) for when there are not enough TG8 T11 players. Rally capacity is enforced. Generate rallies and Publish ask first if there are unsaved edits. Players without teleport time are listed under "For points".
