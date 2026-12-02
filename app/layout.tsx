import type { Metadata, Viewport } from "next";
import "@fontsource/plus-jakarta-sans/400.css";
import "@fontsource/plus-jakarta-sans/500.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "@fontsource/plus-jakarta-sans/800.css";
import "@fontsource/jetbrains-mono/500.css";
import "@fontsource/jetbrains-mono/700.css";
import "./globals.css";
import { AppShell } from "@/components/app-shell";

export const metadata: Metadata = {
  title: {
    default: "RadarTomcat Banjarmasin | Peta Sebaran, Cek Serangga & P3K",
    template: "%s | RadarTomcat Banjarmasin",
  },
  description:
    "Peta radar sebaran serangga Tomcat (Paederus) Kota Banjarmasin, pelaporan cepat tanpa login, pemeriksa foto serangga, serta panduan P3K dan rute 18 Puskesmas terdekat.",
  applicationName: "RadarTomcat Banjarmasin",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "RadarTomcat",
  },
};

export const viewport: Viewport = {
  themeColor: "#0F172A",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
