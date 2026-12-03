import { eq } from "drizzle-orm";
import { schedule } from "@netlify/functions";
import { db } from "../../db/index.js";
import { shipments, type Shipment } from "../../db/schema.js";
import { currentStageOf, progressOf } from "../../lib/tracking.js";

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]!);
}

async function sendEmail(shipment: Shipment, stage: number) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.NOTIFICATION_FROM_EMAIL;
  if (!apiKey || !from) throw new Error("Set RESEND_API_KEY and NOTIFICATION_FROM_EMAIL to enable email notifications.");

  const stop = progressOf(shipment).stages[stage];
  const siteUrl = (process.env.URL ?? process.env.DEPLOY_PRIME_URL ?? "").replace(/\/$/, "");
  const trackingUrl = `${siteUrl}/track/${encodeURIComponent(shipment.trackingNumber)}`;
  const location = escapeHtml(stop.location);
  const title = escapeHtml(stop.title);
  const trackingNumber = escapeHtml(shipment.trackingNumber);
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      authorization: `Bearer ${apiKey}`,
      "content-type": "application/json",
      "Idempotency-Key": `shipment-${shipment.id}-stage-${stage}`,
    },
    body: JSON.stringify({
      from,
      to: [shipment.recipientEmail],
      subject: `Shipment update: ${stop.title}`,
      html: `<p>Hello ${escapeHtml(shipment.recipientName)},</p><p>Your parcel <strong>${trackingNumber}</strong> reached <strong>${location}</strong>.</p><p>${title}</p><p><a href="${escapeHtml(trackingUrl)}">Track your shipment</a></p>`,
      text: `Hello ${shipment.recipientName},\n\nYour parcel ${shipment.trackingNumber} reached ${stop.location}.\n${stop.title}\n\nTrack your shipment: ${trackingUrl}`,
    }),
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Resend request failed (${response.status}): ${detail.slice(0, 500)}`);
  }
}

export const handler = schedule("0 * * * *", async () => {
  const rows = await db.select().from(shipments).where(eq(shipments.emailNotifications, true));
  let sent = 0;

  for (const shipment of rows) {
    const currentStage = currentStageOf(shipment);
    for (let stage = shipment.lastNotifiedStage + 1; stage <= currentStage; stage++) {
      try {
        await sendEmail(shipment, stage);
        await db
          .update(shipments)
          .set({ lastNotifiedStage: stage })
          .where(eq(shipments.id, shipment.id));
        shipment.lastNotifiedStage = stage;
        sent++;
      } catch (error) {
        console.error(`Email notification failed for shipment ${shipment.id}, stage ${stage}:`, error);
        break;
      }
    }
  }
  return { statusCode: 200, body: JSON.stringify({ checked: rows.length, sent }) };
});
