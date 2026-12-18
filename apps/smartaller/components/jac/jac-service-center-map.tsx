"use client";

import { useEffect, useMemo } from "react";
import { MapContainer, Marker, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { CENTRO_MAPA_DEFAULT } from "@/lib/service-centers/constants";
import type { CentroServicioConDistancia } from "@/lib/service-centers/types";

const pinIcon = L.divIcon({
  className: "",
  html: `<div style="
    width: 26px;
    height: 26px;
    background: #ffffff;
    border: 3px solid #1c1c22;
    border-radius: 50% 50% 50% 0;
    transform: rotate(-45deg);
    box-shadow: 0 3px 8px rgba(0,0,0,0.25);
    position: relative;
  "><span style="
    position: absolute;
    inset: 6px;
    border-radius: 50%;
    background: #1c1c22;
  "></span></div>`,
  iconSize: [26, 26],
  iconAnchor: [13, 26],
});

const pinSelectedIcon = L.divIcon({
  className: "",
  html: `<div style="
    width: 34px;
    height: 34px;
    background: #1c1c22;
    border: 3px solid #ffffff;
    border-radius: 50% 50% 50% 0;
    transform: rotate(-45deg);
    box-shadow: 0 4px 12px rgba(0,0,0,0.32);
    position: relative;
  "><span style="
    position: absolute;
    inset: 9px;
    border-radius: 50%;
    background: #ffffff;
  "></span></div>`,
  iconSize: [34, 34],
  iconAnchor: [17, 34],
});

function MapViewportController({
  centros,
  selected,
}: {
  centros: CentroServicioConDistancia[];
  selected: CentroServicioConDistancia | null;
}) {
  const map = useMap();

  useEffect(() => {
    if (centros.length > 1) {
      const bounds = L.latLngBounds(
        centros.map((c) => [c.lat, c.lng] as [number, number])
      );
      map.fitBounds(bounds, { padding: [34, 34], maxZoom: 15, animate: false });
      return;
    }
    if (selected) {
      map.setView([selected.lat, selected.lng], 15, { animate: false });
      return;
    }
    map.setView(
      [CENTRO_MAPA_DEFAULT.lat, CENTRO_MAPA_DEFAULT.lng],
      CENTRO_MAPA_DEFAULT.zoom,
      { animate: false }
    );
  }, [centros, selected, map]);

  return null;
}

type JacServiceCenterMapProps = {
  centros: CentroServicioConDistancia[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  className?: string;
};

export function JacServiceCenterMap({
  centros,
  selectedId,
  onSelect,
  className = "",
}: JacServiceCenterMapProps) {
  const selected = useMemo(
    () => centros.find((c) => c.id === selectedId) ?? centros[0] ?? null,
    [centros, selectedId]
  );

  const center: [number, number] = selected
    ? [selected.lat, selected.lng]
    : [CENTRO_MAPA_DEFAULT.lat, CENTRO_MAPA_DEFAULT.lng];

  return (
    <MapContainer
      center={center}
      zoom={14}
      className={className}
      zoomControl={false}
      scrollWheelZoom={true}
      attributionControl={true}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <MapViewportController centros={centros} selected={selected} />
      {centros.map((centro) => {
        const isSelected = centro.id === selected?.id;
        return (
          <Marker
            key={centro.id}
            position={[centro.lat, centro.lng]}
            icon={isSelected ? pinSelectedIcon : pinIcon}
            zIndexOffset={isSelected ? 500 : 0}
            eventHandlers={{
              click: () => onSelect(centro.id),
            }}
          />
        );
      })}
    </MapContainer>
  );
}
