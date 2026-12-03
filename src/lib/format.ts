export function formatDateTime(iso: string | null | undefined) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDate(iso: string | null | undefined) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" });
}

export function relativeFromNow(iso: string | null | undefined) {
  if (!iso) return "";
  const diff = new Date(iso).getTime() - Date.now();
  const abs = Math.abs(diff);
  const h = Math.floor(abs / 3_600_000);
  const m = Math.floor((abs % 3_600_000) / 60_000);
  const span = h >= 1 ? `${h}h ${m}m` : `${Math.max(1, m)}m`;
  return diff >= 0 ? `in ${span}` : `${span} ago`;
}

/** Split a tracking number into readable groups: WL 4821 93605 IN */
export function groupTracking(n: string) {
  const m = /^([A-Z]{2})(\d{4})(\d{5})([A-Z]{2})$/.exec(n);
  return m ? `${m[1]} ${m[2]} ${m[3]} ${m[4]}` : n;
}
