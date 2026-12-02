import { NextResponse } from "next/server";
import { reportsToCsv, reportsToGeoJson } from "@/lib/export-utils";
import { isAdminAuthenticated } from "@/lib/security";
import { listAdminData } from "@/lib/store";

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
