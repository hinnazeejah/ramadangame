# Ramadan Nights

A gentle, hand-painted storybook game for the browser. A young girl in a hijab and her small
orange cat, Mishmish, live through Ramadan one day at a time, each day in a different city.
She wakes for suhoor, prays the five daily prayers, collects dates for iftar, helps people
along the way, and ends each night at the masjid.

There's no game over, no timers to fail, and no scores on prayer.

Everything is drawn in code on Canvas 2D (no image files), and every sound is synthesized
with the Web Audio API (no audio files).

## Status

| Chapter | City | Status |
| --- | --- | --- |
| Night I | Dearborn, Michigan | ✅ playable |
| Night III – XXIX, Eid | Lahore, Istanbul, Cairo, Marrakech, Kuala Lumpur, Jakarta, Madinah, Laylatul Qadr, Makkah, Eid Morning | in progress |

## Run locally

```bash
npm install
npm run dev
```

Then open the URL Vite prints (it also listens on your LAN, so you can open it on your phone).

Useful URL flags while developing:

- `?chapter=1` jumps straight into a chapter
- `?debug` exposes `window.game` (try `game.timeScale = 4` to fast-forward)

## Controls

- **Desktop:** ← → or A / D to walk, E / Space / Enter to interact, Esc or P to pause
- **Phone:** on-screen ◀ ▶ and ✋ buttons

## Deploy

The build is a static folder (`dist/`) that works from any sub-path.

### GitHub Pages

1. Push this repository to GitHub, with your code on the `main` branch.
2. On GitHub, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Push to `main` (or run the **Deploy to GitHub Pages** workflow by hand from the **Actions** tab).
4. Your link will be `https://<your-username>.github.io/<repo-name>/`.

### Vercel

1. Sign in at vercel.com and choose **Add New… → Project**.
2. Import the GitHub repository. Vercel detects Vite; `vercel.json` already sets
   `npm run build` and the `dist` output folder.
3. Click **Deploy**. Your link will be `https://<project-name>.vercel.app`.

## Code layout

```
src/
  main.js              game loop, chapter flow, saving
  core/                util, input, audio (Web Audio), save (localStorage)
  render/              painting helpers, sky & time of day, parallax tiles,
                       cutaway buildings, character rig, cat, particles
  game/                world (camera, lighting, quests), actor, director (coroutines),
                       prayer (wudu + salah sequences), day (the shape of one day)
  chapters/            one file per chapter + shared painters and interiors
  ui/                  HUD, menus, title card, postcards, start screen
```
