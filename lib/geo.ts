import {
  BANJARMASIN_BOUNDS,
  KECAMATAN_CENTERS,
  KECAMATAN_LIST,
  PUSKESMAS_BANJARMASIN,
} from "./banjarmasin.ts";
import type { Kecamatan, PublicReport, Puskesmas, ZoneSummary } from "./types";

const EARTH_RADIUS_KM = 6371.0088;

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_KM * c * 100) / 100;
}

/**
 * Menggeser koordinat secara acak antara minMeters hingga maxMeters
 * agar alamat rumah pelapor tidak teridentifikasi secara spesifik.
 */
export function fuzzCoordinates(
  lat: number,
  lng: number,
  minMeters = 50,
  maxMeters = 100
): { lat: number; lng: number } {
  const distance = minMeters + Math.random() * (maxMeters - minMeters);
  const bearing = Math.random() * 2 * Math.PI;
  const dLat = (distance * Math.cos(bearing)) / 111_320;
  const dLng =
    (distance * Math.sin(bearing)) /
    (111_320 * Math.cos((lat * Math.PI) / 180));

  return {
    lat: Math.round((lat + dLat) * 1e6) / 1e6,
    lng: Math.round((lng + dLng) * 1e6) / 1e6,
  };
}

export function isInBanjarmasin(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= BANJARMASIN_BOUNDS.minLat &&
    lat <= BANJARMASIN_BOUNDS.maxLat &&
    lng >= BANJARMASIN_BOUNDS.minLng &&
    lng <= BANJARMASIN_BOUNDS.maxLng
  );
}

export function inferKecamatan(lat: number, lng: number): Kecamatan {
  let nearest: Kecamatan = "Banjarmasin Tengah";
  let best = Number.POSITIVE_INFINITY;
  for (const kec of KECAMATAN_LIST) {
    const center = KECAMATAN_CENTERS[kec];
    const dist = haversineDistanceKm(lat, lng, center.lat, center.lng);
    if (dist < best) {
      best = dist;
      nearest = kec;
    }
  }
  return nearest;
}

export function sortNearestPuskesmas(
  lat: number,
  lng: number,
  limit = 5
): Puskesmas[] {
  const safeLimit = Math.max(1, Math.min(limit, PUSKESMAS_BANJARMASIN.length));
  return PUSKESMAS_BANJARMASIN.map((item) => ({
    ...item,
    distance_km: haversineDistanceKm(lat, lng, item.lat, item.lng),
  }))
    .sort((a, b) => (a.distance_km ?? 0) - (b.distance_km ?? 0))
    .slice(0, safeLimit);
}

export function computeZoneSummaries(reports: PublicReport[]): ZoneSummary[] {
  return KECAMATAN_LIST.map((kecamatan) => {
    const inKec = reports.filter((r) => r.kecamatan === kecamatan);
    const active = inKec.filter((r) => r.status === "verified");
    const sprayed = inKec.filter((r) => r.status === "sprayed");
    const skinContact = active.filter((r) => r.category === "skin_contact").length;
    const many = active.filter((r) => r.category === "sighting_many").length;

    let level: ZoneSummary["level"] = "aman";
    if (skinContact > 0 || many >= 2 || active.length >= 3) {
      level = "rawan";
    } else if (active.length > 0) {
      level = "waspada";
    }

    return {
      kecamatan,
      active_count: active.length,
      sprayed_count: sprayed.length,
      skin_contact_count: skinContact,
      level,
    };
  });
}
