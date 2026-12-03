import { Link } from "react-router-dom";
import { SiteHeader } from "../components/SiteHeader";

export function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-5 py-24 sm:px-8">
        <p className="eyebrow text-signal-deep">Error 404</p>
        <h1 className="display mt-3 text-5xl font-black">This route has no stop here.</h1>
        <p className="mt-4 text-muted">The page you were looking for doesn’t exist. Head back and try tracking your parcel.</p>
        <Link to="/" className="btn btn-primary mt-8">Back to tracking</Link>
      </main>
    </>
  );
}
