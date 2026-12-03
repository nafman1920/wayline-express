import { useEffect, useMemo } from "react";
import { CircleMarker, MapContainer, Polyline, Popup, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import type { LatLngTuple } from "leaflet";
import type { StageView } from "../lib/types";

export interface RouteMapPoint {
  stage: StageView;
  position: [number, number];
}

export default function RouteMapCanvas({ points }: { points: RouteMapPoint[] }) {
  const bounds = useMemo(() => points.map((point) => point.position) as LatLngTuple[], [points]);
  return (
    <MapContainer
      center={points[0].position}
      zoom={5}
      scrollWheelZoom={false}
      className="mt-4 h-[360px] w-full rounded-lg"
      key={points.map((point) => point.position.join(",")).join("|")}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {points.length > 1 && <Polyline positions={points.map((point) => point.position)} color="#c4652b" weight={3} />}
      {points.map(({ stage, position }) => (
        <CircleMarker
          key={stage.index}
          center={position}
          radius={8}
          pathOptions={{
            color: stage.state === "current" ? "#101b26" : "#c4652b",
            fillColor: stage.state === "current" ? "#e8913f" : "#f3efe7",
            fillOpacity: 1,
          }}
        >
          <Popup>
            <strong>{stage.title}</strong>
            <br />
            {stage.location}
          </Popup>
        </CircleMarker>
      ))}
      <FitBounds bounds={bounds} />
    </MapContainer>
  );
}

function FitBounds({ bounds }: { bounds: LatLngTuple[] }) {
  const map = useMap();
  useEffect(() => {
    if (bounds.length > 1) map.fitBounds(bounds, { padding: [28, 28] });
  }, [bounds, map]);
  return null;
}
