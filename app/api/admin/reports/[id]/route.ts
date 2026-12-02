import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isAdminAuthenticated } from "@/lib/security";
import { updateReportStatus } from "@/lib/store";
import type { ReportStatus } from "@/lib/types";

const VALID_STATUSES = new Set<ReportStatus>([
  "pending",
  "verified",
  "sprayed",
  "rejected",
]);

export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/admin/reports/[id]">
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json(
      { error: "Sesi moderator diperlukan." },
      { status: 401 }
    );
  }

  const { id } = await ctx.params;
  let body: { status?: string };
  try {
    body = (await request.json()) as { status?: string };
  } catch {
    return NextResponse.json(
      { error: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  const status = String(body.status || "") as ReportStatus;
  if (!VALID_STATUSES.has(status)) {
    return NextResponse.json(
      { error: "Status moderasi tidak valid." },
      { status: 400 }
    );
  }

  const updated = await updateReportStatus(id, status);
  if (!updated) {
    return NextResponse.json(
      { error: "Laporan tidak ditemukan." },
      { status: 404 }
    );
  }

  return NextResponse.json({ report: updated });
}
