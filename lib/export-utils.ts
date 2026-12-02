import type { PublicReport } from "./types";

export function escapeCsvCell(
  value: string | number | boolean | null | undefined
): string {
  if (value === null || value === undefined) return "";
  let str = String(value);
  // Cegah formula injection saat dibuka di spreadsheet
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
