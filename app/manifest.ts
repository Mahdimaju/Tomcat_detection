import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "RadarTomcat Banjarmasin",
    short_name: "RadarTomcat",
    description:
      "Peta sebaran serangga Tomcat (Paederus), cek foto serangga, dan panduan darurat P3K Kota Banjarmasin.",
    start_url: "/",
    display: "standalone",
    background_color: "#F8FAFC",
    theme_color: "#0F172A",
    lang: "id",
    icons: [
      {
        src: "/icons/icon-192.svg",
        sizes: "192x192",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.svg",
        sizes: "512x512",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "P3K Darurat",
        short_name: "P3K",
        url: "/p3k",
        description: "Buka 3 langkah P3K dan rute puskesmas terdekat",
      },
      {
        name: "Lapor Cepat",
        short_name: "Lapor",
        url: "/lapor",
        description: "Laporkan temuan tomcat di sekitar Anda",
      },
    ],
  };
}
