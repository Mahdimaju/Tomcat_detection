import type { Metadata } from "next";
import { InsectCheckerClient } from "@/components/insect-checker-client";

export const metadata: Metadata = {
  title: "Cek Serangga Tomcat",
  description:
    "Periksa foto serangga yang Anda temui untuk mengenali ciri Tomcat (Paederus) dan dapatkan instruksi penanganan instan.",
};

export default function CekSeranggaPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-5 sm:py-8 space-y-5">
      <div className="space-y-1.5">
        <h1 className="text-[24px] leading-[30px] font-extrabold tracking-tight text-[#0F172A]">
          Cek Foto Serangga
        </h1>
        <p className="text-[15px] leading-[22px] text-[#475569]">
          Pastikan jenis serangga sebelum bertindak agar tidak keliru menepuk tomcat di kulit.
        </p>
      </div>

      <InsectCheckerClient />
    </div>
  );
}
