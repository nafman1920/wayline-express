export function StatusPill({ stage, onHold, label }: { stage: number; onHold?: boolean; label: string }) {
  const tone =
    stage === 4
      ? "bg-rust/12 text-rust border-rust/30"
      : stage === 0
        ? "bg-sea/12 text-sea border-sea/30"
        : "bg-signal/15 text-signal-deep border-signal/40";
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${tone}`}>
        <span className="h-1.5 w-1.5 rounded-full bg-current" />
        {label}
      </span>
      {onHold && (
        <span className="inline-flex items-center rounded-full border border-ink/20 bg-ink/5 px-2 py-1 text-[11px] font-semibold text-ink-3">
          Paused
        </span>
      )}
    </span>
  );
}
