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
- Random warehouse events.
- Supervisor challenge / boss rewards.
- Achievements and local records.
- Browser-based autosave.

## Important limitations

This is a complete playable **single-player MVP**, not yet a multi-user online game:
- Save data lives in the current browser on the current device.
- The leaderboard is local, not global.
- There is no account registration or cloud sync yet.
- No game server is required for this version.

For accounts, cross-device saves and a global leaderboard, connect a backend such as Supabase. Do not put service-role keys or private secrets in browser JavaScript. Use only a public anon/publishable key with Row Level Security enabled, and validate important rewards server-side (for example with Supabase Edge Functions) before launching a competitive leaderboard.

## Project structure

```text
dpd-warehouse-tycoon/
├── index.html
├── styles.css
├── game.js
├── README.md
└── assets/
    └── favicon.svg
```

## Branding note

This is an unofficial fan-made project and is not affiliated with, endorsed by, or sponsored by DPD. The DPD name and trademarks belong to their respective owners.
