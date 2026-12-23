# 001: Keep all data on the device, no server

## Context

The app has one user. The clothes list is maintained in a Claude Sheet. On top of it the app needs saved fits and a photo per item. The user asked for a web app that simply works well; a backend means an account, a database, auth and hosting costs.

## Decision

The app is a static single-page app (Vite + React) with no server:

- The clothes list ships as a snapshot of the sheet and can be refreshed by importing the sheet's CSV export.
- Saved fits and the current fit are kept in `localStorage`, validated with Zod on every read.
- Photos are scaled to at most 1280 px JPEG and kept in IndexedDB.
- A backup file (JSON with photos as data URLs) moves everything between devices.

It is hosted for free on GitHub Pages.

## Consequences

- No login, no running costs, nothing to secure on a server.
- Data does not sync between devices by itself; the backup file covers that by hand.
- Clearing the browser's site data deletes fits and photos, so the backup matters.
- If syncing becomes important, the storage functions in `src/lib/storage.ts` and `src/lib/photos.ts` are the place to swap in a hosted database (e.g. Supabase) with auth.
