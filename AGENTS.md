# AGENTS.md

Wayline Express is a shipment tracking site: a public tracking page plus an admin console that issues tracking numbers and controls each parcel's location. See README.md for the product rules.

## Architecture

- **No full-stack framework.** Vite builds a static React SPA into `dist/`. All backend code is one Netlify Server (`netlify/server/index.ts`, a Hono app) mounted on `/api/*` via `export const config`.
- SPA routes are served by narrow redirects in `netlify.toml` (`/track`, `/track/*`, `/admin`, `/admin/*`). **Never add a `/*` catch-all** — it would swallow `/api/*` before it reaches the server.
- Data lives in Netlify Database (Postgres) through Drizzle (`drizzle-orm@beta` / `drizzle-kit@beta` — the Netlify adapter only exists on the beta line).

## Key directories

- `src/pages/` — `Home`, `Track` (public), `admin/` (`Login`, `Layout` = access gate + shell, `Dashboard`, `ShipmentFormPage` = create/edit, `ShipmentDetail` = pinpoint location)
- `src/components/` — shared UI; `RouteRail` renders the five-stop route and becomes clickable in admin mode via `onSelect`
- `src/lib/` — API client (`api.ts`), shared client types, formatting, country list
- `lib/tracking.ts` — **server-side source of truth** for stage progression, status copy, and tracking-number generation
- `db/schema.ts` — `shipments` and `admins` tables; migrations in `netlify/database/migrations/`

## Non-obvious decisions

- **Progress is computed, not stored per scan.** A shipment stores `anchorStage`, `anchorAt`, and `onHold`. Current stage = `anchorStage + floor((now - anchorAt) / 24h)`, capped at 4, unless `onHold`. Moving a parcel just resets the anchor. There's no cron job; every read computes the current state. Scan timestamps in the history are derived in `progressOf()`.
- Stage 4 (destination) always shows the status "Held for Custom Clearance", for local shipments too — the owner asked for this.
- The route is always exactly 3 checkpoints; the server rejects anything else.
- **Admin auth:** the browser signs in with `@netlify/identity`, which sets the `nf_jwt` cookie. The server checks that token against `<request origin>/.netlify/identity/user` (cached 60 s). Access is granted if the user is in the `admins` table, has the Identity `admin` role, or is the first user to sign in while `admins` is empty (owner claim).
- The public endpoint (`GET /api/track/:number`) leaves out phone numbers, emails, addresses, declared value, and internal notes. Keep it that way.
- A shipment's scope (international/local) can't be changed after creation, because the tracking-number suffix (`IN`/`LC`) encodes it.
- Identity was enabled with the skill's enable script; Identity does not run under `netlify dev`.

## Conventions

- TypeScript everywhere; server-side relative imports use `.js` extensions.
- Styling: Tailwind v4 with theme tokens in `src/index.css` (`ink`, `paper`, `signal`, `rust`, `sea`) and component classes (`btn`, `btn-primary`, `field`, `label`, `eyebrow`, `display`). Fonts: Archivo (display), Instrument Sans (body), JetBrains Mono (tracking numbers).
- Images go through the Image CDN: `/.netlify/images?url=/img/<file>&w=<width>&fm=webp`.
