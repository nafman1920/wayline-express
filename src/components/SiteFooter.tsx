import { Logo } from "./Logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-paper-2/60">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
            Cross-border freight and same-country parcel delivery, with a checkpoint scan every leg of the way.
          </p>
        </div>
        <div className="text-sm">
          <p className="eyebrow mb-3 text-muted">Customer care</p>
          <p className="text-ink-3">care@wayline-express.com</p>
          <p className="text-ink-3">+44 20 3870 1194</p>
          <p className="mt-1 text-muted">Mon–Sat, 07:00–21:00 GMT</p>
        </div>
        <div className="text-sm">
          <p className="eyebrow mb-3 text-muted">Services</p>
          <p className="text-ink-3">International Express</p>
          <p className="text-ink-3">Domestic Same-Country</p>
          <p className="text-ink-3">Freight &amp; Pallets</p>
        </div>
      </div>
      <div className="border-t border-line">
        <p className="mx-auto max-w-7xl px-5 py-5 text-xs text-muted sm:px-8">
          © {new Date().getFullYear()} Wayline Express Logistics. All shipments subject to customs regulations of the destination.
        </p>
      </div>
    </footer>
  );
}
