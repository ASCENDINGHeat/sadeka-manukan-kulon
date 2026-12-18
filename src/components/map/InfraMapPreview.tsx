"use client";

import React from "react";
import { MapContainer, TileLayer, CircleMarker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";

interface InfraMapPreviewProps {
  latitude: number;
  longitude: number;
  title: string;
  subtitle?: string;
  kondisi?: "BAIK" | "PEMELIHARAAN" | "PERLU_PERBAIKAN";
}

const KONDISI_COLOR: Record<
  NonNullable<InfraMapPreviewProps["kondisi"]>,
  string
> = {
  BAIK: "#10b981",
  PEMELIHARAAN: "#f59e0b",
  PERLU_PERBAIKAN: "#ef4444",
};

export function InfraMapPreview({
  latitude,
  longitude,
  title,
  subtitle,
  kondisi = "BAIK",
}: InfraMapPreviewProps) {
  const color = KONDISI_COLOR[kondisi] ?? "#2563eb";

  return (
    <div className="h-72 w-full overflow-hidden rounded-xl border border-gray-200 z-0 relative">
      <MapContainer
        center={[latitude, longitude]}
        zoom={16}
        scrollWheelZoom={false}
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <CircleMarker
          center={[latitude, longitude]}
          radius={10}
          pathOptions={{
            color,
            fillColor: color,
            fillOpacity: 0.85,
            weight: 2,
          }}
        >
          <Popup>
            <div className="text-xs">
              <p className="font-semibold text-gray-900">{title}</p>
              {subtitle && <p className="text-gray-600 mt-0.5">{subtitle}</p>}
              <p className="text-gray-500 mt-1 font-mono">
                {latitude.toFixed(6)}, {longitude.toFixed(6)}
              </p>
            </div>
          </Popup>
        </CircleMarker>
      </MapContainer>
    </div>
  );
}
