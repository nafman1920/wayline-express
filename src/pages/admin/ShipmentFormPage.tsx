import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ApiError, admin } from "../../lib/api";
import { COUNTRIES } from "../../lib/places";
import { groupTracking } from "../../lib/format";
import type { AdminShipment, Scope, ShipmentInput } from "../../lib/types";

const EMPTY: ShipmentInput = {
  scope: "international",
  service: "Express",
  country: "",
  senderName: "",
  senderPhone: "",
  senderEmail: "",
  senderAddress: "",
  recipientName: "",
  recipientPhone: "",
  recipientEmail: "",
  recipientAddress: "",
  emailNotifications: false,
  packageDescription: "",
  packageType: "Parcel",
  weightKg: "",
  pieces: "1",
  dimensions: "",
  declaredValue: "",
  origin: "",
  destination: "",
  checkpoints: ["", "", ""],
  notes: "",
};

function toInput(s: AdminShipment): ShipmentInput {
  const cp = [...s.checkpoints, "", "", ""].slice(0, 3) as [string, string, string];
  return {
    scope: s.scope,
    service: s.service,
    country: s.country ?? "",
    senderName: s.senderName,
    senderPhone: s.senderPhone,
    senderEmail: s.senderEmail,
    senderAddress: s.senderAddress,
    recipientName: s.recipientName,
    recipientPhone: s.recipientPhone,
    recipientEmail: s.recipientEmail,
    recipientAddress: s.recipientAddress,
    emailNotifications: s.emailNotifications,
    packageDescription: s.packageDescription,
    packageType: s.packageType,
    weightKg: s.weightKg ? String(s.weightKg) : "",
    pieces: String(s.pieces),
    dimensions: s.dimensions,
    declaredValue: s.declaredValue,
    origin: s.origin,
    destination: s.destination,
    checkpoints: cp,
    notes: s.notes,
  };
}

export function NewShipment() {
  const [created, setCreated] = useState<AdminShipment | null>(null);
  const [formKey, setFormKey] = useState(0);
  if (created) return <Created s={created} onAnother={() => { setCreated(null); setFormKey((k) => k + 1); }} />;
  return (
    <ShipmentForm
      key={formKey}
      heading="Generate a tracking number"
      sub="Fill in the shipment, choose three transit points, and a tracking number is issued instantly."
      initial={EMPTY}
      submitLabel="Generate tracking number"
      onSubmit={(body) => admin<AdminShipment>("/shipments", { method: "POST", body: JSON.stringify(body) }).then(setCreated)}
    />
  );
}

export function EditShipment() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [s, setS] = useState<AdminShipment | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    admin<AdminShipment>(`/shipments/${id}`).then(setS).catch((e) => setError(e.message));
  }, [id]);

  if (error) return <p className="rounded-md border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">{error}</p>;
  if (!s) return <div className="space-y-4"><div className="skeleton h-10 w-72" /><div className="skeleton h-96 w-full rounded-xl" /></div>;

  return (
    <ShipmentForm
      heading={`Edit ${groupTracking(s.trackingNumber)}`}
      sub="Changes appear on the public tracking page immediately. The tracking number stays the same."
      initial={toInput(s)}
      lockScope
      submitLabel="Save changes"
      backTo={`/admin/shipments/${s.id}`}
      onSubmit={(body) =>
        admin<AdminShipment>(`/shipments/${s.id}`, { method: "PUT", body: JSON.stringify(body) }).then(() => navigate(`/admin/shipments/${s.id}`))
      }
    />
  );
}

function Created({ s, onAnother }: { s: AdminShipment; onAnother: () => void }) {
  const [copied, setCopied] = useState<"" | "number" | "link">("");
  const link = `${window.location.origin}/track/${s.trackingNumber}`;
  const copy = (text: string, what: "number" | "link") =>
    navigator.clipboard.writeText(text).then(() => {
      setCopied(what);
      setTimeout(() => setCopied(""), 1800);
    });

  return (
    <div className="mx-auto max-w-3xl animate-rise">
      <div className="overflow-hidden rounded-2xl bg-ink text-paper">
        <div className="p-8 sm:p-12">
          <p className="eyebrow text-signal">Tracking number issued</p>
          <p className="mt-5 font-mono text-[clamp(1.8rem,5vw,3rem)] font-bold tracking-wider">{groupTracking(s.trackingNumber)}</p>
          <p className="mt-3 text-paper/65">
            {s.origin} → {s.checkpoints.join(" → ")} → {s.destination}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button onClick={() => copy(s.trackingNumber, "number")} className="btn btn-signal">
              {copied === "number" ? "Copied" : "Copy number"}
            </button>
            <button onClick={() => copy(link, "link")} className="btn border border-paper/25 text-paper hover:border-paper">
              {copied === "link" ? "Link copied" : "Copy tracking link"}
            </button>
            <a href={`/track/${s.trackingNumber}`} target="_blank" rel="noreferrer" className="btn border border-paper/25 text-paper hover:border-paper">
              Open customer view ↗
            </a>
          </div>
        </div>
        <div className="border-t border-paper/10 bg-paper/[0.04] px-8 py-5 text-sm text-paper/65 sm:px-12">
          The parcel starts at <strong className="text-paper">{s.origin}</strong> and moves to the next checkpoint every 24 hours until it is held for custom clearance in <strong className="text-paper">{s.destination}</strong>.
        </div>
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link to={`/admin/shipments/${s.id}`} className="btn btn-primary">Manage this shipment</Link>
        <button onClick={onAnother} className="btn btn-ghost">Create another</button>
        <Link to="/admin" className="btn btn-ghost">All shipments</Link>
      </div>
    </div>
  );
}

interface FormProps {
  heading: string;
  sub: string;
  initial: ShipmentInput;
  submitLabel: string;
  lockScope?: boolean;
  backTo?: string;
  onSubmit: (body: ShipmentInput) => Promise<unknown>;
}

function ShipmentForm({ heading, sub, initial, submitLabel, lockScope, backTo = "/admin", onSubmit }: FormProps) {
  const [v, setV] = useState<ShipmentInput>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = <K extends keyof ShipmentInput>(k: K, value: ShipmentInput[K]) => {
    setV((p) => ({ ...p, [k]: value }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: "" }));
  };
  const setCheckpoint = (i: number, value: string) => {
    const cp = [...v.checkpoints] as [string, string, string];
    cp[i] = value;
    set("checkpoints", cp);
  };

  const intl = v.scope === "international";
  const place = intl ? "country" : "city";

  function validate() {
    const e: Record<string, string> = {};
    if (!v.senderName.trim()) e.senderName = "Sender name is required.";
    if (!v.recipientName.trim()) e.recipientName = "Recipient name is required.";
    if (v.emailNotifications && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.recipientEmail.trim())) {
      e.recipientEmail = "Enter a valid recipient email for notifications.";
    }
    if (!v.packageDescription.trim()) e.packageDescription = "Describe the package contents.";
    if (!v.origin.trim()) e.origin = `Pickup ${place} is required.`;
    if (!v.destination.trim()) e.destination = `Destination ${place} is required.`;
    if (!intl && !v.country.trim()) e.country = "Country of operation is required.";
    if (v.checkpoints.some((c) => !c.trim())) e.checkpoints = `Choose all three transit ${intl ? "countries" : "cities"}.`;
    return e;
  }

  async function submit(ev: FormEvent) {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      setFormError("Please fill in the highlighted fields.");
      document.querySelector("[aria-invalid='true']")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setBusy(true);
    setFormError("");
    try {
      await onSubmit(v);
    } catch (err) {
      if (err instanceof ApiError && err.fields) setErrors(err.fields);
      setFormError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  }

  const routePreview = [
    { label: v.origin || `Pickup ${place}`, filled: !!v.origin.trim() },
    ...v.checkpoints.map((c, i) => ({ label: c || `Checkpoint ${i + 1}`, filled: !!c.trim() })),
    { label: v.destination || `Destination ${place}`, filled: !!v.destination.trim() },
  ];

  return (
    <form onSubmit={submit} noValidate className="animate-rise">
      <datalist id="countries">{COUNTRIES.map((c) => <option key={c} value={c} />)}</datalist>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link to={backTo} className="text-sm font-medium text-muted hover:text-ink">← Back</Link>
          <h1 className="display mt-2 text-3xl font-black sm:text-4xl">{heading}</h1>
          <p className="mt-2 max-w-2xl text-muted">{sub}</p>
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          {/* type */}
          <Section n="1" title="Shipment type">
            <div className="grid gap-3 sm:grid-cols-2">
              {(["international", "local"] as Scope[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  disabled={lockScope && v.scope !== s}
                  onClick={() => set("scope", s)}
                  className={`rounded-lg border-2 p-4 text-left transition disabled:opacity-40 ${v.scope === s ? "border-ink bg-white" : "border-line hover:border-ink/40"}`}
                  aria-pressed={v.scope === s}
                >
                  <p className="display font-extrabold capitalize">{s}</p>
                  <p className="mt-1 text-sm text-muted">{s === "international" ? "Across borders — route through countries. Number ends in IN." : "Within one country — route through cities. Number ends in LC."}</p>
                </button>
              ))}
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Service level">
                <select className="field" value={v.service} onChange={(e) => set("service", e.target.value)}>
                  {["Express", "Standard", "Economy", "Freight"].map((o) => <option key={o}>{o}</option>)}
                </select>
              </Field>
              {!intl && (
                <Field label="Country of operation *" error={errors.country}>
                  <input className="field" list="countries" value={v.country} onChange={(e) => set("country", e.target.value)} aria-invalid={!!errors.country} placeholder="e.g. Nigeria" />
                </Field>
              )}
            </div>
          </Section>

          {/* route */}
          <Section n="2" title="Route" hint={`Pickup, three transit ${intl ? "countries" : "cities"} and the destination. The parcel advances one stop every 24 hours.`}>
            <div className="relative space-y-3 pl-8">
              <span className="absolute bottom-6 left-[11px] top-6 w-[2px] bg-line" aria-hidden="true" />
              <RouteInput dot="origin" label={`Pickup ${place} *`} value={v.origin} onChange={(x) => set("origin", x)} error={errors.origin} list={intl ? "countries" : undefined} placeholder={intl ? "e.g. Ghana" : "e.g. Ibadan"} />
              {v.checkpoints.map((c, i) => (
                <RouteInput
                  key={i}
                  dot="checkpoint"
                  label={`Checkpoint ${i + 1} — transit ${place} *`}
                  value={c}
                  onChange={(x) => setCheckpoint(i, x)}
                  error={errors.checkpoints && !c.trim() ? " " : undefined}
                  list={intl ? "countries" : undefined}
                  placeholder={intl ? ["e.g. Portugal", "e.g. Netherlands", "e.g. Ireland"][i] : ["e.g. Oyo", "e.g. Ilorin", "e.g. Lokoja"][i]}
                />
              ))}
              <RouteInput dot="destination" label={`Destination ${place} *`} value={v.destination} onChange={(x) => set("destination", x)} error={errors.destination} list={intl ? "countries" : undefined} placeholder={intl ? "e.g. United States" : "e.g. Abuja"} />
            </div>
            {errors.checkpoints && <p className="mt-2 pl-8 text-sm text-danger">{errors.checkpoints}</p>}
            <p className="mt-4 rounded-md bg-rust/10 px-3 py-2 pl-8 text-sm text-rust">
              On arrival at the destination, customers see <strong>“Held for Custom Clearance”</strong>.
            </p>
          </Section>

          {/* parties */}
          <div className="grid gap-6 md:grid-cols-2">
            <Section n="3" title="Sender">
              <Party prefix="sender" v={v} set={set} errors={errors} />
            </Section>
            <Section n="4" title="Recipient">
              <Party prefix="recipient" v={v} set={set} errors={errors} />
              <label className="mt-4 flex items-start gap-2 text-sm text-ink-3">
                <input
                  type="checkbox"
                  checked={v.emailNotifications}
                  onChange={(e) => set("emailNotifications", e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[var(--color-ink)]"
                />
                <span>Email the recipient when the parcel reaches each route stop.</span>
              </label>
            </Section>
          </div>

          {/* package */}
          <Section n="5" title="Package details">
            <div className="grid gap-4 sm:grid-cols-6">
              <div className="sm:col-span-6">
                <Field label="Contents description *" error={errors.packageDescription}>
                  <input className="field" value={v.packageDescription} onChange={(e) => set("packageDescription", e.target.value)} aria-invalid={!!errors.packageDescription} placeholder="e.g. Hand-woven kente fabric, 3 rolls" />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field label="Package type">
                  <select className="field" value={v.packageType} onChange={(e) => set("packageType", e.target.value)}>
                    {["Parcel", "Document", "Envelope", "Box", "Pallet", "Crate"].map((o) => <option key={o}>{o}</option>)}
                  </select>
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field label="Weight (kg)">
                  <input className="field" type="number" min="0" step="0.01" value={v.weightKg} onChange={(e) => set("weightKg", e.target.value)} placeholder="4.75" />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field label="Pieces">
                  <input className="field" type="number" min="1" step="1" value={v.pieces} onChange={(e) => set("pieces", e.target.value)} />
                </Field>
              </div>
              <div className="sm:col-span-3">
                <Field label="Dimensions">
                  <input className="field" value={v.dimensions} onChange={(e) => set("dimensions", e.target.value)} placeholder="40 × 30 × 22 cm" />
                </Field>
              </div>
              <div className="sm:col-span-3">
                <Field label="Declared value">
                  <input className="field" value={v.declaredValue} onChange={(e) => set("declaredValue", e.target.value)} placeholder="USD 486.20" />
                </Field>
              </div>
            </div>
          </Section>

          <Section n="6" title="Internal notes" hint="Only visible to admins.">
            <textarea className="field min-h-24" value={v.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Handling instructions, references, payment notes…" />
          </Section>
        </div>

        {/* sticky summary */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-xl bg-ink p-6 text-paper">
            <p className="eyebrow text-paper/55">Route preview</p>
            <ol className="mt-5 space-y-0">
              {routePreview.map((r, i) => (
                <li key={i} className="relative flex gap-3 pb-4 last:pb-0">
                  {i < 4 && <span className="absolute left-[5px] top-4 h-full w-px bg-paper/20" aria-hidden="true" />}
                  <span className={`relative mt-1.5 h-[11px] w-[11px] shrink-0 rounded-full ${i === 0 ? "bg-sea" : i === 4 ? "bg-rust" : "border-2 border-signal bg-ink"}`} />
                  <div className="min-w-0">
                    <p className={`truncate text-sm font-semibold ${r.filled ? "text-paper" : "text-paper/40"}`}>{r.label}</p>
                    <p className="text-[11px] text-paper/45">
                      {i === 0 ? "Day 0 · Picked up" : i === 4 ? `Day 4 · Held for Custom Clearance` : `Day ${i} · In transit`}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="mt-6 border-t border-paper/10 pt-5">
              {formError && <p className="mb-3 text-sm text-signal">{formError}</p>}
              <button type="submit" disabled={busy} className="btn btn-signal w-full py-3">
                {busy ? "Saving…" : submitLabel}
              </button>
            </div>
          </div>
        </aside>
      </div>
    </form>
  );
}

function Section({ n, title, hint, children }: { n: string; title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-line bg-white/55 p-5 sm:p-6">
      <div className="mb-5 flex items-baseline gap-3">
        <span className="font-mono text-xs text-signal-deep">0{n}</span>
        <div>
          <h2 className="display text-lg font-extrabold">{title}</h2>
          {hint && <p className="mt-0.5 text-sm text-muted">{hint}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {error && error.trim() && <span className="mt-1 block text-sm text-danger">{error}</span>}
    </label>
  );
}

function RouteInput(props: { dot: "origin" | "checkpoint" | "destination"; label: string; value: string; onChange: (v: string) => void; error?: string; list?: string; placeholder?: string }) {
  const color = props.dot === "origin" ? "bg-sea border-sea" : props.dot === "destination" ? "bg-rust border-rust" : "bg-paper border-signal";
  return (
    <div className="relative">
      <span className={`absolute -left-8 top-[34px] h-6 w-6 rounded-full border-[3px] ${color}`} aria-hidden="true" />
      <Field label={props.label} error={props.error}>
        <input className="field" list={props.list} value={props.value} onChange={(e) => props.onChange(e.target.value)} aria-invalid={!!props.error} placeholder={props.placeholder} />
      </Field>
    </div>
  );
}

type PartyKey = "Name" | "Phone" | "Email" | "Address";
function Party({ prefix, v, set, errors }: { prefix: "sender" | "recipient"; v: ShipmentInput; set: (k: keyof ShipmentInput, val: any) => void; errors: Record<string, string> }) {
  const k = (s: PartyKey) => `${prefix}${s}` as keyof ShipmentInput;
  return (
    <div className="space-y-4">
      <Field label="Full name *" error={errors[k("Name")]}>
        <input className="field" value={v[k("Name")] as string} onChange={(e) => set(k("Name"), e.target.value)} aria-invalid={!!errors[k("Name")]} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Phone">
          <input className="field" type="tel" value={v[k("Phone")] as string} onChange={(e) => set(k("Phone"), e.target.value)} />
        </Field>
        <Field label="Email" error={errors[k("Email")]}>
          <input className="field" type="email" value={v[k("Email")] as string} onChange={(e) => set(k("Email"), e.target.value)} aria-invalid={!!errors[k("Email")]} />
        </Field>
      </div>
      <Field label="Address">
        <textarea className="field min-h-20" value={v[k("Address")] as string} onChange={(e) => set(k("Address"), e.target.value)} />
      </Field>
    </div>
  );
}
