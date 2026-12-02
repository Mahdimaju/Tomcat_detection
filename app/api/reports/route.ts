import { NextResponse } from "next/server";
import { KECAMATAN_LIST } from "@/lib/banjarmasin";
import {
  computeZoneSummaries,
  fuzzCoordinates,
  inferKecamatan,
  isInBanjarmasin,
} from "@/lib/geo";
import {
  checkRateLimit,
  getRequestClientMeta,
  sanitizeImageDataUrl,
  verifyTurnstileToken,
} from "@/lib/security";
import { createReport, listPublicReports } from "@/lib/store";
import type { Kecamatan, PlaceType, ReportCategory } from "@/lib/types";

const VALID_CATEGORIES = new Set<ReportCategory>([
  "sighting_few",
  "sighting_many",
  "skin_contact",
]);

const VALID_PLACE_TYPES = new Set<PlaceType>([
  "public_space",
  "residential",
  "campus",
  "commercial",
]);

const ONE_HOUR_MS = 60 * 60 * 1000;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const daysRaw = Number(searchParams.get("days") || "7");
  const days = [1, 7, 30].includes(daysRaw) ? daysRaw : 7;
  const kecamatan = searchParams.get("kecamatan") || null;
  const category = searchParams.get("category") || null;
  const status = searchParams.get("status") || null;

  let bbox: [number, number, number, number] | null = null;
  const bboxParam = searchParams.get("bbox");
  if (bboxParam) {
    const parts = bboxParam.split(",").map(Number);
    if (parts.length === 4 && parts.every(Number.isFinite)) {
      bbox = [parts[0], parts[1], parts[2], parts[3]];
    }
  }

  const { reports, spray_logs } = await listPublicReports({
    days,
    kecamatan,
    category,
    status,
    bbox,
  });

  // Ringkasan status zona dihitung pada rentang waktu yang dipilih di seluruh kota
  const { reports: allInWindow } = await listPublicReports({ days });
  const zones = computeZoneSummaries(allInWindow);
  const has_demo_data =
    reports.some((r) => r.is_demo) || spray_logs.some((s) => s.is_demo);

  return NextResponse.json({
    days,
    reports,
    spray_logs,
    zones,
    has_demo_data,
  });
}

export async function POST(request: Request) {
  const { ip, reporterHash } = getRequestClientMeta(request);

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  const turnstile = await verifyTurnstileToken(
    typeof body.turnstile_token === "string" ? body.turnstile_token : undefined,
    ip
  );
  if (!turnstile.ok) {
    return NextResponse.json({ error: turnstile.error }, { status: 403 });
  }

  const rate = checkRateLimit("reports", reporterHash, 3, ONE_HOUR_MS);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error:
          "Anda sudah mengirim 3 laporan dalam 1 jam terakhir. Coba lagi nanti untuk menjaga akurasi data.",
        reset_at: new Date(rate.resetAt).toISOString(),
      },
      { status: 429 }
    );
  }

  const lat = Number(body.lat);
  const lng = Number(body.lng);
  if (!isInBanjarmasin(lat, lng)) {
    return NextResponse.json(
      {
        error:
          "Koordinat berada di luar wilayah Kota Banjarmasin. Geser pin ke lokasi di Banjarmasin.",
      },
      { status: 400 }
    );
  }

  const category = String(body.category || "") as ReportCategory;
  if (!VALID_CATEGORIES.has(category)) {
    return NextResponse.json(
      { error: "Pilih kategori temuan yang valid." },
      { status: 400 }
    );
  }

  const placeType = String(body.place_type || "") as PlaceType;
  if (!VALID_PLACE_TYPES.has(placeType)) {
    return NextResponse.json(
      { error: "Pilih jenis lokasi yang valid." },
      { status: 400 }
    );
  }

  const kecamatanInput = String(body.kecamatan || "") as Kecamatan;
  const kecamatan: Kecamatan = KECAMATAN_LIST.includes(kecamatanInput)
    ? kecamatanInput
    : inferKecamatan(lat, lng);

  const kelurahan = String(body.kelurahan || "").trim().slice(0, 80);
  if (kelurahan.length < 2) {
    return NextResponse.json(
      { error: "Isi nama kelurahan atau patokan lokasi (minimal 2 karakter)." },
      { status: 400 }
    );
  }

  const description = String(body.description || "").trim().slice(0, 200);

  const imgCheck = sanitizeImageDataUrl(
    typeof body.photo_data_url === "string" ? body.photo_data_url : null
  );
  if (!imgCheck.ok) {
    return NextResponse.json({ error: imgCheck.error }, { status: 400 });
  }

  const aiIsTomcat =
    typeof body.ai_is_tomcat === "boolean" ? body.ai_is_tomcat : null;
  const aiConfidenceRaw =
    typeof body.ai_confidence === "number" &&
    Number.isFinite(body.ai_confidence)
      ? Math.max(0, Math.min(1, Math.round(body.ai_confidence * 100) / 100))
      : null;

  // Privasi: geser koordinat permukiman 50-100m, ruang publik 20-45m
  const fuzzed =
    placeType === "residential"
      ? fuzzCoordinates(lat, lng, 50, 100)
      : fuzzCoordinates(lat, lng, 20, 45);

  // Laporan tanpa foto otomatis masuk pending; laporan berfoto dengan skor AI >= 0.85 langsung tampil
  const autoVerified =
    Boolean(imgCheck.dataUrl) &&
    aiIsTomcat === true &&
    (aiConfidenceRaw ?? 0) >= 0.85;

  const created = await createReport({
    lat: fuzzed.lat,
    lng: fuzzed.lng,
    kecamatan,
    kelurahan,
    category,
    place_type: placeType,
    description,
    photo_url: imgCheck.dataUrl,
    ai_is_tomcat: aiIsTomcat,
    ai_confidence: aiConfidenceRaw,
    reporter_hash: reporterHash,
    status: autoVerified ? "verified" : "pending",
  });

  return NextResponse.json(
    {
      report: created,
      auto_verified: autoVerified,
      remaining_quota: rate.remaining,
    },
    { status: 201 }
  );
}
