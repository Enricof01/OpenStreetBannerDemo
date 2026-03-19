import { useGeolocation } from "./hooks/useGeolocation";
import MapOnly from "./MapView";
import { useState } from "react";
import RouteSidebar from "./RouteSidebar";

type LocationItem = {
  id: number;
  name?: string;
  lat: number;
  lng: number;
  status: string;
  message?: string;
  createdAt: string;
  updatedAt: string;
};

const STORAGE_KEY = "banner_locations";

function getLocations(): LocationItem[] {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? JSON.parse(raw) : [];
}

function saveLocations(locations: LocationItem[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(locations));
}

export default function CombinedMap() {
  const { state, request } = useGeolocation();
  const [saving, setSaving] = useState(false);
  const [route, setRoute] = useState(false);
  const [selectedNodes, setSelectedNodes] = useState<number[]>([]);
  const [count, setCout] = useState<number>(0);
  const [newNodeCheck, setNewNodeCheck] = useState<boolean>(false);

  async function saveHere() {
    if (state.status !== "ready") return;

    const name = (prompt("Name/ID (optional):", "") ?? "").trim();

    setSaving(true);
    try {
      const locations = getLocations();

      const newLocation: LocationItem = {
        id: Date.now(),
        lat: state.coords.lat,
        lng: state.coords.lng,
        name: name || undefined,
        status: "active",
        message: "",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      locations.push(newLocation);
      saveLocations(locations);

      alert("Gespeichert ✅");
    } catch (e) {
      alert("Fehler beim Speichern ❌");
      console.error(e);
    } finally {
      setSaving(false);
    }
  }

  function sendNodeIds() {}

  return (
    <div style={{ height: "100vh", display: "flex" }}>
      <RouteSidebar
        geo={state}
        onRetryGeo={request}
        saving={saving}
        onSaveHere={saveHere}
        routeMode={route}
        onToggleRouteMode={() => setRoute((r) => !r)}
        onPlanRoute={() => {
          sendNodeIds();
          setCout((prev) => prev + 1);
        }}
        selectionCheck={newNodeCheck}
        setSelectionCheck={setNewNodeCheck}
        selectedCount={selectedNodes.length}
        selectedNodes={selectedNodes}
      />

      <div style={{ flex: 1 }}>
        <MapOnly
          newNodeCheck={newNodeCheck}
          newRouteCount={count}
          selectedNodes={selectedNodes}
          setSelectedNodes={setSelectedNodes}
          routeOption={route}
          myPos={state.status === "ready" ? state.coords : undefined}
        />
      </div>
    </div>
  );
}