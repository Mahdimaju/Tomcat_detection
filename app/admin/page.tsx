import type { Metadata } from "next";
import { AdminPortalClient } from "@/components/admin-portal-client";

export const metadata: Metadata = {
  title: "Portal Moderasi & Penyemprotan",
  description:
    "Antrean verifikasi laporan warga, pencatatan log penyemprotan instansi, dan ekspor data CSV/GeoJSON RadarTomcat Banjarmasin.",
};

export default function AdminPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-5 sm:py-8 space-y-5">
      <div className="space-y-1.5">
        <h1 className="text-[24px] leading-[30px] font-extrabold tracking-tight text-[#0F172A]">
          Portal Moderasi &amp; Status Penyemprotan
        </h1>
        <p className="text-[15px] leading-[22px] text-[#475569]">
          Validasi laporan masuk, catat tindak lanjut penyemprotan di lapangan, dan unduh data untuk koordinasi.
        </p>
      </div>

      <AdminPortalClient />
    </div>
  );
}
