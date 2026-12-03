import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { SiteHeader } from "../components/SiteHeader";
import { SiteFooter } from "../components/SiteFooter";
import { TrackSearch } from "../components/TrackSearch";
import { RouteRail } from "../components/RouteRail";
import { StatusPill } from "../components/StatusPill";
import { RouteMap } from "../components/RouteMap";
import { ApiError, trackShipment } from "../lib/api";
import { formatDate, formatDateTime, groupTracking, relativeFromNow } from "../lib/format";
import type { PublicShipment } from "../lib/types";

type State = { kind: "idle" } | { kind: "loading" } | { kind: "error"; message: string; notFound: boolean } | { kind: "ok"; data: PublicShipment };

export function Track() {
  const { number = "" } = useParams();
  const [state, setState] = useState<State>({ kind: number ? "loading" : "idle" });

  useEffect(() => {
    if (!number) {
      setState({ kind: "idle" });
      return;
    }
    let alive = true;
    const load = (quiet = false) => {
      if (!quiet) setState({ kind: "loading" });
      trackShipment(number)
        .then((data) => alive && setState({ kind: "ok", data }))
        .catch((e) => {
          if (!alive || quiet) return;
          setState({
            kind: "error",
            notFound: e instanceof ApiError && e.status === 404,
            message: e instanceof ApiError ? e.message : "We couldn’t reach the tracking service. Check your connection and try again.",
          });
        });
    };
    load();
    const t = setInterval(() => load(true), 60_000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [number]);

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-5 pb-24 pt-6 sm:px-8">
        <div className="grid items-end gap-6 border-b border-line pb-8 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <p className="eyebrow text-signal-deep">Track a shipment</p>
            <h1 className="display mt-2 text-3xl font-black sm:text-4xl">Where’s my parcel?</h1>
          </div>
          <TrackSearch key={number} initial={number} size="md" />
        </div>

        {state.kind === "idle" && <IdleHint />}
        {state.kind === "loading" && <TrackSkeleton />}
        {state.kind === "error" && <ErrorPanel number={number} message={state.message} notFound={state.notFound} />}
        {state.kind === "ok" && <Result s={state.data} />}
      </main>
      <SiteFooter />
    </>
  );
}

function IdleHint() {
  return (
    <div className="grid gap-6 py-16 md:grid-cols-3">
      {[
        ["Find your number", "It’s printed on your shipping receipt and in the confirmation message from the sender. It starts with WL."],
        ["Enter it above", "Spaces and dashes don’t matter. Letters are not case-sensitive."],
        ["Check back daily", "A new checkpoint scan is posted every 24 hours until the parcel reaches its destination."],
      ].map(([t, b], i) => (
        <div key={t} className="border-l-2 border-ink pl-5">
          <p className="font-mono text-xs text-muted">0{i + 1}</p>
          <h2 className="display mt-1 text-lg font-extrabold">{t}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">{b}</p>
        </div>
      ))}
    </div>
  );
}

function ErrorPanel({ number, message, notFound }: { number: string; message: string; notFound: boolean }) {
  return (
    <div className="mt-12 grid gap-8 rounded-2xl border border-line bg-white/50 p-8 sm:p-12 md:grid-cols-[auto_1fr]">
      <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-dashed border-rust text-rust">
        <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5v-9Z" /><path d="m9 10 6 6m0-6-6 6" />
        </svg>
      </div>
      <div>
        <h2 className="display text-2xl font-black">{notFound ? "No shipment matches that number" : "Tracking is temporarily unavailable"}</h2>
        <p className="mt-2 text-muted">
          {notFound ? (
            <>
              We searched for <span className="font-mono text-ink">{number.toUpperCase()}</span> and found nothing. Check the number against your receipt — new
              shipments can take a few minutes to appear.
            </>
          ) : (
            message
          )}
        </p>
        <Link to="/" className="btn btn-ghost mt-6">Back to home</Link>
      </div>
    </div>
  );
}

function TrackSkeleton() {
  return (
    <div className="mt-10 space-y-6" aria-busy="true" aria-label="Loading shipment">
      <div className="skeleton h-5 w-48" />
      <div className="skeleton h-14 w-2/3" />
      <div className="skeleton h-40 w-full rounded-2xl" />
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="skeleton h-72 rounded-2xl" />
        <div className="skeleton h-72 rounded-2xl" />
      </div>
    </div>
  );
}

function Result({ s }: { s: PublicShipment }) {
  const p = s.progress;
  const atCustoms = p.currentStage === 4;
  const history = p.stages.filter((x) => x.state !== "upcoming").reverse();

  return (
    <div className="mt-10">
      {/* status header */}
      <section className="grid gap-8 lg:grid-cols-[1.5fr_1fr]">
        <div className="animate-rise">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-md bg-ink px-3 py-1.5 font-mono text-sm tracking-wider text-paper">{groupTracking(s.trackingNumber)}</span>
            <span className="eyebrow rounded-md border border-line px-2.5 py-1.5 text-ink-3">
              {s.scope === "international" ? "International" : `Local${s.country ? ` · ${s.country}` : ""}`}
            </span>
            <StatusPill stage={p.currentStage} label={p.status} />
          </div>
          <h2 className={`display mt-5 text-[clamp(2rem,5vw,3.6rem)] font-black leading-[0.95] ${atCustoms ? "text-rust" : "text-ink"}`}>
            {atCustoms ? "Held for Custom Clearance" : p.currentStage === 0 ? "Picked up" : "In transit"}
          </h2>
          <p className="mt-3 max-w-xl text-lg text-ink-3">
            Current location: <strong className="font-semibold text-ink">{p.currentLocation}</strong>
          </p>
          <p className="mt-1 max-w-xl text-muted">{p.statusDetail}</p>
        </div>

        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line animate-rise [animation-delay:120ms]">
          <Stat label="From" value={s.origin} />
          <Stat label="To" value={s.destination} />
          <Stat label="Last update" value={formatDateTime(p.lastUpdatedAt)} />
          <Stat
            label={atCustoms ? "Status" : "Next scan expected"}
            value={atCustoms ? "Awaiting clearance" : p.nextUpdateAt ? formatDateTime(p.nextUpdateAt) : "Pending"}
            hint={!atCustoms && p.nextUpdateAt ? relativeFromNow(p.nextUpdateAt) : undefined}
          />
        </dl>
      </section>

      {/* progress + route */}
      <section className="mt-10 rounded-2xl border border-line bg-white/55 p-6 sm:p-10 animate-rise [animation-delay:200ms]">
        <div className="mb-8 flex items-center justify-between gap-4">
          <h3 className="eyebrow text-muted">Route</h3>
          <div className="flex items-center gap-3">
            <div className="h-1.5 w-40 overflow-hidden rounded-full bg-paper-2 sm:w-56">
              <div className={`h-full rounded-full ${atCustoms ? "bg-rust" : "bg-signal"}`} style={{ width: `${p.percent}%` }} />
            </div>
            <span className="font-mono text-xs text-ink-3">{p.percent}%</span>
          </div>
        </div>
        <RouteRail stages={p.stages} scope={s.scope} />
        <RouteMap stages={p.stages} country={s.scope === "local" ? s.country : null} />
      </section>

      {/* history + details */}
      <section className="mt-10 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="rounded-2xl border border-line bg-white/55 p-6 sm:p-8">
          <h3 className="eyebrow text-muted">Scan history</h3>
          <ol className="mt-6">
            {history.map((h, i) => (
              <li key={h.index} className="grid grid-cols-[110px_1fr] gap-5 border-t border-line py-5 first:border-t-0 first:pt-0 sm:grid-cols-[150px_1fr]">
                <div className="text-sm">
                  <p className="font-semibold text-ink">{formatDate(h.reachedAt)}</p>
                  <p className="font-mono text-xs text-muted">
                    {h.reachedAt ? new Date(h.reachedAt).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }) : ""}
                  </p>
                </div>
                <div>
                  <p className={`font-semibold ${i === 0 ? (h.kind === "destination" ? "text-rust" : "text-signal-deep") : "text-ink"}`}>{h.title}</p>
                  <p className="mt-0.5 text-sm font-medium text-ink-3">{h.location}</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{h.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <aside className="rounded-2xl bg-ink p-6 text-paper sm:p-8">
          <h3 className="eyebrow text-paper/55">Shipment details</h3>
          <dl className="mt-6 space-y-4 text-sm">
            <Row label="Sender" value={s.senderName} />
            <Row label="Recipient" value={s.recipientName} />
            <Row label="Contents" value={s.packageDescription} />
            <Row label="Type" value={`${s.packageType} · ${s.pieces} piece${s.pieces === 1 ? "" : "s"}`} />
            <Row label="Weight" value={s.weightKg ? `${s.weightKg} kg` : "—"} />
            {s.dimensions && <Row label="Dimensions" value={s.dimensions} />}
            <Row label="Service" value={s.service} />
            <Row label="Shipped on" value={formatDate(s.createdAt)} />
          </dl>
          <p className="mt-8 border-t border-paper/10 pt-5 text-xs leading-relaxed text-paper/55">
            Parcels at destination are released once custom clearance is complete. For help with clearance documents, contact care@wayline-express.com quoting your tracking number.
          </p>
        </aside>
      </section>
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="bg-paper px-4 py-4">
      <dt className="eyebrow text-muted">{label}</dt>
      <dd className="mt-1.5 font-semibold leading-snug text-ink">{value}</dd>
      {hint && <dd className="text-xs text-muted">{hint}</dd>}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[100px_1fr] gap-3">
      <dt className="text-paper/50">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
