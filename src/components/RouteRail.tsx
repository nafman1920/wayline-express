import type { StageView } from "../lib/types";
import { formatDateTime } from "../lib/format";

interface Props {
  stages: StageView[];
  scope: "international" | "local";
  /** Admin mode: nodes become buttons for pinpointing the parcel. */
  onSelect?: (index: number) => void;
  selected?: number | null;
}

function kindLabel(s: StageView, scope: Props["scope"]) {
  if (s.kind === "origin") return "Pickup";
  if (s.kind === "destination") return "Destination";
  return `${scope === "international" ? "Transit" : "Hub"} ${s.index}`;
}

export function RouteRail({ stages, scope, onSelect, selected = null }: Props) {
  const current = stages.find((s) => s.state === "current")?.index ?? 0;
  const pct = (current / (stages.length - 1)) * 100;

  return (
    <div className="relative">
      {/* Horizontal (md+) */}
      <div className="relative hidden md:block">
        <div className="absolute left-[10%] right-[10%] top-[22px] h-[3px]">
          <svg className="absolute inset-0 h-full w-full overflow-visible" preserveAspectRatio="none" aria-hidden="true">
            <line x1="0" y1="1.5" x2="100%" y2="1.5" stroke="currentColor" className="text-line" strokeWidth="3" strokeDasharray="6 6" />
          </svg>
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-ink transition-[width] duration-700 ease-out"
            style={{ width: `${pct}%` }}
          />
        </div>
        <ol className="relative grid grid-cols-5">
          {stages.map((s) => (
            <Node key={s.index} s={s} scope={scope} onSelect={onSelect} selected={selected === s.index} />
          ))}
        </ol>
      </div>

      {/* Vertical (mobile) */}
      <ol className="relative md:hidden">
        {stages.map((s, i) => (
          <li key={s.index} className="relative flex gap-4 pb-6 last:pb-0">
            {i < stages.length - 1 && (
              <span
                className={`absolute left-[21px] top-11 bottom-0 w-[3px] ${s.index < current ? "bg-ink" : "border-l-[3px] border-dashed border-line"}`}
                aria-hidden="true"
              />
            )}
            <Dot s={s} onSelect={onSelect} selected={selected === s.index} />
            <div className="pt-1.5">
              <p className="eyebrow text-muted">{kindLabel(s, scope)}</p>
              <p className={`display-tight text-lg font-bold ${s.state === "upcoming" ? "text-muted" : "text-ink"}`}>{s.location}</p>
              <p className="text-xs text-muted">{s.reachedAt ? formatDateTime(s.reachedAt) : "Awaiting scan"}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Dot({ s, onSelect, selected }: { s: StageView; onSelect?: (i: number) => void; selected: boolean }) {
  const base =
    s.state === "current"
      ? s.kind === "destination"
        ? "bg-rust text-paper border-rust"
        : "bg-signal text-ink border-signal"
      : s.state === "done"
        ? "bg-ink text-paper border-ink"
        : "bg-paper text-muted border-line";
  const icon =
    s.kind === "destination" ? (
      <path d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10Zm0-8a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" />
    ) : s.kind === "origin" ? (
      <path d="M4 8.5 12 4l8 4.5v7L12 20l-8-4.5v-7Zm8 3.5 8-3.5M12 12 4 8.5M12 12v8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    ) : (
      <circle cx="12" cy="12" r="3.5" />
    );

  const inner = (
    <span className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 transition ${base} ${selected ? "ring-4 ring-signal/50 ring-offset-2 ring-offset-paper" : ""}`}>
      {s.state === "current" && (
        <span className={`absolute inset-0 rounded-full animate-pulse-ring ${s.kind === "destination" ? "bg-rust" : "bg-signal"}`} aria-hidden="true" />
      )}
      <svg viewBox="0 0 24 24" className="relative h-5 w-5" fill="currentColor" aria-hidden="true">{icon}</svg>
    </span>
  );

  if (!onSelect) return inner;
  return (
    <button
      type="button"
      onClick={() => onSelect(s.index)}
      className="rounded-full transition hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
      aria-label={`Move package to ${s.location}`}
      aria-pressed={selected}
    >
      {inner}
    </button>
  );
}

function Node({ s, scope, onSelect, selected }: { s: StageView; scope: Props["scope"]; onSelect?: (i: number) => void; selected: boolean }) {
  return (
    <li className="flex flex-col items-center px-2 text-center">
      <Dot s={s} onSelect={onSelect} selected={selected} />
      <p className="eyebrow mt-3 text-muted">{kindLabel(s, scope)}</p>
      <p className={`display-tight mt-1 text-base font-bold leading-tight lg:text-lg ${s.state === "upcoming" ? "text-muted" : "text-ink"}`}>
        {s.location}
      </p>
      <p className="mt-1 text-[11px] text-muted">{s.reachedAt ? formatDateTime(s.reachedAt) : "Awaiting scan"}</p>
    </li>
  );
}
