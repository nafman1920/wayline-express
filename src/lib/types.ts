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

export interface PublicShipment {
  trackingNumber: string;
  scope: Scope;
  service: string;
  country: string | null;
  senderName: string;
  recipientName: string;
  packageDescription: string;
  packageType: string;
  weightKg: number;
  pieces: number;
  dimensions: string;
  origin: string;
  destination: string;
  createdAt: string;
  progress: Progress;
}

export interface ShipmentInput {
  scope: Scope;
  service: string;
  country: string;
  senderName: string;
  senderPhone: string;
  senderEmail: string;
  senderAddress: string;
  recipientName: string;
  recipientPhone: string;
  recipientEmail: string;
  recipientAddress: string;
  emailNotifications: boolean;
  packageDescription: string;
  packageType: string;
  weightKg: string;
  pieces: string;
  dimensions: string;
  declaredValue: string;
  origin: string;
  destination: string;
  checkpoints: [string, string, string];
  notes: string;
}

export interface AdminShipment extends Omit<PublicShipment, "country"> {
  id: number;
  country: string | null;
  senderPhone: string;
  senderEmail: string;
  senderAddress: string;
  recipientPhone: string;
  recipientEmail: string;
  recipientAddress: string;
  emailNotifications: boolean;
  declaredValue: string;
  checkpoints: string[];
  anchorStage: number;
  anchorAt: string;
  onHold: boolean;
  lastNotifiedStage: number;
  notes: string;
  updatedAt: string;
}
