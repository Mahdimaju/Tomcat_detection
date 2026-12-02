import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/security";
import { listAdminData } from "@/lib/store";
import type { PublicReport } from "@/lib/types";

export function escapeCsvCell(value: string | number | boolean | null): string {
  if (value === null || value === undefined) return "";
  let str = String(value);
  // Cegah formula injection saat dibuka di Excel/Sheets
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function reportsToCsv(reports: PublicReport[]): string {
  const headers = [
    "id",
    "created_at",
    "verified_at",
    "status",
    "kecamatan",
    "kelurahan",
    "category",
    "place_type",
    "lat",
    "lng",
    "ai_is_tomcat",
    "ai_confidence",
    "description",
    "is_demo",
  ];
  const rows = reports.map((r) =>
    [
      r.id,
      r.created_at,
      r.verified_at,
      r.status,
      r.kecamatan,
      r.kelurahan,
      r.category,
      r.place_type,
      r.lat,
      r.lng,
      r.ai_is_tomcat,
      r.ai_confidence,
      r.description,
      Boolean(r.is_demo),
    ]
      .map(escapeCsvCell)
      .join(",")
  );
  return [headers.join(","), ...rows].join("\n");
}

export function reportsToGeoJson(reports: PublicReport[]) {
  return {
    type: "FeatureCollection",
    generated_at: new Date().toISOString(),
    features: reports.map((r) => ({
      type: "Feature",
      geometry: {
        type: "Point",
        coordinates: [r.lng, r.lat],
      },
      properties: {
        id: r.id,
        status: r.status,
        kecamatan: r.kecamatan,
        kelurahan: r.kelurahan,
        category: r.category,
        place_type: r.place_type,
        description: r.description,
        ai_is_tomcat: r.ai_is_tomcat,
        ai_confidence: r.ai_confidence,
        created_at: r.created_at,
        verified_at: r.verified_at,
        is_demo: Boolean(r.is_demo),
      },
    })),
  };
}

export async function GET(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json(
      { error: "Sesi moderator diperlukan." },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(request.url);
  const format = searchParams.get("format") === "geojson" ? "geojson" : "csv";
  const fromParam = searchParams.get("from");
  const toParam = searchParams.get("to");

  const fromMs = fromParam ? new Date(`${fromParam}T00:00:00Z`).getTime() : null;
  const toMs = toParam ? new Date(`${toParam}T23:59:59.999Z`).getTime() : null;

  const { reports } = await listAdminData();
  const filtered = reports
    .filter((r) => r.status === "verified" || r.status === "sprayed")
    .filter((r) => {
      const ts = new Date(r.created_at).getTime();
      if (fromMs && Number.isFinite(fromMs) && ts < fromMs) return false;
      if (toMs && Number.isFinite(toMs) && ts > toMs) return false;
      return true;
    });

  const stamp = new Date().toISOString().slice(0, 10);

  if (format === "geojson") {
    const geojson = reportsToGeoJson(filtered);
    return new NextResponse(JSON.stringify(geojson, null, 2), {
      headers: {
        "Content-Type": "application/geo+json; charset=utf-8",
        "Content-Disposition": `attachment; filename="radartomcat-banjarmasin-${stamp}.geojson"`,
      },
    });
  }

  const csv = reportsToCsv(filtered);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="radartomcat-banjarmasin-${stamp}.csv"`,
    },
  });
}
