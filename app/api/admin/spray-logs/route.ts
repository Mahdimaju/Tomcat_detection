import { NextResponse } from "next/server";
import { KECAMATAN_CENTERS, KECAMATAN_LIST } from "@/lib/banjarmasin";
import { isInBanjarmasin } from "@/lib/geo";
import { isAdminAuthenticated } from "@/lib/security";
import { createSprayLog } from "@/lib/store";
import type { Kecamatan } from "@/lib/types";

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json(
      { error: "Sesi moderator diperlukan." },
      { status: 401 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  const areaName = String(body.area_name || "").trim().slice(0, 120);
  if (areaName.length < 3) {
    return NextResponse.json(
      { error: "Isi nama area penyemprotan (minimal 3 karakter)." },
      { status: 400 }
    );
  }

  const kecamatan = String(body.kecamatan || "") as Kecamatan;
  if (!KECAMATAN_LIST.includes(kecamatan)) {
    return NextResponse.json(
      { error: "Pilih kecamatan di Kota Banjarmasin." },
      { status: 400 }
    );
  }

  const agency = String(body.agency || "").trim().slice(0, 80);
  if (agency.length < 2) {
    return NextResponse.json(
      { error: "Isi nama instansi pelaksana penyemprotan." },
      { status: 400 }
    );
  }

  const center = KECAMATAN_CENTERS[kecamatan];
  const lat = body.lat !== undefined && body.lat !== "" ? Number(body.lat) : center.lat;
  const lng = body.lng !== undefined && body.lng !== "" ? Number(body.lng) : center.lng;

  if (!isInBanjarmasin(lat, lng)) {
    return NextResponse.json(
      { error: "Koordinat berada di luar Kota Banjarmasin." },
      { status: 400 }
    );
  }

  const sprayedAtRaw = String(body.sprayed_at || "").trim();
  const parsedDate = sprayedAtRaw ? new Date(sprayedAtRaw) : new Date();
  if (Number.isNaN(parsedDate.getTime())) {
    return NextResponse.json(
      { error: "Tanggal penyemprotan tidak valid." },
      { status: 400 }
    );
  }

  const notes = String(body.notes || "").trim().slice(0, 300);

  const created = await createSprayLog({
    lat,
    lng,
    area_name: areaName,
    kecamatan,
    agency,
    sprayed_at: parsedDate.toISOString(),
    notes,
  });

  return NextResponse.json({ spray_log: created }, { status: 201 });
}
