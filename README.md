# DPD Warehouse Tycoon

A fan-made industrial-style warehouse clicker game. Static website, no server required for the local version.

## Run locally

1. Unzip the project.
2. Open `index.html` in a modern browser.
3. Play. Progress is saved in browser `localStorage`.

For a local development server, you can use the VS Code Live Server extension, or run:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Publish for free with Vercel

1. Create a GitHub account at https://github.com if you don't have one.
2. Create a new repository, for example `dpd-warehouse-tycoon`.
3. Upload the contents of this folder to the repository (not the ZIP file itself).
4. Create an account at https://vercel.com and choose **Add New → Project**.
5. Import your GitHub repository.
6. Framework preset: **Other**. Build command: leave empty. Output directory: `.`.
7. Click **Deploy**. Vercel will give you a public URL like `your-project.vercel.app`.

Whenever you update the files in GitHub, Vercel automatically redeploys the site.

## Publish with GitHub Pages

1. Open your repository on GitHub → **Settings → Pages**.
2. Source: **Deploy from a branch**, branch `main`, folder `/ (root)`. Save.
3. After a minute the site is live at `https://<your-name>.github.io/<repo-name>/`.

To update the site, replace `index.html`, `styles.css`, `game.js` and the `assets` folder in the repository with the new versions and commit.

## Patch 1.6.2

- On phones the roll cages stand a bit further left, so the ENERGY fridge is no longer hidden behind the WROCŁAW cage.

## Patch 1.6.1

- The shift boss is called **Norbid** again (everywhere, both languages).

## Languages 1.6.0

- **Polski / Русский.** RU | PL switch in the top bar, in the intro (top-left corner) and in Settings. The choice is remembered on the device; on the first visit the language follows the browser (Polish browser → Polish).
- Everything is translated: interface, upgrades, events, achievements, the intro letter, and the bosses' lines (in Polish mode Norwid, Kacper and Marcin speak Polish).
- New file: `i18n.js` (all texts in both languages; loaded first). To fix a translation, edit it there.

## Patch 1.5.3

- The shift boss is now called **Norwid** and has a new look: light skin, slim build, narrow face with a defined jaw, dark-blond wavy hair with a middle part, light eyes, thin mustache, light stubble, calm and serious.
- **Kacper**: no glasses, light blond hair, braces (visible when he is angry or grinning), and taller than the others.
- **Marcin** now wears the old shift-boss look (white helmet with a red stripe, mustache, dark jacket with a red collar) and still has his coffee mug.

## Patch 1.5.1

- **Sound on phones fixed.** The intro and the game now share one audio channel, it is unlocked on the first tap, and on iPhone the page switches to "playback" mode so sound works even with the silent switch on. (If you had sound off before 1.4, turn it on with the speaker button in the top bar.)
- **Own warehouse mark** — "NIGHT SHIFT · SORTOWNIA PL-BB": a red badge with an open parcel. It is on the wall, on parcels on the belt, shelves, pallets, roll cages, carried boxes, forklift loads and in the intro.

## Sorting update 1.5

- Three roll cages on the warehouse floor: **KRAKÓW**, **KATOWICE**, **WROCŁAW**, each with its own colour.
- Hired workers take a parcel straight off the belt (it disappears from the conveyor), carry it with a destination tag in the cage's colour and put it in the right cage.
- A full cage (9 parcels) rolls out to the dock and comes back empty.
- New record "Рассортировано бригадой" and achievement "Сортировщик года" (500 parcels).

## First shift update 1.4

- **Intro cutscene** on the first visit and after a progress reset: 21:58, a doorbell rings, you open the door, there is a small parcel on the threshold. Open it — inside is a letter saying you've been hired for the night shift. Type your name, sign, get stamped, and the shift begins.
- All intro sounds (doorbell, lock, door creak, tape rip, paper, signature, stamp, fanfare) are synthesized with Web Audio — no audio files. Because browsers block sound until the first click, the intro starts with a "Начать" button.
- Your **name** is used in the game: in the top bar, in the shift report, and the bosses address you by name.
- Settings: change the name, or replay the intro. Players who already had progress before 1.4 don't get the intro forced on them.
- "Пропустить" skips straight to the letter.

New file: `intro.js` (loaded before `game.js`).

## Live warehouse update 1.3

The warehouse now reacts to everything you buy:
- **Every upgrade is visible on the scene:** a display on the scanner gate (and a hazard-striped frame at level 5), a faster belt, an ENERGY fridge, a SORT machine with diverter arm, forklifts driving pallets (a second one at level 8), a double-beam ring scanner, a foreman with a clipboard, and a palletizing robot. Buying an upgrade highlights it on the scene.
- **Workers actually work:** hired workers (up to 6 on screen) walk to the belt, pick up boxes, carry them to the shelves or outbound, and grab an energy drink if the fridge is there. Energy drinks make them walk faster. During a breakdown they run to fix the belt, and they cheer when you beat a boss.
- **Boxes reach the outbound pallet**, which ships every 9 boxes ("ПАЛЛЕТ" counter, new achievement).
- **"Shifts without accidents"** sign that resets when the conveyor breaks.

New boss fight:
- Three bosses with their own look and lines: **Norwid** (shift manager), **Kacper** (regional manager), **Marcin** (logistics director). After all three they come back for a rematch (Norwid II, Kacper II…).
- The boss walks onto the line with an HP bar and speech bubbles. You throw reports at him with the big button, Space, or by clicking him. His face changes as he loses.
- **Kacper** throws urgent tasks: click them for +2 s and double damage, miss one and lose 3 s.
- **Marcin** takes coffee breaks: reports don't count while he drinks.
- Boss HP and reward scale with your warehouse, so fights stay ~15–30 seconds at every stage.
- Bosses panel with portrait, traits and a roster of who is beaten.

## Gameplay update 1.2

Gameplay:
- **Shifts.** One real second = one minute in the warehouse; a night shift (22:00–06:00) lasts 8 real minutes and ends with a report and a 10% shift bonus.
- **Timed supervisor check.** The boss now gives you 30 seconds; automation chips away at his HP too. Fail and he comes back in 20 seconds. Six named bosses, then endless auditors.
- **Combo.** Fast clicking builds a combo of up to +50% pay.
- **Rush parcels.** Every 40–85 seconds an urgent parcel pops up on the scene — catch it within 7 seconds for a big bonus.
- **Conveyor breakdown** can now be repaired by hand (8 clicks) instead of just waiting.
- **4 new upgrades** unlocked by level: forklift (lvl 5), ring scanner (lvl 6), experienced foreman +10% automation (lvl 8), palletizing robot (lvl 12).
- **Buy ×1 / ×10 / MAX.**
- **Offline income:** while you are away the crew keeps working at 50% speed, up to 4 hours.
- 14 achievements with progress bars (was 4), a new event "Black Friday", more personal records.
- **Save code:** export/import progress between devices in Settings.
- Real sound effects (Web Audio, off by default).
- Space / Enter scans a parcel.

Visual:
- Animated warehouse scene: boxes ride the belt, the scanner flashes on every scan, crew grows as you hire workers, the belt stops during a breakdown.
- Hand-drawn line icons instead of emoji.
- Larger, more readable text; floating "+zł" numbers; modal windows instead of browser `confirm()`.
- On phones the upgrades panel now sits right under the sorting line.
- New favicon (the old file was empty).

Fixes:
- The "Модернизация" menu link pointed to a missing anchor.
- Upgrade buttons were rebuilt every 5 seconds, which could swallow clicks; they also enabled late when money arrived.
- After buying an upgrade, pressing Space no longer buys it again.
- Income no longer stops when the browser tab is in the background.
- Horizontal scrolling on narrow phones removed.

Saves from 1.0–1.1 are migrated automatically (same `localStorage` key).

## Visual update 1.1

- Added a compact warehouse navigation rail.
- Refined the industrial dark theme, lighting, panels, controls and responsive layout.
- Improved warehouse scene depth and visual hierarchy.
- Kept the existing game mechanics and browser save format.

## What works in this version

- Responsive industrial warehouse interface.
- Click-to-sort gameplay and random parcel types.
- Upgrade shop and automatic production.
- XP, levels and employee ranks.
- Random warehouse events, rush parcels and click combos.
- Timed supervisor challenge / boss rewards.
- 8-minute shifts with end-of-shift reports.
- Achievements and local records.
- Browser-based autosave, offline income and a save code for moving between devices.

## Important limitations

This is a complete playable **single-player MVP**, not yet a multi-user online game:
- Save data lives in the current browser on the current device.
- The leaderboard is local, not global.
- There is no account registration or cloud sync yet (the save code is a manual workaround).
- No game server is required for this version.

For accounts, cross-device saves and a global leaderboard, connect a backend such as Supabase. Do not put service-role keys or private secrets in browser JavaScript. Use only a public anon/publishable key with Row Level Security enabled, and validate important rewards server-side (for example with Supabase Edge Functions) before launching a competitive leaderboard.

## Project structure

```text
dpd-warehouse-tycoon/
├── index.html
├── styles.css
├── i18n.js
├── intro.js
├── game.js
├── README.md
└── assets/
    ├── icon-32.png          (browser tab icon)
    ├── icon-192.png         (Android / large icon)
    ├── apple-touch-icon.png (iPhone home screen)
    └── avatar.png           (round avatar in the top bar)
```

## Branding note

This is an unofficial fan-made project and is not affiliated with, endorsed by, or sponsored by DPD. The DPD name and trademarks belong to their respective owners.
