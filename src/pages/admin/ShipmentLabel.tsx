import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { admin } from "../../lib/api";
import { formatDate, groupTracking } from "../../lib/format";
import type { AdminShipment } from "../../lib/types";

export function ShipmentLabel() {
  const { id } = useParams();
  const [shipment, setShipment] = useState<AdminShipment | null>(null);
  const [error, setError] = useState("");
  const [barcodeError, setBarcodeError] = useState("");
  const barcodeRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    admin<AdminShipment>(`/shipments/${id}`)
      .then(setShipment)
      .catch((e) => setError(e instanceof Error ? e.message : "Could not load shipment."));
  }, [id]);

  useEffect(() => {
    if (!shipment || !barcodeRef.current) return;
    let active = true;
    void import("jsbarcode")
      .then(({ default: JsBarcode }) => {
        if (!active || !barcodeRef.current) return;
        try {
          JsBarcode(barcodeRef.current, shipment.trackingNumber, {
            format: "CODE128",
            displayValue: false,
            height: 58,
            margin: 0,
            width: 2,
          });
          setBarcodeError("");
        } catch (e) {
          setBarcodeError(e instanceof Error ? e.message : "Could not generate the barcode.");
        }
      })
      .catch((e: unknown) => {
        setBarcodeError(e instanceof Error ? e.message : "Could not load barcode generation.");
      });
    return () => {
      active = false;
    };
  }, [shipment]);

  if (error) {
    return (
      <div className="py-16">
        <h1 className="display text-3xl font-black">Label unavailable</h1>
        <p className="mt-2 text-muted">{error}</p>
        <Link to="/admin" className="btn btn-ghost mt-6">← All shipments</Link>
      </div>
    );
  }
  if (!shipment) return <div className="skeleton h-96 rounded-xl" aria-label="Loading label" />;

  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link to={`/admin/shipments/${shipment.id}`} className="text-sm font-medium text-muted hover:text-ink">← Shipment details</Link>
        <button type="button" className="btn btn-primary" onClick={() => window.print()}>Print label</button>
      </div>
      {barcodeError && <p className="mb-4 text-sm text-danger" role="alert">{barcodeError}</p>}

      <article className="shipping-label border-2 border-ink bg-white p-5 text-ink">
        <header className="flex items-start justify-between gap-4 border-b-2 border-ink pb-3">
          <div>
            <p className="eyebrow text-muted">Wayline Express</p>
            <p className="mt-1 text-xs text-muted">Shipment label · {shipment.scope}</p>
          </div>
          <p className="font-mono text-sm font-bold">{groupTracking(shipment.trackingNumber)}</p>
        </header>

        <section className="border-b border-line py-4">
          <p className="eyebrow text-muted">Deliver to</p>
          <p className="mt-2 text-xl font-bold">{shipment.recipientName}</p>
          {shipment.recipientAddress && <p className="mt-1 whitespace-pre-wrap text-sm">{shipment.recipientAddress}</p>}
          {shipment.recipientPhone && <p className="mt-1 text-sm">Tel: {shipment.recipientPhone}</p>}
        </section>

        <section className="grid grid-cols-2 gap-4 border-b border-line py-4 text-sm">
          <div>
            <p className="eyebrow text-muted">From</p>
            <p className="mt-1 font-semibold">{shipment.senderName}</p>
            {shipment.senderAddress && <p className="mt-1 whitespace-pre-wrap text-xs">{shipment.senderAddress}</p>}
          </div>
          <div>
            <p className="eyebrow text-muted">Route</p>
            <p className="mt-1 font-semibold">{shipment.origin}</p>
            <p className="text-xs text-muted">{shipment.checkpoints.join(" → ")}</p>
            <p className="font-semibold">{shipment.destination}</p>
          </div>
        </section>

        <section className="grid grid-cols-3 gap-3 border-b border-line py-4 text-xs">
          <LabelValue label="Service" value={shipment.service} />
          <LabelValue label="Package" value={shipment.packageType} />
          <LabelValue label="Pieces / weight" value={`${shipment.pieces} / ${shipment.weightKg} kg`} />
          <LabelValue label="Dimensions" value={shipment.dimensions || "—"} />
          <LabelValue label="Created" value={formatDate(shipment.createdAt)} />
          <LabelValue label="Contents" value={shipment.packageDescription} />
        </section>

        <div className="pt-4 text-center">
          <svg ref={barcodeRef} className="mx-auto h-[58px] max-w-full" role="img" aria-label={`Barcode for ${shipment.trackingNumber}`} />
          <p className="mt-2 font-mono text-lg font-bold tracking-widest">{shipment.trackingNumber}</p>
        </div>
      </article>
    </div>
  );
}

function LabelValue({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="eyebrow text-muted">{label}</p>
      <p className="mt-1 break-words font-medium">{value}</p>
    </div>
  );
}
