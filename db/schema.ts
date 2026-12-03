import { pgTable, serial, text, timestamp, integer, real, boolean, jsonb } from "drizzle-orm/pg-core";

/**
 * One row per parcel. The route is always:
 *   origin (stage 0) → checkpoints[0..2] (stages 1–3) → destination (stage 4)
 * The current stage is derived from anchorStage/anchorAt: it advances one
 * stage every 24 hours after anchorAt unless onHold is true.
 */
export const shipments = pgTable("shipments", {
  id: serial().primaryKey(),
  trackingNumber: text("tracking_number").notNull().unique(),
  scope: text().notNull(), // "international" | "local"
  service: text().notNull().default("Standard"),
  country: text(), // country of operation for local shipments

  senderName: text("sender_name").notNull(),
  senderPhone: text("sender_phone").notNull().default(""),
  senderEmail: text("sender_email").notNull().default(""),
  senderAddress: text("sender_address").notNull().default(""),

  recipientName: text("recipient_name").notNull(),
  recipientPhone: text("recipient_phone").notNull().default(""),
  recipientEmail: text("recipient_email").notNull().default(""),
  recipientAddress: text("recipient_address").notNull().default(""),
  emailNotifications: boolean("email_notifications").notNull().default(false),
  lastNotifiedStage: integer("last_notified_stage").notNull().default(-1),

  packageDescription: text("package_description").notNull(),
  packageType: text("package_type").notNull().default("Parcel"),
  weightKg: real("weight_kg").notNull().default(0),
  pieces: integer().notNull().default(1),
  dimensions: text().notNull().default(""),
  declaredValue: text("declared_value").notNull().default(""),

  origin: text().notNull(),
  destination: text().notNull(),
  checkpoints: jsonb().$type<string[]>().notNull(),

  anchorStage: integer("anchor_stage").notNull().default(0),
  anchorAt: timestamp("anchor_at", { withTimezone: true }).notNull().defaultNow(),
  onHold: boolean("on_hold").notNull().default(false),

  notes: text().notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Netlify Identity users allowed into the admin console. */
export const admins = pgTable("admins", {
  userId: text("user_id").primaryKey(),
  email: text().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Shipment = typeof shipments.$inferSelect;
export type NewShipment = typeof shipments.$inferInsert;
