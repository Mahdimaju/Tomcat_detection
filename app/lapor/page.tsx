import type { Metadata } from "next";
import { ReportForm } from "@/components/report-form";

export const metadata: Metadata = {
  title: "Lapor Cepat Tanpa Login",
  description:
    "Laporkan kemunculan serangga Tomcat (Paederus) di Kota Banjarmasin secara anonim dengan privasi lokasi otomatis.",
};

export default function LaporPage() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-5 sm:py-8 space-y-5">
      <div className="space-y-1.5">
        <h1 className="text-[24px] leading-[30px] font-extrabold tracking-tight text-[#0F172A]">
          Lapor Cepat Temuan Tomcat
        </h1>
        <p className="text-[15px] leading-[22px] text-[#475569]">
          Kirim lokasi temuan tanpa login agar warga sekitar dan petugas cepat waspada.
        </p>
      </div>

      <ReportForm />
    </div>
  );
}
