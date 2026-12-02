"use client";

import L from "leaflet";
import { useEffect, useRef } from "react";

interface MiniLocationPickerProps {
  lat: number;
  lng: number;
  onChange: (lat: number, lng: number) => void;
}

export function MiniLocationPicker({
  lat,
  lng,
  onChange,
}: MiniLocationPickerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  const initialCoordsRef = useRef<[number, number]>([lat, lng]);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;
    const [initLat, initLng] = initialCoordsRef.current;

    const map = L.map(el, {
      center: [initLat, initLng],
      zoom: 15,
      minZoom: 12,
      maxZoom: 18,
      zoomControl: true,
    });

    L.tileLayer(
      "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
      {
        subdomains: "abcd",
        maxZoom: 19,
        attribution: "&copy; OpenStreetMap &copy; CARTO",
      }
    ).addTo(map);

    const pinIcon = L.divIcon({
      className: "picker-pin",
      iconSize: [36, 36],
      iconAnchor: [18, 18],
      html: `<div style="width:36px;height:36px;display:flex;align-items:center;justify-content:center;">
        <div style="width:20px;height:20px;border-radius:9999px;background:#0F172A;border:3px solid #FFFFFF;box-shadow:0 3px 8px rgba(15,23,42,0.35);"></div>
      </div>`,
    });

    const marker = L.marker([initLat, initLng], {
      icon: pinIcon,
      draggable: true,
      title: "Geser pin lokasi temuan",
    }).addTo(map);

    marker.on("dragend", () => {
      const pos = marker.getLatLng();
      onChangeRef.current(
        Math.round(pos.lat * 1e6) / 1e6,
        Math.round(pos.lng * 1e6) / 1e6
      );
    });

    map.on("click", (e: L.LeafletMouseEvent) => {
      const nextLat = Math.round(e.latlng.lat * 1e6) / 1e6;
      const nextLng = Math.round(e.latlng.lng * 1e6) / 1e6;
      marker.setLatLng([nextLat, nextLng]);
      onChangeRef.current(nextLat, nextLng);
    });

    mapRef.current = map;
    markerRef.current = marker;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!mapRef.current || !markerRef.current) return;
    markerRef.current.setLatLng([lat, lng]);
    mapRef.current.panTo([lat, lng], { animate: true, duration: 0.25 });
  }, [lat, lng]);

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label="Peta mini pilih titik lokasi laporan"
      className="w-full h-56 rounded-xl overflow-hidden border border-[#CBD5E1]"
    />
  );
}
