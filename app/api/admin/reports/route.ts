import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/security";
import { listAdminData } from "@/lib/store";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json(
      { error: "Sesi moderator diperlukan." },
      { status: 401 }
    );
  }

  const { reports, spray_logs } = await listAdminData();
  const counts = {
    pending: reports.filter((r) => r.status === "pending").length,
    verified: reports.filter((r) => r.status === "verified").length,
    sprayed: reports.filter((r) => r.status === "sprayed").length,
    rejected: reports.filter((r) => r.status === "rejected").length,
    spray_logs: spray_logs.length,
  };

  return NextResponse.json({ reports, spray_logs, counts });
}
