import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { admin } from "../../lib/api";
import { formatDateTime, groupTracking, relativeFromNow } from "../../lib/format";
import type { AdminShipment } from "../../lib/types";
import { RouteRail } from "../../components/RouteRail";
import { StatusPill } from "../../components/StatusPill";
import { RouteMap } from "../../components/RouteMap";

export function ShipmentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [s, setS] = useState<AdminShipment | null>(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<number | null>(null);
  const [hold, setHold] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    admin<AdminShipment>(`/shipments/${id}`)
      .then((r) => {
        setS(r);
        setHold(r.onHold);
      })
      .catch((e) => setError(e.message));
  }, [id]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  async function move(stage: number, holdHere: boolean, message: string) {
    if (!s) return;
    setBusy(true);
    try {
      const r = await admin<AdminShipment>(`/shipments/${s.id}/location`, { method: "POST", body: JSON.stringify({ stage, hold: holdHere }) });
      setS(r);
      setHold(r.onHold);
      setSelected(null);
      setToast(message);
    } catch (e) {
      setToast(e instanceof Error ? e.message : "Update failed.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!s) return;
    setBusy(true);
    try {
      await admin(`/shipments/${s.id}`, { method: "DELETE" });
      navigate("/admin", { replace: true });
    } catch (e) {
      setToast(e instanceof Error ? e.message : "Delete failed.");
      setBusy(false);
    }
  }

  if (error) {
    return (
      <div className="py-16">
        <h1 className="display text-3xl font-black">Shipment not found</h1>
        <p className="mt-2 text-muted">{error}</p>
        <Link to="/admin" className="btn btn-ghost mt-6">← All shipments</Link>
      </div>
    );
  }
  if (!s) {
    return (
      <div className="space-y-6">
        <div className="skeleton h-10 w-80" />
        <div className="skeleton h-56 w-full rounded-2xl" />
        <div className="grid gap-6 md:grid-cols-3"><div className="skeleton h-48 rounded-xl" /><div className="skeleton h-48 rounded-xl" /><div className="skeleton h-48 rounded-xl" /></div>
      </div>
    );
  }

  const p = s.progress;
  const target = selected ?? p.currentStage;
  const targetStage = p.stages[target];
  const changed = selected !== null && selected !== p.currentStage;
  const holdChanged = hold !== s.onHold;

  return (
    <div className="animate-rise">
      <Link to="/admin" className="text-sm font-medium text-muted hover:text-ink">← All shipments</Link>

      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-mono text-2xl font-bold tracking-wider sm:text-3xl">{groupTracking(s.trackingNumber)}</h1>
            <button
              onClick={() => navigator.clipboard.writeText(s.trackingNumber).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); })}
              className="rounded border border-line px-2 py-1 text-xs font-medium text-ink-3 hover:border-ink"
            >
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-muted">
            <StatusPill stage={p.currentStage} onHold={s.onHold} label={p.status} />
            <span className="capitalize">{s.scope}{s.country ? ` · ${s.country}` : ""}</span>
            <span>·</span>
            <span>{s.service}</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={`/track/${s.trackingNumber}`} target="_blank" rel="noreferrer" className="btn btn-ghost">Customer view ↗</a>
          <Link to={`/admin/shipments/${s.id}/label`} className="btn btn-ghost">Print label</Link>
          <Link to={`/admin/shipments/${s.id}/edit`} className="btn btn-ghost">Edit details</Link>
          <button onClick={() => setConfirmDelete(true)} className="btn btn-danger">Delete</button>
        </div>
      </div>

      {confirmDelete && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm" role="alertdialog">
          <p className="text-danger">Delete this shipment? Customers will no longer be able to track it. This can’t be undone.</p>
          <div className="flex gap-2">
            <button onClick={() => setConfirmDelete(false)} className="btn btn-ghost py-1.5">Cancel</button>
            <button onClick={remove} disabled={busy} className="btn bg-danger py-1.5 text-paper">Delete shipment</button>
          </div>
        </div>
      )}

      {/* current position */}
      <section className="mt-8 grid gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-4">
        <Info label="Current location" value={p.currentLocation} strong />
        <Info label="Stage" value={`${p.currentStage + 1} of 5 · ${p.stages[p.currentStage].title}`} />
        <Info label="Last update" value={formatDateTime(p.lastUpdatedAt)} />
        <Info
          label="Automatic updates"
          value={s.onHold ? "Paused" : p.nextUpdateAt ? `Next ${relativeFromNow(p.nextUpdateAt)}` : "Arrived — route complete"}
          sub={!s.onHold && p.nextUpdateAt ? formatDateTime(p.nextUpdateAt) : s.onHold ? "Parcel stays put until you move it" : undefined}
        />
      </section>

      {/* pinpoint */}
      <section className="mt-6 rounded-2xl border border-line bg-white/60 p-6 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow text-signal-deep">Pinpoint location</p>
            <h2 className="display mt-1 text-2xl font-black">Move the package</h2>
            <p className="mt-1 max-w-xl text-sm text-muted">
              Click any stop to place the parcel there. It continues its 24-hour schedule from the new point unless you hold it.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button disabled={busy || p.currentStage === 0} onClick={() => move(0, hold, `Moved back to ${p.stages[0].location}.`)} className="btn btn-ghost py-2 text-xs">
              ↺ Back to pickup
            </button>
            <button disabled={busy || p.currentStage === 4} onClick={() => move(4, hold, `Moved to ${p.stages[4].location} — held for custom clearance.`)} className="btn btn-ghost py-2 text-xs">
              Send to destination →
            </button>
          </div>
        </div>

        <div className="mt-10">
          <RouteRail stages={p.stages} scope={s.scope} onSelect={(i) => setSelected(i === p.currentStage ? null : i)} selected={selected} />
        </div>
        <RouteMap stages={p.stages} country={s.scope === "local" ? s.country : null} />

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-paper-2/70 px-5 py-4">
          <div className="text-sm">
            {changed ? (
              <p>
                Move to <strong className="text-ink">{targetStage.location}</strong>{" "}
                <span className="text-muted">— customers will see “{targetStage.title}”.</span>
              </p>
            ) : (
              <p className="text-muted">Select a stop on the route above to move the package.</p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-ink-3">
              <input type="checkbox" checked={hold} onChange={(e) => setHold(e.target.checked)} className="h-4 w-4 accent-[var(--color-ink)]" />
              Hold here (pause 24-hour updates)
            </label>
            <button
              disabled={busy || (!changed && !holdChanged)}
              onClick={() =>
                changed
                  ? move(target, hold, `Package moved to ${targetStage.location}${hold ? " and held" : ""}.`)
                  : move(p.currentStage, hold, hold ? "Automatic updates paused." : "Automatic updates resumed — next scan in 24 hours.")
              }
              className="btn btn-primary"
            >
              {busy ? "Updating…" : changed ? "Move package" : "Save"}
            </button>
          </div>
        </div>
      </section>

      {/* details */}
      <section className="mt-6 grid gap-6 md:grid-cols-3">
        <Card title="Sender" rows={[["Name", s.senderName], ["Phone", s.senderPhone], ["Email", s.senderEmail], ["Address", s.senderAddress]]} />
        <Card title="Recipient" rows={[["Name", s.recipientName], ["Phone", s.recipientPhone], ["Email", s.recipientEmail], ["Address", s.recipientAddress]]} />
        <Card
          title="Package"
          rows={[
            ["Contents", s.packageDescription],
            ["Type", `${s.packageType} · ${s.pieces} pc`],
            ["Weight", s.weightKg ? `${s.weightKg} kg` : ""],
            ["Dimensions", s.dimensions],
            ["Declared value", s.declaredValue],
          ]}
        />
      </section>
      {s.notes && (
        <section className="mt-6 rounded-xl border border-dashed border-line p-5">
          <p className="eyebrow text-muted">Internal notes</p>
          <p className="mt-2 whitespace-pre-wrap text-sm text-ink-3">{s.notes}</p>
        </section>
      )}
      <p className="mt-6 text-xs text-muted">Created {formatDateTime(s.createdAt)} · Last edited {formatDateTime(s.updatedAt)}</p>

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 animate-rise rounded-lg bg-ink px-5 py-3 text-sm font-medium text-paper shadow-2xl" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}

function Info({ label, value, sub, strong }: { label: string; value: string; sub?: string; strong?: boolean }) {
  return (
    <div className="bg-paper px-5 py-4">
      <p className="eyebrow text-muted">{label}</p>
      <p className={`mt-1.5 leading-snug ${strong ? "display text-xl font-black" : "font-semibold"}`}>{value}</p>
      {sub && <p className="mt-0.5 text-xs text-muted">{sub}</p>}
    </div>
  );
}

function Card({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <div className="rounded-xl border border-line bg-white/55 p-5">
      <p className="eyebrow text-muted">{title}</p>
      <dl className="mt-4 space-y-3 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[96px_1fr] gap-3">
            <dt className="text-muted">{k}</dt>
            <dd className="whitespace-pre-wrap break-words font-medium text-ink">{v || <span className="text-muted">—</span>}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
