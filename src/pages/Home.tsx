import { SiteHeader } from "../components/SiteHeader";
import { SiteFooter } from "../components/SiteFooter";
import { TrackSearch } from "../components/TrackSearch";

const img = (file: string, w: number) => `/.netlify/images?url=/img/${file}&w=${w}&fm=webp&q=78`;

const STEPS = [
  { n: "01", title: "Pickup scan", body: "Your parcel is collected and checked in at the origin facility. This is the first entry on your tracking page." },
  { n: "02", title: "Checkpoint 1", body: "First transit country or regional hub. Every checkpoint scan is posted automatically within 24 hours." },
  { n: "03", title: "Checkpoint 2", body: "Mid-route sorting. Line-haul, air freight or road — the scan tells you where it was last handled." },
  { n: "04", title: "Checkpoint 3", body: "Final gateway before arrival. The parcel is prepared for handover to the destination authority." },
  { n: "05", title: "Held for Custom Clearance", body: "Arrived at destination. The package is held for custom clearance before it is released to the recipient." },
];

export function Home() {
  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden bg-ink text-paper">
        <SiteHeader tone="light" />
        <div className="absolute inset-y-0 right-0 hidden w-[54%] lg:block">
          <img
            src={img("hero.png", 1400)}
            alt="Container port at dawn with gantry cranes and a cargo plane overhead"
            className="h-full w-full object-cover"
            fetchPriority="high"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/40 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent" />
        </div>

        <div className="relative mx-auto grid max-w-7xl gap-12 px-5 pb-20 pt-10 sm:px-8 lg:grid-cols-[1.1fr_1fr] lg:pb-28 lg:pt-16">
          <div>
            <p className="eyebrow animate-rise text-signal">International &amp; domestic parcel tracking</p>
            <h1 className="display mt-5 animate-rise text-[clamp(2.6rem,6.2vw,5.4rem)] font-black leading-[0.92] [animation-delay:80ms]">
              Across borders<br />
              or across town —<br />
              <span className="text-signal">know where it is.</span>
            </h1>
            <p className="mt-6 max-w-lg animate-rise text-lg leading-relaxed text-paper/75 [animation-delay:160ms]">
              Enter the tracking number on your Wayline receipt to see the last checkpoint your parcel cleared, when it got there, and where it goes next.
            </p>
            <div className="mt-9 max-w-xl animate-rise [animation-delay:240ms]">
              <TrackSearch />
              <p className="mt-3 text-sm text-paper/55">
                Numbers ending in <span className="font-mono text-paper/80">IN</span> are international,{" "}
                <span className="font-mono text-paper/80">LC</span> are local.
              </p>
            </div>
          </div>

          {/* floating sample scan card */}
          <div className="relative hidden items-end justify-end lg:flex">
            <div className="w-[340px] animate-rise rounded-xl border border-paper/15 bg-ink/70 p-5 shadow-2xl backdrop-blur-md [animation-delay:400ms]">
              <div className="flex items-center justify-between">
                <span className="eyebrow text-paper/55">Latest scan</span>
                <span className="flex items-center gap-1.5 text-xs text-signal">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inset-0 animate-pulse-ring rounded-full bg-signal" />
                    <span className="relative h-2 w-2 rounded-full bg-signal" />
                  </span>
                  Live
                </span>
              </div>
              <p className="mt-3 font-mono text-sm tracking-wider text-paper/85">WL 4821 93605 IN</p>
              <ol className="mt-4 space-y-3 text-sm">
                {[
                  ["Lagos, Nigeria", "Picked up", "done"],
                  ["Casablanca, Morocco", "In transit", "done"],
                  ["Frankfurt, Germany", "In transit", "current"],
                  ["Halifax, Canada", "Awaiting scan", "next"],
                  ["Toronto, Canada", "Custom clearance", "next"],
                ].map(([place, label, state]) => (
                  <li key={place} className="flex items-center gap-3">
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                        state === "done" ? "bg-paper" : state === "current" ? "bg-signal ring-4 ring-signal/25" : "border border-paper/35"
                      }`}
                    />
                    <span className={`flex-1 ${state === "next" ? "text-paper/45" : "text-paper"}`}>{place}</span>
                    <span className="text-xs text-paper/50">{label}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="grid-lines relative border-b border-line">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.6fr]">
            <div className="lg:sticky lg:top-10 lg:self-start">
              <p className="eyebrow text-signal-deep">How tracking works</p>
              <h2 className="display mt-4 text-4xl font-black leading-[0.98] sm:text-5xl">Five scans.<br />One every 24 hours.</h2>
              <p className="mt-5 max-w-sm leading-relaxed text-muted">
                Every Wayline parcel follows a fixed route: the pickup point, three checkpoints and the destination. Your tracking page updates on its own as each scan comes in.
              </p>
            </div>
            <ol className="relative">
              {STEPS.map((s, i) => (
                <li
                  key={s.n}
                  className={`group relative grid grid-cols-[72px_1fr] gap-4 border-t border-line py-7 sm:grid-cols-[110px_1fr] ${i % 2 ? "sm:pl-14" : ""}`}
                >
                  <span className={`display-tight text-5xl font-black leading-none sm:text-6xl ${i === 4 ? "text-rust" : "text-ink/15 transition group-hover:text-signal"}`}>
                    {s.n}
                  </span>
                  <div>
                    <h3 className={`display text-xl font-extrabold ${i === 4 ? "text-rust" : ""}`}>{s.title}</h3>
                    <p className="mt-2 max-w-md leading-relaxed text-muted">{s.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* NETWORK: international vs local */}
      <section id="network" className="relative">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
          <div className="grid gap-6 lg:grid-cols-12">
            <article className="relative overflow-hidden rounded-2xl bg-ink p-8 text-paper lg:col-span-7 lg:p-12">
              <p className="eyebrow text-signal">International · IN</p>
              <h3 className="display mt-4 text-3xl font-black leading-tight sm:text-4xl">Country to country,<br />gateway by gateway.</h3>
              <p className="mt-4 max-w-md leading-relaxed text-paper/70">
                Cross-border parcels clear three transit countries on the way. Each country scan is posted to your tracking page, ending with customs at the destination.
              </p>
              <div className="mt-10 flex flex-wrap items-center gap-2 font-mono text-xs">
                {["Ghana", "Portugal", "Netherlands", "Ireland", "United States"].map((c, i, a) => (
                  <span key={c} className="flex items-center gap-2">
                    <span className={`rounded-full px-3 py-1.5 ${i === a.length - 1 ? "bg-rust text-paper" : "bg-paper/10 text-paper/85"}`}>{c}</span>
                    {i < a.length - 1 && <span className="text-paper/30">——</span>}
                  </span>
                ))}
              </div>
              <svg className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 text-paper/[0.05]" viewBox="0 0 200 200" aria-hidden="true">
                <circle cx="100" cy="100" r="96" fill="none" stroke="currentColor" strokeWidth="2" />
                <ellipse cx="100" cy="100" rx="46" ry="96" fill="none" stroke="currentColor" strokeWidth="2" />
                <path d="M4 100h192M12 60h176M12 140h176" stroke="currentColor" strokeWidth="2" />
              </svg>
            </article>

            <article className="relative overflow-hidden rounded-2xl border border-line bg-paper-2 lg:col-span-5">
              <img src={img("depot.png", 900)} alt="Parcels on a conveyor in a sorting depot" className="h-56 w-full object-cover lg:h-64" loading="lazy" />
              <div className="p-8">
                <p className="eyebrow text-signal-deep">Local · LC</p>
                <h3 className="display mt-3 text-2xl font-black leading-tight sm:text-3xl">City to city, within one country.</h3>
                <p className="mt-3 leading-relaxed text-muted">
                  Domestic parcels pass through three regional hubs between the pickup city and the destination city, with the same daily scans.
                </p>
              </div>
            </article>
          </div>

          <dl className="mt-14 grid grid-cols-2 gap-y-8 border-y border-line py-10 md:grid-cols-4">
            {[
              ["198", "countries & territories served"],
              ["1,243", "sorting hubs and gateways"],
              ["24h", "between automatic checkpoint scans"],
              ["31.6k", "parcels moved last week"],
            ].map(([v, l]) => (
              <div key={l} className="px-2">
                <dt className="display text-4xl font-black text-ink">{v}</dt>
                <dd className="mt-1 text-sm text-muted">{l}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-signal">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-5 py-14 sm:px-8 lg:grid-cols-[1fr_1.1fr]">
          <h2 className="display text-3xl font-black leading-tight text-ink sm:text-4xl">Have a tracking number? Check it now.</h2>
          <TrackSearch size="md" />
        </div>
      </section>

      <SiteFooter />
    </>
  );
}
