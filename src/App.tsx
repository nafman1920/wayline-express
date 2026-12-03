import { useEffect } from "react";
import { Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { handleAuthCallback } from "@netlify/identity";
import { Home } from "./pages/Home";
import { Track } from "./pages/Track";
import { AdminLogin } from "./pages/admin/Login";
import { AdminLayout } from "./pages/admin/Layout";
import { Dashboard } from "./pages/admin/Dashboard";
import { NewShipment, EditShipment } from "./pages/admin/ShipmentFormPage";
import { ShipmentDetail } from "./pages/admin/ShipmentDetail";
import { Team } from "./pages/admin/Team";
import { ShipmentLabel } from "./pages/admin/ShipmentLabel";
import { NotFound } from "./pages/NotFound";

export function App() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  // Identity emails (confirmation, invite, recovery) land on the site with a token in the URL hash.
  useEffect(() => {
    if (!/(confirmation|invite|recovery|email_change)_token|access_token/.test(window.location.hash)) return;
    handleAuthCallback()
      .then((result) => {
        if (!result) return;
        if (result.type === "invite" && result.token) {
          navigate(`/admin/login?invite=${encodeURIComponent(result.token)}`, { replace: true });
        } else if (result.type === "recovery") {
          navigate("/admin/login?reset=1", { replace: true });
        } else {
          navigate("/admin", { replace: true });
        }
      })
      .catch(() => navigate("/admin/login?callback=failed", { replace: true }));
  }, [navigate]);

  useEffect(() => window.scrollTo(0, 0), [pathname]);

  return (
    <div className="grain min-h-screen">
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/track" element={<Track />} />
        <Route path="/track/:number" element={<Track />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="new" element={<NewShipment />} />
          <Route path="shipments/:id" element={<ShipmentDetail />} />
          <Route path="shipments/:id/edit" element={<EditShipment />} />
          <Route path="shipments/:id/label" element={<ShipmentLabel />} />
          <Route path="team" element={<Team />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </div>
  );
}
