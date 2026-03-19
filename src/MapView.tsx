import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMapEvents,
  useMap,
} from "react-leaflet";
import { useEffect, useState } from "react";
import OsrmTripLayer from "./TripLayer";
import MarkerEditDialog from "./MarkerEditDialog";
import { type MarkerDraft } from "./MarkerEditForm";
import LoadingOverlay from "./LoadingOverlay";

import {
  HQIcon,
  myLocationIcon,
  normalIcon,
  selectedIcon,
} from "./icons/icons";

type Location = {
  id: number;
  lat: number;
  lng: number;
  name: string;
  status: "HUEPFBURGEN" | "EISLAUF" | "IN_TOUR" | "ERLEDIGT";
  createdAt: number;
  Message: string;
};

type Coordinates = {
  lat: number;
  lng: number;
};

const STORAGE_KEY = "banner_locations";

function getStoredLocations(): Location[] {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];

  try {
    return JSON.parse(raw);
  } catch (error) {
    console.error("Fehler beim Lesen aus localStorage:", error);
    return [];
  }
}

function saveStoredLocations(locations: Location[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(locations));
}

function addStoredLocation(location: Coordinates) {
  const locations = getStoredLocations();

  const newLocation: Location = {
    id: Date.now(),
    lat: location.lat,
    lng: location.lng,
    name: "test",
    status: "HUEPFBURGEN",
    createdAt: Date.now(),
    Message: "",
  };

  const updated = [...locations, newLocation];
  saveStoredLocations(updated);

  return updated;
}

function updateStoredLocation(id: number, draft: MarkerDraft) {
  const locations = getStoredLocations();

  const updated = locations.map((loc) =>
    loc.id === id
      ? {
          ...loc,
          name: draft.name,
          Message: draft.message,
          status: draft.status as Location["status"],
        }
      : loc
  );

  saveStoredLocations(updated);
  return updated.find((loc) => loc.id === id) ?? null;
}

function deleteStoredLocation(id: number) {
  const locations = getStoredLocations();
  const updated = locations.filter((loc) => loc.id !== id);
  saveStoredLocations(updated);
  return updated;
}

function ClickLogger({
  condition,
  getLocations,
}: {
  condition: boolean;
  getLocations: () => void;
}) {
  useMapEvents({
    click(e) {
      if (!condition) return;

      console.log("Clicked:", e.latlng.lat, e.latlng.lng);

      const coord: Coordinates = { lat: e.latlng.lat, lng: e.latlng.lng };
      addStoredLocation(coord);
      getLocations();

      console.log("neuer standort hinzugefügt");
    },
  });

  return null;
}

function Recenter({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();

  useEffect(() => {
    map.setView([lat, lng], Math.max(map.getZoom(), 16), { animate: true });
  }, [lat, lng, map]);

  return null;
}

export default function MapOnly({
  myPos,
  routeOption,
  selectedNodes,
  setSelectedNodes,
  newRouteCount,
  newNodeCheck,
}: {
  myPos?: { lat: number; lng: number; accuracy?: number };
  routeOption: boolean;
  selectedNodes: number[];
  setSelectedNodes: React.Dispatch<React.SetStateAction<number[]>>;
  newRouteCount: number;
  newNodeCheck: boolean;
}) {
  const [locations, setLocations] = useState<Location[]>([]);
  const [editing, setEditing] = useState<Location | null>(null);
  const [loading, setLoading] = useState(false);

  const dialogValue: MarkerDraft = {
    name: editing?.name ?? "",
    message: editing?.Message ?? "",
    status: editing?.status ?? "HUEPFBURGEN",
  };

  function getLocations() {
    const data = getStoredLocations();
    setLocations(data);
  }

  function onMarkerClick(id: number) {
    if (routeOption) {
      setSelectedNodes((prev) => {
        if (prev.includes(id)) {
          return prev.filter((x) => x !== id);
        }
        return [...prev, id];
      });
    } else {
      const loc = locations.find((l) => l.id === id);
      if (loc) setEditing(loc);
    }
  }

  useEffect(() => {
    getLocations();
  }, []);

  useEffect(() => {
    getLocations();
  }, [newNodeCheck]);

  const display = locations.map((loc) => {
    const isSelected = selectedNodes.find((s) => s === loc.id);

    return (
      <Marker
        icon={isSelected ? selectedIcon : normalIcon}
        key={loc.id}
        draggable={false}
        title={loc.name || "FS"}
        position={[loc.lat, loc.lng]}
        eventHandlers={{
          click: () => onMarkerClick(loc.id),
        }}
      />
    );
  });

  return (
    <>
      {loading && <LoadingOverlay loading={loading} />}

      <div style={{ height: "100vh" }}>
        <MapContainer
          center={[48.5, 9.2]}
          zoom={14}
          style={{ height: "100%", width: "100%" }}
        >
          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <Marker
            icon={HQIcon}
            draggable={false}
            title="FS"
            position={[48.50338, 9.204515]}
          />

          {display}

          <ClickLogger condition={newNodeCheck} getLocations={getLocations} />

          {myPos && (
            <>
              <Recenter lat={myPos.lat} lng={myPos.lng} />
              <Marker icon={myLocationIcon} position={[myPos.lat, myPos.lng]}>
                <Popup>
                  <b>Du bist hier</b>
                  {myPos.accuracy ? (
                    <div>Genauigkeit: ~{Math.round(myPos.accuracy)}m</div>
                  ) : null}
                </Popup>
              </Marker>
            </>
          )}

          <OsrmTripLayer
            setLoading={setLoading}
            tripIds={selectedNodes}
            newRouteCount={newRouteCount}
          />

          <MarkerEditDialog
            open={!!editing}
            onClose={() => setEditing(null)}
            value={dialogValue}
            loading={loading}
            onSave={async (draft) => {
              if (!editing) return;

              setLoading(true);
              try {
                const updatedLocation = updateStoredLocation(editing.id, draft);

                if (updatedLocation) {
                  setLocations((prev) =>
                    prev.map((loc) =>
                      loc.id === editing.id ? updatedLocation : loc
                    )
                  );
                  setEditing(updatedLocation);
                }
              } finally {
                setLoading(false);
              }
            }}
            onDelete={async () => {
              if (!editing) return;

              const idToDelete = editing.id;

              try {
                const updated = deleteStoredLocation(idToDelete);

                setLocations(updated);
                setSelectedNodes((prev) =>
                  prev.filter((id) => id !== idToDelete)
                );
                setEditing(null);
              } finally {
                setLoading(false);
              }
            }}
          />
        </MapContainer>
      </div>
    </>
  );
}