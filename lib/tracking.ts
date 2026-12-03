import { randomInt } from "node:crypto";
import type { Shipment } from "../db/schema.js";

export const DAY_MS = 24 * 60 * 60 * 1000;
export const LAST_STAGE = 4; // origin, 3 checkpoints, destination
export const CUSTOMS_STATUS = "Held for Custom Clearance";

export type Scope = "international" | "local";

export interface StageView {
  index: number;
  location: string;
  kind: "origin" | "checkpoint" | "destination";
  title: string;
  description: string;
  state: "done" | "current" | "upcoming";
  reachedAt: string | null;
}

export interface Progress {
  currentStage: number;
  currentLocation: string;
  status: string;
  statusDetail: string;
  percent: number;
  nextUpdateAt: string | null;
  lastUpdatedAt: string;
  onHold: boolean;
  stages: StageView[];
}

export function routeOf(s: Pick<Shipment, "origin" | "checkpoints" | "destination">): string[] {
  return [s.origin, ...(s.checkpoints ?? []).slice(0, 3), s.destination];
}

/** Stage index the parcel is at right now, given its anchor and the clock. */
export function currentStageOf(
  s: Pick<Shipment, "anchorStage" | "anchorAt" | "onHold">,
  now = Date.now(),
): number {
  const anchor = clampStage(s.anchorStage);
  if (s.onHold) return anchor;
  const elapsed = Math.max(0, now - new Date(s.anchorAt).getTime());
  return Math.min(LAST_STAGE, anchor + Math.floor(elapsed / DAY_MS));
}

export function clampStage(n: number): number {
  return Math.max(0, Math.min(LAST_STAGE, Math.trunc(Number(n) || 0)));
}

function stageCopy(scope: Scope, index: number, location: string, destination: string) {
  if (index === 0) {
    return {
      title: "Shipment picked up",
      description:
        scope === "international"
          ? `Package received at the origin export facility in ${location}.`
          : `Package collected and checked in at the ${location} depot.`,
    };
  }
  if (index === LAST_STAGE) {
    return {
      title: CUSTOMS_STATUS,
      description: `Arrived in ${destination}. The package is held for custom clearance before release to the recipient.`,
    };
  }
  return {
    title: scope === "international" ? `In transit — ${location}` : `Arrived at ${location} hub`,
    description:
      scope === "international"
        ? `Processed through the transit gateway in ${location} and dispatched onward.`
        : `Sorted at the ${location} distribution hub and loaded for the next leg.`,
  };
}

export function progressOf(s: Shipment, now = Date.now()): Progress {
  const scope = (s.scope === "local" ? "local" : "international") as Scope;
  const route = routeOf(s);
  const current = currentStageOf(s, now);
  const anchor = clampStage(s.anchorStage);
  const anchorAt = new Date(s.anchorAt).getTime();
  const createdAt = new Date(s.createdAt).getTime();

  const reachedAt = (k: number): number => {
    if (k > anchor) return anchorAt + (k - anchor) * DAY_MS;
    if (k === anchor) return anchorAt;
    return Math.min(createdAt + k * DAY_MS, anchorAt);
  };

  const stages: StageView[] = route.map((location, index) => {
    const copy = stageCopy(scope, index, location, s.destination);
    return {
      index,
      location,
      kind: index === 0 ? "origin" : index === LAST_STAGE ? "destination" : "checkpoint",
      ...copy,
      state: index < current ? "done" : index === current ? "current" : "upcoming",
      reachedAt: index <= current ? new Date(reachedAt(index)).toISOString() : null,
    };
  });

  const cur = stages[current];
  const nextUpdateAt =
    !s.onHold && current < LAST_STAGE
      ? new Date(anchorAt + (current - anchor + 1) * DAY_MS).toISOString()
      : null;

  return {
    currentStage: current,
    currentLocation: cur.location,
    status: current === LAST_STAGE ? CUSTOMS_STATUS : current === 0 ? "Picked up" : "In transit",
    statusDetail: cur.description,
    percent: Math.round((current / LAST_STAGE) * 100),
    nextUpdateAt,
    lastUpdatedAt: new Date(reachedAt(current)).toISOString(),
    onHold: s.onHold,
    stages,
  };
}

/** e.g. WL482193605IN (international) or WL482193605LC (local). */
export function generateTrackingNumber(scope: Scope): string {
  let digits = "";
  for (let i = 0; i < 9; i++) digits += randomInt(0, 10).toString();
  return `WL${digits}${scope === "international" ? "IN" : "LC"}`;
}

export function normalizeTrackingNumber(raw: string): string {
  return raw.replace(/[\s-]/g, "").toUpperCase();
}
