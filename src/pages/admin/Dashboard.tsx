import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { admin } from "../../lib/api";
import { formatDate, groupTracking, relativeFromNow } from "../../lib/format";
import type { AdminShipment } from "../../lib/types";
import { StatusPill } from "../../components/StatusPill";

type ScopeFilter = "all" | "international" | "local";
type StatusFilter = "all" | "pickup" | "transit" | "customs" | "paused";

export function Dashboard() {
  const navigate = useNavigate();
  const [rows, setRows] = useState<AdminShipment[] | null>(null);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [scope, setScope] = useState<ScopeFilter>("all");
  const [status, setStatus] = useState<StatusFilter>("all");

  useEffect(() => {
    const load = () =>
      admin<AdminShipment[]>("/shipments")
        .then((r) => {
          setRows(r);
          setError("");
        })
        .catch((e) => setError(e.message));
    load();
    const t = setInterval(load, 60_000);
    return () => clearInterval(t);
  }, []);

  const stats = useMemo(() => {
    const r = rows ?? [];
    return {
      total: r.length,
      pickup: r.filter((s) => s.progress.currentStage === 0).length,
      transit: r.filter((s) => s.progress.currentStage > 0 && s.progress.currentStage < 4).length,
      customs: r.filter((s) => s.progress.currentStage === 4).length,
      paused: r.filter((s) => s.onHold).length,
    };
  }, [rows]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase().replace(/\s/g, "");
    return (rows ?? []).filter((s) => {
      if (scope !== "all" && s.scope !== scope) return false;
      const st = s.progress.currentStage;
      if (status === "pickup" && st !== 0) return false;
      if (status === "transit" && !(st > 0 && st < 4)) return false;
      if (status === "customs" && st !== 4) return false;
      if (status === "paused" && !s.onHold) return false;
      if (!needle) return true;
      return [s.trackingNumber, s.senderName, s.recipientName, s.origin, s.destination, s.progress.currentLocation]
        .join("|")
        .toLowerCase()
        .replace(/\s/g, "")
        .includes(needle);
    });
  }, [rows, q, scope, status]);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow text-signal-deep">Operations</p>
          <h1 className="display mt-1 text-3xl font-black sm:text-4xl">Shipments</h1>
        </div>
        <Link to="/admin/new" className="btn btn-signal">
          <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor" aria-hidden="true"><path d="M10 3a1 1 0 0 1 1 1v5h5a1 1 0 1 1 0 2h-5v5a1 1 0 1 1-2 0v-5H4a1 1 0 1 1 0-2h5V4a1 1 0 0 1 1-1Z" /></svg>
          Generate tracking number
        </Link>
      </div>

      {/* stats */}
      <div className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-5">
        {(
          [
            ["all", "All shipments", stats.total, "text-ink"],
            ["pickup", "At pickup", stats.pickup, "text-sea"],
            ["transit", "In transit", stats.transit, "text-signal-deep"],
            ["customs", "Held for customs", stats.customs, "text-rust"],
            ["paused", "Paused", stats.paused, "text-ink-3"],
          ] as const
        ).map(([key, label, value, color]) => (
          <button
            key={key}
            onClick={() => setStatus(key)}
            className={`bg-paper px-5 py-4 text-left transition hover:bg-white ${status === key ? "bg-white shadow-[inset_0_-3px_0_var(--color-signal)]" : ""}`}
          >
            <p className="eyebrow text-muted">{label}</p>
            <p className={`display mt-1 text-3xl font-black ${color}`}>{rows ? value : "–"}</p>
          </button>
        ))}
      </div>

      {/* filters */}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[240px] flex-1">
          <svg viewBox="0 0 20 20" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" fill="currentColor" aria-hidden="true">
            <path fillRule="evenodd" d="M9 3a6 6 0 1 0 3.7 10.7l3.3 3.3a1 1 0 0 0 1.4-1.4l-3.3-3.3A6 6 0 0 0 9 3Zm-4 6a4 4 0 1 1 8 0 4 4 0 0 1-8 0Z" />
          </svg>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search tracking number, name, or place" className="field pl-9" />
        </div>
        <div className="flex rounded-md border border-line bg-white/60 p-1 text-sm">
          {(["all", "international", "local"] as const).map((v) => (
            <button
              key={v}
              onClick={() => setScope(v)}
              className={`rounded px-3 py-1.5 font-medium capitalize transition ${scope === v ? "bg-ink text-paper" : "text-ink-3 hover:text-ink"}`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="mt-6 rounded-md border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">{error}</p>}

      {/* table */}
      <div className="mt-6 overflow-hidden rounded-xl border border-line bg-white/55">
        {!rows && !error ? (
          <div className="divide-y divide-line">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-6 px-5 py-5">
                <div className="skeleton h-4 w-36" /><div className="skeleton h-4 w-48" /><div className="skeleton h-4 flex-1" />
              </div>
            ))}
          </div>
        ) : rows && rows.length === 0 ? (
          <EmptyState />
        ) : filtered.length === 0 ? (
          <p className="px-5 py-14 text-center text-muted">No shipments match these filters.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-left text-sm">
              <thead className="border-b border-line bg-paper-2/60">
                <tr className="eyebrow text-muted">
                  <th className="px-5 py-3 font-medium">Tracking no.</th>
                  <th className="px-5 py-3 font-medium">Route</th>
                  <th className="px-5 py-3 font-medium">Current location</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Next scan</th>
                  <th className="px-5 py-3 font-medium">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((s) => (
                  <tr
                    key={s.id}
                    onClick={() => navigate(`/admin/shipments/${s.id}`)}
                    className="cursor-pointer transition hover:bg-white"
                  >
                    <td className="px-5 py-4">
                      <Link to={`/admin/shipments/${s.id}`} className="font-mono text-[13px] font-medium tracking-wide text-ink hover:text-signal-deep" onClick={(e) => e.stopPropagation()}>
                        {groupTracking(s.trackingNumber)}
                      </Link>
                      <p className="mt-0.5 text-xs text-muted">{s.recipientName}</p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-medium text-ink">{s.origin} <span className="text-muted">→</span> {s.destination}</p>
                      <p className="mt-0.5 text-xs capitalize text-muted">{s.scope}{s.country ? ` · ${s.country}` : ""}</p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-medium text-ink">{s.progress.currentLocation}</p>
                      <div className="mt-1.5 flex gap-1" aria-label={`Stage ${s.progress.currentStage + 1} of 5`}>
                        {[0, 1, 2, 3, 4].map((i) => (
                          <span
                            key={i}
                            className={`h-1 w-5 rounded-full ${
                              i < s.progress.currentStage ? "bg-ink" : i === s.progress.currentStage ? (i === 4 ? "bg-rust" : "bg-signal") : "bg-line"
                            }`}
                          />
                        ))}
                      </div>
                    </td>
                    <td className="px-5 py-4"><StatusPill stage={s.progress.currentStage} onHold={s.onHold} label={s.progress.status} /></td>
                    <td className="px-5 py-4 text-ink-3">
                      {s.progress.nextUpdateAt ? relativeFromNow(s.progress.nextUpdateAt) : <span className="text-muted">—</span>}
                    </td>
                    <td className="px-5 py-4 text-ink-3">{formatDate(s.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="grid items-center gap-8 px-8 py-16 md:grid-cols-[auto_1fr]">
      <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-2xl border-2 border-dashed border-line text-muted">
        <svg viewBox="0 0 24 24" className="h-10 w-10" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5v-9Z" /><path d="M3 7.5 12 12l9-4.5M12 12v9" />
        </svg>
      </div>
      <div>
        <h2 className="display text-2xl font-black">No shipments yet</h2>
        <p className="mt-2 max-w-lg text-muted">
          Fill in the sender, recipient, package and route to generate your first tracking number. Customers can look it up on the public site straight away.
        </p>
        <Link to="/admin/new" className="btn btn-primary mt-6">Create the first shipment</Link>
      </div>
    </div>
  );
}
