import { lazy, Suspense, useEffect, useState } from "react";
import type { StageView } from "../lib/types";
import type { RouteMapPoint } from "./RouteMapCanvas";

type Point = RouteMapPoint;
const MapCanvas = lazy(() => import("./RouteMapCanvas"));
const locationCache = new Map<string, [number, number] | null>();
type MapState =
  | { kind: "closed" }
  | { kind: "loading" }
  | { kind: "ready"; points: Point[]; missing: number; failedLookups: number }
  | { kind: "error"; message: string };

async function locate(stage: StageView, country: string | null | undefined, signal: AbortSignal): Promise<[number, number] | null> {
  const query = [stage.location, country].filter(Boolean).join(", ");
  const cached = locationCache.get(query.toLowerCase());
  if (cached !== undefined) return cached;
  const url = new URL("https://photon.komoot.io/api/");
  url.searchParams.set("q", query);
  url.searchParams.set("limit", "1");
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Location lookup failed (${response.status}).`);
  const result = await response.json();
  const coordinates = result?.features?.[0]?.geometry?.coordinates;
  if (!Array.isArray(coordinates) || coordinates.length < 2) {
    locationCache.set(query.toLowerCase(), null);
    return null;
  }
  const [longitude, latitude] = coordinates;
  if (typeof latitude !== "number" || typeof longitude !== "number") return null;
  const position: [number, number] = [latitude, longitude];
  locationCache.set(query.toLowerCase(), position);
  return position;
}

export function RouteMap({ stages, country }: { stages: StageView[]; country?: string | null }) {
  const [state, setState] = useState<MapState>({ kind: "closed" });
  const isOpen = state.kind !== "closed";

  useEffect(() => {
    if (!isOpen || state.kind !== "loading") return;
    const controller = new AbortController();
    void Promise.all(
      stages.map(async (stage) => {
        try {
          const position = await locate(stage, country, controller.signal);
          return { stage, position, failed: false };
        } catch {
          return { stage, position: null, failed: true };
        }
      }),
    ).then((results) => {
      if (controller.signal.aborted) return;
      const points = results.flatMap(({ stage, position }) => position ? [{ stage, position }] : []);
      const failedLookups = results.filter((result) => result.failed).length;
      if (!points.length) {
        setState({
          kind: "error",
          message: failedLookups
            ? "The location search service is unavailable. Try loading the map again later."
            : "We couldn’t find these route locations on the map. Check the names and try again.",
        });
        return;
      }
      setState({ kind: "ready", points, missing: stages.length - points.length, failedLookups });
    });
    return () => controller.abort();
  }, [country, isOpen, stages, state.kind]);

  function showMap() {
    setState((current) => current.kind === "closed" ? { kind: "loading" } : { kind: "closed" });
  }

  return (
    <section className="mt-6 rounded-xl border border-line bg-white/55 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow text-muted">Route map</p>
          <p className="mt-1 text-sm text-muted">Approximate locations based on the route names.</p>
        </div>
        <button type="button" className="btn btn-ghost py-2" onClick={showMap}>
          {isOpen ? "Hide map" : "Show map"}
        </button>
      </div>
      {state.kind === "loading" && <p className="mt-4 text-sm text-muted" role="status">Finding route locations…</p>}
      {state.kind === "error" && <p className="mt-4 text-sm text-danger" role="alert">{state.message}</p>}
      {state.kind === "ready" && (
        <>
          <Suspense fallback={<p className="mt-4 text-sm text-muted" role="status">Loading map…</p>}>
            <MapCanvas points={state.points} />
          </Suspense>
          {state.missing > 0 && (
            <p className="mt-2 text-xs text-muted" role="status">
                {state.failedLookups > 0
                  ? `${state.failedLookups} ${state.failedLookups === 1 ? "stop lookup failed" : "stop lookups failed"};`
                  : `${state.missing} ${state.missing === 1 ? "stop was" : "stops were"} not found;`} omitted stops are not plotted.
            </p>
          )}
          <p className="mt-2 text-xs text-muted">
            Map data © <a className="underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>. Location search by Photon.
          </p>
        </>
      )}
    </section>
  );
}
