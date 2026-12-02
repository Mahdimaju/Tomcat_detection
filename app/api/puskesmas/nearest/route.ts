import { NextResponse } from "next/server";
import { DEFAULT_CENTER, PUSKESMAS_BANJARMASIN } from "@/lib/banjarmasin";
import { sortNearestPuskesmas } from "@/lib/geo";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const latRaw = Number(searchParams.get("lat"));
  const lngRaw = Number(searchParams.get("lng"));
  const limitRaw = Number(searchParams.get("limit") || "5");

  const hasValidCoords =
    Number.isFinite(latRaw) &&
    Number.isFinite(lngRaw) &&
    latRaw >= -90 &&
    latRaw <= 90 &&
    lngRaw >= -180 &&
    lngRaw <= 180;

  const lat = hasValidCoords ? latRaw : DEFAULT_CENTER.lat;
  const lng = hasValidCoords ? lngRaw : DEFAULT_CENTER.lng;
  const limit = Number.isFinite(limitRaw) ? limitRaw : 5;

  const nearest = sortNearestPuskesmas(lat, lng, limit);

  return NextResponse.json({
    origin: {
      lat,
      lng,
      used_default: !hasValidCoords,
      label: hasValidCoords ? "Lokasi GPS Anda" : DEFAULT_CENTER.label,
    },
    total_puskesmas: PUSKESMAS_BANJARMASIN.length,
    nearest,
  });
}
