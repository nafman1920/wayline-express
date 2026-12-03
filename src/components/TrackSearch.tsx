import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";

export function TrackSearch({ initial = "", size = "lg" }: { initial?: string; size?: "lg" | "md" }) {
  const [value, setValue] = useState(initial);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  function submit(e: FormEvent) {
    e.preventDefault();
    const n = value.replace(/[\s-]/g, "").toUpperCase();
    if (n.length < 6) {
      setError("Enter the full tracking number from your receipt, e.g. WL482193605IN.");
      return;
    }
    setError("");
    navigate(`/track/${n}`);
  }

  const big = size === "lg";
  return (
    <form onSubmit={submit} className="w-full" noValidate>
      <label htmlFor="tracking" className="sr-only">Tracking number</label>
      <div
        className={`flex items-stretch overflow-hidden rounded-xl border-2 bg-white shadow-[0_18px_40px_-24px_rgb(16_27_38/0.6)] transition focus-within:border-signal ${
          error ? "border-danger" : "border-ink"
        }`}
      >
        <span className={`flex items-center pl-4 text-muted ${big ? "pl-5" : ""}`} aria-hidden="true">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5v-9Z" /><path d="M3 7.5 12 12l9-4.5M12 12v9" />
          </svg>
        </span>
        <input
          id="tracking"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Tracking number, e.g. WL482193605IN"
          autoComplete="off"
          spellCheck={false}
          className={`min-w-0 flex-1 bg-transparent px-3 font-mono uppercase tracking-wider text-ink outline-none placeholder:normal-case placeholder:tracking-normal placeholder:font-sans placeholder:text-muted/70 ${
            big ? "py-4 text-lg" : "py-3 text-base"
          }`}
          aria-invalid={!!error}
          aria-describedby={error ? "tracking-error" : undefined}
        />
        <button type="submit" className={`btn bg-signal font-bold text-ink hover:bg-signal-deep hover:text-paper rounded-none ${big ? "px-7 text-base" : "px-5"}`}>
          Track
          <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor" aria-hidden="true"><path d="M11.3 4.3a1 1 0 0 1 1.4 0l5 5a1 1 0 0 1 0 1.4l-5 5a1 1 0 0 1-1.4-1.4L14.6 11H3a1 1 0 1 1 0-2h11.6l-3.3-3.3a1 1 0 0 1 0-1.4Z" /></svg>
        </button>
      </div>
      {error && <p id="tracking-error" className="mt-2 text-sm font-medium text-danger">{error}</p>}
    </form>
  );
}
