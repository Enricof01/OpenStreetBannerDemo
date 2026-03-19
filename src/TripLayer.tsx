import { useEffect, useMemo } from "react";
import { Polyline, useMap } from "react-leaflet";

type StoredLocation = {
  id: number;
  lat: number;
  lng: number;
  name: string;
  status: "HUEPFBURGEN" | "EISLAUF" | "IN_TOUR" | "ERLEDIGT";
  createdAt: number;
  Message: string;
};

const STORAGE_KEY = "banner_locations";

function getStoredLocations(): StoredLocation[] {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];

  try {
    return JSON.parse(raw);
  } catch (error) {
    console.error("Fehler beim Lesen aus localStorage:", error);
    return [];
  }
}

export default function OsrmTripLayer({
  tripIds,
  newRouteCount,
  setLoading,
}: {
  tripIds: number[];
  newRouteCount: number;
  setLoading: (arg: boolean) => void;
}) {
  const map = useMap();

  const positions = useMemo<[number, number][]>(() => {
    const allLocations = getStoredLocations();

    const selectedLocations = tripIds
      .map((id) => allLocations.find((loc) => loc.id === id))
      .filter((loc): loc is StoredLocation => Boolean(loc));

    const hq: [number, number] = [48.50338, 9.204515];

    const markerPositions: [number, number][] = selectedLocations.map((loc) => [
      loc.lat,
      loc.lng,
    ]);

    return [hq, ...markerPositions];
  }, [tripIds, newRouteCount]);

  useEffect(() => {
    setLoading(false);
  }, [positions, setLoading]);

  useEffect(() => {
    if (positions.length < 2) return;
    map.fitBounds(positions, { padding: [30, 30] });
  }, [positions, map]);

  if (positions.length < 2) return null;

  return <Polyline positions={positions} />;
}