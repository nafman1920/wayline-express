import { Hono, type Context as HonoContext } from "hono";
import { getCookie } from "hono/cookie";
import { getIdentityConfig } from "@netlify/identity";
import { asc, desc, eq, sql } from "drizzle-orm";
import { db } from "../../db/index.js";
import { admins, shipments, type NewShipment, type Shipment } from "../../db/schema.js";
import {
  clampStage,
  currentStageOf,
  generateTrackingNumber,
  normalizeTrackingNumber,
  progressOf,
  type Scope,
} from "../../lib/tracking.js";

type AdminUser = { id: string; email: string };
type Env = { Variables: { admin: AdminUser } };

const app = new Hono<Env>();

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const str = (v: unknown, max = 500) => (typeof v === "string" ? v.trim().slice(0, max) : "");

function parseShipmentInput(body: any): { data?: Omit<NewShipment, "trackingNumber">; errors?: Record<string, string> } {
  const errors: Record<string, string> = {};
  const scope: Scope = body?.scope === "local" ? "local" : "international";
  const checkpoints = Array.isArray(body?.checkpoints) ? body.checkpoints.map((c: unknown) => str(c, 120)) : [];
  const parsedWeight = Number(body?.weightKg);
  const parsedPieces = Number(body?.pieces);
  const weightKg = Number.isFinite(parsedWeight) ? Math.max(0, parsedWeight) : 0;
  const piecesValue = Number.isFinite(parsedPieces) ? Math.trunc(parsedPieces) : 1;

  const data = {
    scope,
    service: str(body?.service, 60) || "Standard",
    country: scope === "local" ? str(body?.country, 120) || null : null,
    senderName: str(body?.senderName, 160),
    senderPhone: str(body?.senderPhone, 60),
    senderEmail: str(body?.senderEmail, 160),
    senderAddress: str(body?.senderAddress, 400),
    recipientName: str(body?.recipientName, 160),
    recipientPhone: str(body?.recipientPhone, 60),
    recipientEmail: str(body?.recipientEmail, 160),
    recipientAddress: str(body?.recipientAddress, 400),
    emailNotifications: body?.emailNotifications === true,
    packageDescription: str(body?.packageDescription, 400),
    packageType: str(body?.packageType, 60) || "Parcel",
    weightKg,
    pieces: Math.max(1, piecesValue),
    dimensions: str(body?.dimensions, 80),
    declaredValue: str(body?.declaredValue, 80),
    origin: str(body?.origin, 120),
    destination: str(body?.destination, 120),
    checkpoints,
    notes: str(body?.notes, 1000),
  };

  if (!data.senderName) errors.senderName = "Sender name is required.";
  if (!data.recipientName) errors.recipientName = "Recipient name is required.";
  if (data.emailNotifications && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.recipientEmail)) {
    errors.recipientEmail = "A valid recipient email is required for email notifications.";
  }
  if (!data.packageDescription) errors.packageDescription = "Describe the package contents.";
  if (!data.origin) errors.origin = `Pickup ${scope === "local" ? "city" : "country"} is required.`;
  if (!data.destination) errors.destination = `Destination ${scope === "local" ? "city" : "country"} is required.`;
  if (scope === "local" && !data.country) errors.country = "Country of operation is required for local shipments.";
  if (checkpoints.length !== 3 || checkpoints.some((c: string) => !c)) {
    errors.checkpoints = `Choose exactly three transit ${scope === "local" ? "cities" : "countries"}.`;
  }

  return Object.keys(errors).length ? { errors } : { data };
}

function adminView(s: Shipment) {
  return { ...s, progress: progressOf(s) };
}

/** What a customer sees: no phone numbers, emails, or internal notes. */
function publicView(s: Shipment) {
  return {
    trackingNumber: s.trackingNumber,
    scope: s.scope,
    service: s.service,
    country: s.country,
    senderName: s.senderName,
    recipientName: s.recipientName,
    packageDescription: s.packageDescription,
    packageType: s.packageType,
    weightKg: s.weightKg,
    pieces: s.pieces,
    dimensions: s.dimensions,
    origin: s.origin,
    destination: s.destination,
    createdAt: s.createdAt,
    progress: progressOf(s),
  };
}

/* ------------------------------------------------------------------ */
/* Auth: verify the Netlify Identity session, then check admin access  */
/* ------------------------------------------------------------------ */

const tokenCache = new Map<string, { user: any; expires: number }>();

function identityUrl(c: HonoContext) {
  // Verify against the same site origin the browser signed in on (production, preview, or branch deploy).
  const u = new URL(c.req.url);
  const host = c.req.header("x-forwarded-host") ?? u.host;
  const proto = c.req.header("x-forwarded-proto") ?? u.protocol.replace(":", "");
  if (!/^(localhost|127\.0\.0\.1)(:|$)/.test(host)) return `${proto}://${host}/.netlify/identity`;
  try {
    const cfg = getIdentityConfig();
    if (cfg?.url) return cfg.url.replace(/\/$/, "");
  } catch {}
  return `${proto}://${host}/.netlify/identity`;
}

async function identityUser(c: HonoContext): Promise<any | null> {
  const auth = c.req.header("authorization");
  const token = auth?.startsWith("Bearer ") ? auth.slice(7) : getCookie(c, "nf_jwt");
  if (!token) return null;

  const cached = tokenCache.get(token);
  if (cached && cached.expires > Date.now()) return cached.user;

  const res = await fetch(`${identityUrl(c)}/user`, { headers: { authorization: `Bearer ${token}` } });
  if (!res.ok) return null;
  const user = await res.json();
  if (tokenCache.size > 500) tokenCache.clear();
  tokenCache.set(token, { user, expires: Date.now() + 60_000 });
  return user;
}

/**
 * Admin access rules:
 *  - a user listed in the admins table, or
 *  - a user with the "admin" role in Netlify Identity, or
 *  - the very first user to sign in while the admins table is empty (claims ownership).
 */
async function resolveAdmin(user: any): Promise<AdminUser | null> {
  const id = String(user?.id ?? "");
  const email = String(user?.email ?? "");
  if (!id) return null;

  const [existing] = await db.select().from(admins).where(eq(admins.userId, id)).limit(1);
  if (existing) return { id, email };

  const roles: unknown = user?.app_metadata?.roles;
  if (Array.isArray(roles) && roles.includes("admin")) {
    await db.insert(admins).values({ userId: id, email }).onConflictDoNothing();
    return { id, email };
  }

  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(admins);
  if (count === 0) {
    await db.insert(admins).values({ userId: id, email }).onConflictDoNothing();
    return { id, email };
  }
  return null;
}

app.use("/api/admin/*", async (c, next) => {
  const user = await identityUser(c);
  if (!user) return c.json({ error: "Please sign in." }, 401);
  const admin = await resolveAdmin(user);
  if (!admin) return c.json({ error: "This account does not have admin access." }, 403);
  c.set("admin", admin);
  await next();
});

/* ------------------------------------------------------------------ */
/* Public tracking                                                     */
/* ------------------------------------------------------------------ */

app.get("/api/track/:number", async (c) => {
  const number = normalizeTrackingNumber(c.req.param("number"));
  const [s] = await db.select().from(shipments).where(eq(shipments.trackingNumber, number)).limit(1);
  if (!s) return c.json({ error: "No shipment found with that tracking number." }, 404);
  c.header("Cache-Control", "no-store");
  return c.json(publicView(s));
});

/* ------------------------------------------------------------------ */
/* Admin API                                                           */
/* ------------------------------------------------------------------ */

app.get("/api/admin/me", (c) => c.json(c.get("admin")));

app.get("/api/admin/admins", async (c) => {
  const rows = await db.select().from(admins).orderBy(asc(admins.email));
  return c.json(rows);
});

app.post("/api/admin/admins/invite", async (c) => {
  const token = process.env.NETLIFY_IDENTITY_ADMIN_TOKEN;
  if (!token) return c.json({ error: "Admin invitations are not configured. Set NETLIFY_IDENTITY_ADMIN_TOKEN in Netlify." }, 503);

  const body = await c.req.json().catch(() => ({}));
  const email = str(body?.email, 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return c.json({ error: "Enter a valid email address." }, 422);

  const [existing] = await db.select().from(admins).where(eq(admins.email, email)).limit(1);
  if (existing) return c.json({ error: "This account is already an administrator or has a pending invite." }, 409);

  const identityBase = identityUrl(c);
  const headers = { authorization: `Bearer ${token}`, "content-type": "application/json" };
  const invitation = await fetch(`${identityBase}/invite`, {
    method: "POST",
    headers,
    body: JSON.stringify({ email }),
  });
  if (!invitation.ok) {
    const detail = await invitation.json().catch(() => ({}));
    return c.json({ error: detail?.msg ?? detail?.error_description ?? "Netlify Identity could not send the invitation." }, 502);
  }

  const invitedUser = await invitation.json();
  if (typeof invitedUser?.id !== "string") {
    return c.json({ error: "Netlify Identity accepted the invitation but returned no user ID." }, 502);
  }

  const roles: unknown = invitedUser?.app_metadata?.roles;
  const updatedUser = await fetch(`${identityBase}/admin/users/${encodeURIComponent(invitedUser.id)}`, {
    method: "PUT",
    headers,
    body: JSON.stringify({
      app_metadata: {
        ...(invitedUser.app_metadata ?? {}),
        roles: [...new Set([...(Array.isArray(roles) ? roles.filter((role): role is string => typeof role === "string") : []), "admin"])],
      },
    }),
  });
  if (!updatedUser.ok) {
    const detail = await updatedUser.json().catch(() => ({}));
    return c.json({ error: detail?.msg ?? detail?.error_description ?? "The invitation was sent, but admin access could not be assigned." }, 502);
  }

  const [created] = await db.insert(admins).values({ userId: invitedUser.id, email }).returning();
  return c.json(created, 201);
});

app.delete("/api/admin/admins/:userId", async (c) => {
  const userId = c.req.param("userId");
  if (userId === c.get("admin").id) return c.json({ error: "You cannot remove your own administrator access." }, 422);

  const [target] = await db.select().from(admins).where(eq(admins.userId, userId)).limit(1);
  if (!target) return c.json({ error: "Administrator not found." }, 404);
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(admins);
  if (count <= 1) return c.json({ error: "The last administrator cannot be removed." }, 422);

  const token = process.env.NETLIFY_IDENTITY_ADMIN_TOKEN;
  if (!token) return c.json({ error: "Admin management is not configured. Set NETLIFY_IDENTITY_ADMIN_TOKEN in Netlify." }, 503);

  const identityBase = identityUrl(c);
  const headers = { authorization: `Bearer ${token}`, "content-type": "application/json" };
  const userResponse = await fetch(`${identityBase}/admin/users/${encodeURIComponent(userId)}`, { headers });
  if (!userResponse.ok) {
    const detail = await userResponse.json().catch(() => ({}));
    return c.json({ error: detail?.msg ?? detail?.error_description ?? "Netlify Identity could not load this user." }, 502);
  }
  const identityAccount = await userResponse.json();
  const roles: unknown = identityAccount?.app_metadata?.roles;
  const remainingRoles = Array.isArray(roles)
    ? roles.filter((role): role is string => typeof role === "string" && role !== "admin")
    : [];
  const updateResponse = await fetch(`${identityBase}/admin/users/${encodeURIComponent(userId)}`, {
    method: "PUT",
    headers,
    body: JSON.stringify({ app_metadata: { ...(identityAccount.app_metadata ?? {}), roles: remainingRoles } }),
  });
  if (!updateResponse.ok) {
    const detail = await updateResponse.json().catch(() => ({}));
    return c.json({ error: detail?.msg ?? detail?.error_description ?? "Netlify Identity could not revoke this user's admin role." }, 502);
  }

  await db.delete(admins).where(eq(admins.userId, userId));
  return c.json({ ok: true });
});

app.get("/api/admin/shipments", async (c) => {
  const rows = await db.select().from(shipments).orderBy(desc(shipments.createdAt)).limit(1000);
  return c.json(rows.map(adminView));
});

app.post("/api/admin/shipments", async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const { data, errors } = parseShipmentInput(body);
  if (errors) return c.json({ error: "Please fix the highlighted fields.", fields: errors }, 422);

  for (let attempt = 0; attempt < 5; attempt++) {
    const trackingNumber = generateTrackingNumber(data!.scope as Scope);
    const [created] = await db
      .insert(shipments)
      .values({ ...data!, trackingNumber })
      .onConflictDoNothing({ target: shipments.trackingNumber })
      .returning();
    if (created) return c.json(adminView(created), 201);
  }
  return c.json({ error: "Could not allocate a tracking number. Please try again." }, 500);
});

async function findShipment(id: string) {
  const n = Number(id);
  if (!Number.isInteger(n)) return undefined;
  const [s] = await db.select().from(shipments).where(eq(shipments.id, n)).limit(1);
  return s;
}

app.get("/api/admin/shipments/:id", async (c) => {
  const s = await findShipment(c.req.param("id"));
  if (!s) return c.json({ error: "Shipment not found." }, 404);
  return c.json(adminView(s));
});

app.put("/api/admin/shipments/:id", async (c) => {
  const s = await findShipment(c.req.param("id"));
  if (!s) return c.json({ error: "Shipment not found." }, 404);
  const body = await c.req.json().catch(() => ({}));
  const { data, errors } = parseShipmentInput(body);
  if (errors) return c.json({ error: "Please fix the highlighted fields.", fields: errors }, 422);
  // The tracking number keeps its original scope suffix; scope itself cannot change after creation.
  const { scope: _scope, ...rest } = data!;
  const notificationSettingsChanged = data!.emailNotifications !== s.emailNotifications;
  const [updated] = await db
    .update(shipments)
    .set({
      ...rest,
      ...(notificationSettingsChanged ? { lastNotifiedStage: currentStageOf(s) } : {}),
      country: s.scope === "local" ? rest.country : null,
      updatedAt: new Date(),
    })
    .where(eq(shipments.id, s.id))
    .returning();
  return c.json(adminView(updated));
});

/** Pinpoint the parcel: move it to any stage on its route, optionally holding it there. */
app.post("/api/admin/shipments/:id/location", async (c) => {
  const s = await findShipment(c.req.param("id"));
  if (!s) return c.json({ error: "Shipment not found." }, 404);
  const body = await c.req.json().catch(() => ({}));
  const stage = body?.stage === undefined ? currentStageOf(s) : clampStage(body.stage);
  const hold = Boolean(body?.hold);
  const [updated] = await db
    .update(shipments)
    .set({
      anchorStage: stage,
      anchorAt: new Date(),
      onHold: hold,
      ...(stage > s.lastNotifiedStage ? { lastNotifiedStage: stage - 1 } : {}),
      updatedAt: new Date(),
    })
    .where(eq(shipments.id, s.id))
    .returning();
  return c.json(adminView(updated));
});

app.delete("/api/admin/shipments/:id", async (c) => {
  const s = await findShipment(c.req.param("id"));
  if (!s) return c.json({ error: "Shipment not found." }, 404);
  await db.delete(shipments).where(eq(shipments.id, s.id));
  return c.json({ ok: true });
});

app.notFound((c) => c.json({ error: "Not found" }, 404));
app.onError((err, c) => {
  console.error(err);
  return c.json({ error: "Something went wrong on our side." }, 500);
});

export const config = { path: "/api/*" };
export default app;
