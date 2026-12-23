# Kleiderschrank

A web app for a personal wardrobe: see every piece of clothing, swipe through outfits ("fits") and save the ones you like. Mobile first, dark UI, no account needed.

## Features

- **Fits**: four rows (jacket, top, trousers, shoes). Swipe a row, or use the arrows or arrow keys, to switch pieces. Shuffle mixes all rows; the lock on a row keeps it while shuffling. Save a fit under a name.
- **Schrank**: all items grouped by type, with filters. Tap an item for its details, to add a photo, or to try it on in the current fit.
- **Gespeichert**: saved fits; put one on again or delete it (with undo).
- Items without a photo are drawn in their real colours, based on the sheet's category, colour and notes.
- Items marked "Zu eng" / "Zu weit" or with a status other than "Habe ich" stay out of the fit builder.

## Data

The clothes list comes from the **Kleiderschrank** Claude Sheet (columns Teil, Status, Kategorie, Farbe, Grösse, Marke, Sitz, Notiz).

- A snapshot ships with the app in `src/data/seed.ts`.
- To update it without a code change: download the sheet as CSV, then in the app open Schrank > Daten > CSV auswählen. Ids come from name and colour, so photos and saved fits stay attached.
- Saved fits, the current fit and the imported list live in `localStorage`; photos (scaled down to JPEG) in IndexedDB. Everything stays on the device. Schrank > Daten can save and restore a backup file to move it to another device.

See [docs/decisions/001-device-storage.md](docs/decisions/001-device-storage.md) for why there is no server.

## Development

Requires Node.js 22 or newer.

```bash
npm install
npm run dev        # http://localhost:5173
```

| Script              | What it does                    |
| ------------------- | ------------------------------- |
| `npm run dev`       | Dev server with hot reload      |
| `npm run build`     | Type check and production build |
| `npm run preview`   | Serve the production build      |
| `npm test`          | Unit tests (Vitest)             |
| `npm run lint`      | ESLint                          |
| `npm run typecheck` | TypeScript                      |
| `npm run format`    | Prettier                        |

No environment variables are needed.

## Deployment

GitHub Actions (`.github/workflows/ci.yml`) lints, type checks, tests and builds every pull request and every push to `main`. Pushes to `main` are deployed to GitHub Pages.

One-time setup: in the repository on GitHub, open Settings > Pages and set Source to **GitHub Actions**.

On a phone, open the Pages URL and use "Add to Home Screen" to get it as an app.

## Stack

React 19, TypeScript (strict), Vite, Tailwind CSS 4, Zod for validating stored and imported data, idb-keyval for IndexedDB, lucide-react icons, Vitest.
