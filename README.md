# Wayline Express — parcel tracking

A tracking site for international (country-to-country) and local (city-to-city within one country) shipments.

- **Customers** enter a tracking number on the public site to see the parcel's current location, its full route, scan history, and when the next scan is expected.
- **Admins** sign in to an operations console to generate tracking numbers, choose each parcel's route, and move a parcel to any point on its route at any time.

## How a shipment moves

Every shipment has a fixed five-stop route:

| Stage | Location | Customer sees |
|---|---|---|
| 0 | Pickup country / city | Picked up |
| 1–3 | Three transit countries / cities chosen by the admin | In transit |
| 4 | Destination country / city | **Held for Custom Clearance** |

The parcel advances one stop every 24 hours automatically. An admin can move it to any stop (back to pickup, any checkpoint, or the destination); the 24-hour schedule then restarts from that point. Ticking **Hold here** pauses automatic updates until the admin moves it again.

Tracking numbers look like `WL482193605IN` (international) or `WL482193605LC` (local).

## Tech

- **Frontend:** React 19 + React Router, Vite, Tailwind CSS v4 (`src/`)
- **Backend:** Netlify Server running a Hono app (`netlify/server/index.ts`) for `/api/*`
- **Database:** Netlify Database (Postgres) with Drizzle ORM (`db/`, migrations in `netlify/database/migrations/`)
- **Auth:** Netlify Identity (`@netlify/identity`) for admin sign-in
- **Images:** generated editorial photos in `public/img/`, served through the Netlify Image CDN

## Running locally

```bash
npm install
npx netlify dev --port 8889
```

Netlify Identity does not run under `netlify dev`, so admin sign-in only works on a deployed site (production or Deploy Preview). The public tracking page and API work locally.

After changing `db/schema.ts`, generate a migration:

```bash
npx drizzle-kit generate --name <describe_the_change>
```

Migrations are applied automatically by Netlify on deploy.

## First-time admin setup

1. Open `/admin/login` on the deployed site and choose **Create the admin account**.
2. Confirm your email from the message Identity sends, then sign in.
3. The first account to sign in becomes the console owner. Others are refused unless they're given the `admin` role in Netlify Identity.
4. Recommended: set Identity registration to invite-only once your account exists.

## Notifications, team access, maps, and labels

- Admins can opt a recipient into email updates on the shipment form. A Netlify scheduled function checks for newly reached stops hourly and sends email through Resend. Add `RESEND_API_KEY` and `NOTIFICATION_FROM_EMAIL` to the Netlify site environment; use a sender address verified by Resend. Text messages are not enabled.
- The **Team** page at `/admin/team` sends Netlify Identity invitations and revokes admin access. Add `NETLIFY_IDENTITY_ADMIN_TOKEN` to the Netlify site environment. It must be a bearer token for an Identity administrator and must remain valid; never put it in source control. The last administrator and the signed-in administrator cannot be removed.
- Route maps are shown on public tracking and admin shipment pages. They use OpenStreetMap tiles and Photon location search; locations are approximate and the map requires an internet connection.
- Admins can open **Print label** on a shipment page to print a 4 × 6 inch label with a Code 128 barcode.

Netlify applies database migrations during deployment; confirm the new migration appears in the deploy logs before enabling notifications. Add the notification and Identity admin environment variables in the Netlify site settings.
