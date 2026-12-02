import type { Metadata } from "next";
import { P3kClient } from "@/components/p3k-client";

export const metadata: Metadata = {
  title: "P3K Darurat & Puskesmas Terdekat",
  description:
    "3 langkah darurat pertolongan pertama saat terpapar Tomcat (Paederus), daftar 18 Puskesmas Kota Banjarmasin, dan panduan pencegahan offline.",
};

export default function P3kPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-5 sm:py-8">
      <P3kClient />
    </div>
  );
}
