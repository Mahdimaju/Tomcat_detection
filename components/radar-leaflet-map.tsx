"use client";

import L from "leaflet";
import { useEffect, useRef } from "react";
import {
  CATEGORY_META,
  DEFAULT_CENTER,
  isRecentUrgent,
} from "@/lib/banjarmasin";
import type { PublicReport, Puskesmas, SprayLog } from "@/lib/types";

export type SelectedMapEntity =
  | { kind: "report"; data: PublicReport }
  | { kind: "puskesmas"; data: Puskesmas }
  | { kind: "spray_log"; data: SprayLog };

interface RadarLeafletMapProps {
  reports: PublicReport[];
  puskesmas: Puskesmas[];
  sprayLogs: SprayLog[];
  showHeatmap: boolean;
  showPuskesmas: boolean;
  focusCoords: { lat: number; lng: number; zoom?: number; seq: number } | null;
  userLocation: { lat: number; lng: number } | null;
  selectedId: string | null;
  onSelect: (entity: SelectedMapEntity) => void;
}

interface ReportCluster {
  lat: number;
  lng: number;
  items: PublicReport[];
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function clusterReports(
  map: L.Map,
  reports: PublicReport[],
  radiusPx = 46
): ReportCluster[] {
  const zoom = map.getZoom();
  if (zoom >= 15) {
    return reports.map((r) => ({ lat: r.lat, lng: r.lng, items: [r] }));
  }

  const buckets: Array<{ cx: number; cy: number; items: PublicReport[] }> = [];
  for (const r of reports) {
    const pt = map.latLngToLayerPoint([r.lat, r.lng]);
    let matched = false;
    for (const bucket of buckets) {
      const dx = bucket.cx - pt.x;
      const dy = bucket.cy - pt.y;
      if (Math.hypot(dx, dy) <= radiusPx) {
        const n = bucket.items.length;
        bucket.cx = (bucket.cx * n + pt.x) / (n + 1);
        bucket.cy = (bucket.cy * n + pt.y) / (n + 1);
        bucket.items.push(r);
        matched = true;
        break;
      }
    }
    if (!matched) {
      buckets.push({ cx: pt.x, cy: pt.y, items: [r] });
    }
  }

  return buckets.map((b) => {
    const avgLat = b.items.reduce((s, i) => s + i.lat, 0) / b.items.length;
    const avgLng = b.items.reduce((s, i) => s + i.lng, 0) / b.items.length;
    return { lat: avgLat, lng: avgLng, items: b.items };
  });
}

function buildReportPinIcon(report: PublicReport, isSelected: boolean): L.DivIcon {
  const isSprayed = report.status === "sprayed";
  const isDanger =
    !isSprayed &&
    (report.category === "skin_contact" || report.category === "sighting_many");
  const urgent = isDanger && isRecentUrgent(report.created_at);
  const ringBorder = isSelected ? "3px solid #0F172A" : "2px solid #FFFFFF";

  if (isSprayed) {
    return L.divIcon({
      className: "radar-pin-hit",
      iconSize: [44, 44],
      iconAnchor: [22, 22],
      html: `<div style="width:44px;height:44px;display:flex;align-items:center;justify-content:center;">
        <div style="width:28px;height:28px;border-radius:9999px;background:#059669;border:${ringBorder};box-shadow:0 2px 6px rgba(15,23,42,0.28);display:flex;align-items:center;justify-content:center;">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="square" aria-hidden="true">
            <path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3z"/>
            <path d="M9 12.2l2.2 2.2 4.2-4.4"/>
          </svg>
        </div>
      </div>`,
    });
  }

  const fill = isDanger ? "#DC2626" : "#D97706";
  const dotSize = isDanger ? 22 : 18;
  return L.divIcon({
    className: "radar-pin-hit",
    iconSize: [44, 44],
    iconAnchor: [22, 22],
    html: `<div style="width:44px;height:44px;display:flex;align-items:center;justify-content:center;position:relative;">
      <div style="width:${dotSize}px;height:${dotSize}px;border-radius:9999px;background:${fill};border:${ringBorder};box-shadow:0 2px 8px rgba(15,23,42,0.3);position:relative;">
        ${urgent ? '<span class="radar-pin-urgent-ring"></span>' : ""}
      </div>
    </div>`,
  });
}

function buildClusterIcon(items: PublicReport[]): L.DivIcon {
  const hasDanger = items.some(
    (r) =>
      r.status !== "sprayed" &&
      (r.category === "skin_contact" || r.category === "sighting_many")
  );
  const hasWarning = items.some(
    (r) => r.status !== "sprayed" && r.category === "sighting_few"
  );
  // Gunakan shade kontras AA tinggi (#B45309 / #047857 / #DC2626) untuk angka putih
  const bg = hasDanger ? "#DC2626" : hasWarning ? "#B45309" : "#047857";
  return L.divIcon({
    className: "radar-cluster-hit",
    iconSize: [44, 44],
    iconAnchor: [22, 22],
    html: `<div style="width:44px;height:44px;border-radius:9999px;background:${bg};color:#FFFFFF;border:2.5px solid #FFFFFF;box-shadow:0 4px 10px rgba(15,23,42,0.28);display:flex;align-items:center;justify-content:center;font-family:var(--font-mono);font-size:13px;font-weight:700;">
      ${items.length}
    </div>`,
  });
}

function buildSprayLogIcon(isSelected: boolean): L.DivIcon {
  const border = isSelected ? "3px solid #0F172A" : "2px solid #FFFFFF";
  return L.divIcon({
    className: "radar-spray-hit",
    iconSize: [44, 44],
    iconAnchor: [22, 22],
    html: `<div style="width:44px;height:44px;display:flex;align-items:center;justify-content:center;">
      <div style="width:28px;height:28px;border-radius:9999px;background:#059669;border:${border};box-shadow:0 2px 6px rgba(15,23,42,0.24);display:flex;align-items:center;justify-content:center;">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="square" aria-hidden="true">
          <path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3z"/>
          <path d="M9 12.2l2.2 2.2 4.2-4.4"/>
        </svg>
      </div>
    </div>`,
  });
}

function buildPuskesmasIcon(isSelected: boolean): L.DivIcon {
  const border = isSelected ? "3px solid #0F172A" : "2px solid #FFFFFF";
  return L.divIcon({
    className: "radar-pkm-hit",
    iconSize: [44, 44],
    iconAnchor: [22, 22],
    html: `<div style="width:44px;height:44px;display:flex;align-items:center;justify-content:center;">
      <div style="width:26px;height:26px;border-radius:7px;background:#059669;border:${border};box-shadow:0 2px 6px rgba(15,23,42,0.25);display:flex;align-items:center;justify-content:center;">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="square" aria-hidden="true">
          <path d="M12 5v14M5 12h14"/>
        </svg>
      </div>
    </div>`,
  });
}

export function RadarLeafletMap({
  reports,
  puskesmas,
  sprayLogs,
  showHeatmap,
  showPuskesmas,
  focusCoords,
  userLocation,
  selectedId,
  onSelect,
}: RadarLeafletMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const heatmapLayerRef = useRef<L.LayerGroup | null>(null);
  const clusterLayerRef = useRef<L.LayerGroup | null>(null);
  const puskesmasLayerRef = useRef<L.LayerGroup | null>(null);
  const userLayerRef = useRef<L.LayerGroup | null>(null);

  const propsRef = useRef({
    reports,
    puskesmas,
    sprayLogs,
    showHeatmap,
    showPuskesmas,
    selectedId,
    onSelect,
  });

  useEffect(() => {
    propsRef.current = {
      reports,
      puskesmas,
      sprayLogs,
      showHeatmap,
      showPuskesmas,
      selectedId,
      onSelect,
    };
  }, [reports, puskesmas, sprayLogs, showHeatmap, showPuskesmas, selectedId, onSelect]);

  const redrawDynamicLayers = () => {
    const map = mapRef.current;
    const heatGroup = heatmapLayerRef.current;
    const clusterGroup = clusterLayerRef.current;
    const pkmGroup = puskesmasLayerRef.current;
    if (!map || !heatGroup || !clusterGroup || !pkmGroup) return;

    const {
      reports: currReports,
      puskesmas: currPkm,
      sprayLogs: currSprays,
      showHeatmap: currHeat,
      showPuskesmas: currShowPkm,
      selectedId: currSelected,
      onSelect: handleSelect,
    } = propsRef.current;

    // 1. Heatmap termal intensitas temuan aktif (verifikasi, non-sprayed)
    heatGroup.clearLayers();
    if (currHeat) {
      const active = currReports.filter((r) => r.status === "verified");
      for (const r of active) {
        const isHigh =
          r.category === "skin_contact" || r.category === "sighting_many";
        const outerRadius = isHigh ? 480 : 320;
        const innerRadius = isHigh ? 210 : 140;
        const outerColor = isHigh ? "#DC2626" : "#D97706";
        L.circle([r.lat, r.lng], {
          radius: outerRadius,
          stroke: false,
          fillColor: outerColor,
          fillOpacity: isHigh ? 0.14 : 0.1,
          interactive: false,
        }).addTo(heatGroup);
        L.circle([r.lat, r.lng], {
          radius: innerRadius,
          stroke: false,
          fillColor: outerColor,
          fillOpacity: isHigh ? 0.24 : 0.18,
          interactive: false,
        }).addTo(heatGroup);
      }
    }

    // 2. Marker cluster + pin laporan + log penyemprotan
    clusterGroup.clearLayers();
    const clusters = clusterReports(map, currReports);
    for (const cluster of clusters) {
      if (cluster.items.length > 1) {
        const marker = L.marker([cluster.lat, cluster.lng], {
          icon: buildClusterIcon(cluster.items),
          title: `${cluster.items.length} laporan di area ini`,
          alt: `Klaster ${cluster.items.length} laporan tomcat`,
        });
        marker.on("click", () => {
          const bounds = L.latLngBounds(
            cluster.items.map((item) => [item.lat, item.lng] as [number, number])
          );
          map.fitBounds(bounds.pad(0.4), {
            maxZoom: Math.min(16, map.getZoom() + 2),
          });
        });
        marker.addTo(clusterGroup);
      } else {
        const report = cluster.items[0];
        const marker = L.marker([report.lat, report.lng], {
          icon: buildReportPinIcon(report, currSelected === report.id),
          title: `${CATEGORY_META[report.category].shortLabel}: ${report.kelurahan}`,
          alt: escapeHtml(`${report.kelurahan}, ${report.kecamatan}`),
        });
        marker.on("click", () => handleSelect({ kind: "report", data: report }));
        marker.addTo(clusterGroup);
      }
    }

    for (const log of currSprays) {
      const marker = L.marker([log.lat, log.lng], {
        icon: buildSprayLogIcon(currSelected === log.id),
        title: `Sudah disemprot: ${log.area_name}`,
        alt: `Log penyemprotan ${log.area_name}`,
      });
      marker.on("click", () => handleSelect({ kind: "spray_log", data: log }));
      marker.addTo(clusterGroup);
    }

    // 3. Layer 18 Puskesmas rujukan
    pkmGroup.clearLayers();
    if (currShowPkm) {
      for (const pkm of currPkm) {
        const marker = L.marker([pkm.lat, pkm.lng], {
          icon: buildPuskesmasIcon(currSelected === `pkm-${pkm.id}`),
          title: pkm.name,
          alt: `${pkm.name}, ${pkm.kecamatan}`,
        });
        marker.on("click", () => handleSelect({ kind: "puskesmas", data: pkm }));
        marker.addTo(pkmGroup);
      }
    }
  };

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [DEFAULT_CENTER.lat, DEFAULT_CENTER.lng],
      zoom: 13,
      minZoom: 11,
      maxZoom: 18,
      zoomControl: false,
      attributionControl: true,
    });

    const positron = L.tileLayer(
      "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
      {
        subdomains: "abcd",
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
      }
    );

    let switchedFallback = false;
    positron.on("tileerror", () => {
      if (switchedFallback) return;
      switchedFallback = true;
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "&copy; OpenStreetMap contributors",
      }).addTo(map);
    });
    positron.addTo(map);

    heatmapLayerRef.current = L.layerGroup().addTo(map);
    clusterLayerRef.current = L.layerGroup().addTo(map);
    puskesmasLayerRef.current = L.layerGroup().addTo(map);
    userLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    map.on("zoomend", redrawDynamicLayers);
    redrawDynamicLayers();

    return () => {
      map.off("zoomend", redrawDynamicLayers);
      map.remove();
      mapRef.current = null;
      heatmapLayerRef.current = null;
      clusterLayerRef.current = null;
      puskesmasLayerRef.current = null;
      userLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    redrawDynamicLayers();
  }, [reports, puskesmas, sprayLogs, showHeatmap, showPuskesmas, selectedId]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusCoords) return;
    map.flyTo([focusCoords.lat, focusCoords.lng], focusCoords.zoom ?? 14, {
      duration: 0.45,
    });
  }, [focusCoords]);

  useEffect(() => {
    const group = userLayerRef.current;
    if (!group) return;
    group.clearLayers();
    if (!userLocation) return;

    L.circle([userLocation.lat, userLocation.lng], {
      radius: 90,
      stroke: false,
      fillColor: "#0F172A",
      fillOpacity: 0.12,
      interactive: false,
    }).addTo(group);

    L.circleMarker([userLocation.lat, userLocation.lng], {
      radius: 7,
      color: "#FFFFFF",
      weight: 2.5,
      fillColor: "#0F172A",
      fillOpacity: 1,
      interactive: false,
    }).addTo(group);
  }, [userLocation]);

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label="Peta interaktif sebaran serangga Tomcat Kota Banjarmasin"
      className="w-full h-full"
    />
  );
}
