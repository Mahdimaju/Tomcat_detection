"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import {
  LockIcon,
  MapIcon,
  MedicalCrossIcon,
  RadarReticleIcon,
  ReportFlagIcon,
  ScanInsectIcon,
} from "./icons";

const CITIZEN_NAV = [
  { href: "/", label: "Peta", desktopLabel: "Peta Radar", icon: MapIcon },
  {
    href: "/cek-serangga",
    label: "Cek AI",
    desktopLabel: "Cek Serangga",
    icon: ScanInsectIcon,
  },
  {
    href: "/lapor",
    label: "Lapor",
    desktopLabel: "Lapor Cepat",
    icon: ReportFlagIcon,
  },
  {
    href: "/p3k",
    label: "P3K",
    desktopLabel: "P3K Darurat",
    icon: MedicalCrossIcon,
  },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isMapHome = pathname === "/";

  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Service worker bersifat opsional saat pengembangan lokal
      });
    }
  }, []);

  return (
    <div className="min-h-dvh flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <a href="#main-content" className="skip-link">
        Lewati ke konten utama
      </a>

      {/* Header utilitas sipil untuk desktop & tablet */}
      <header className="hidden md:block sticky top-0 z-40 h-14 bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto h-full px-4 lg:px-6 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="flex items-center gap-2.5 min-h-[44px] pr-2 rounded-lg text-[#0F172A] hover:text-[#1E293B]"
          >
            <span className="w-8 h-8 rounded-lg bg-[#0F172A] text-white flex items-center justify-center shrink-0">
              <RadarReticleIcon size={18} />
            </span>
            <span className="leading-tight">
              <span className="block text-[15px] font-extrabold tracking-tight">
                RadarTomcat
              </span>
              <span className="block text-[11px] font-medium text-[#475569]">
                Kota Banjarmasin
              </span>
            </span>
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="flex items-center gap-1"
          >
            {CITIZEN_NAV.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex items-center gap-2 min-h-[44px] px-3.5 rounded-xl text-[14px] font-semibold transition-colors ${
                    active
                      ? "bg-[#0F172A] text-white"
                      : "text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
                  }`}
                >
                  <Icon size={18} />
                  <span>{item.desktopLabel}</span>
                </Link>
              );
            })}
          </nav>

          <Link
            href="/admin"
            aria-current={pathname.startsWith("/admin") ? "page" : undefined}
            className={`inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-xl text-[13px] font-semibold border transition-colors ${
              pathname.startsWith("/admin")
                ? "bg-[#0F172A] text-white border-[#0F172A]"
                : "bg-white text-[#475569] border-[#E2E8F0] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
            }`}
          >
            <LockIcon size={15} />
            <span>Moderator</span>
          </Link>
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className={
          isMapHome
            ? "flex-1 relative outline-none"
            : "flex-1 pb-mobile-nav outline-none"
        }
      >
        {children}
      </main>

      {/* Bottom Navigation Bar 64px khusus seluler (ergonomi satu tangan) */}
      <nav
        aria-label="Navigasi bawah seluler"
        className="md:hidden fixed bottom-0 inset-x-0 z-50 h-16 bg-white border-t border-[#E2E8F0] px-1"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        <ul className="grid grid-cols-4 h-full max-w-md mx-auto">
          {CITIZEN_NAV.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <li key={item.href} className="h-full">
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative h-full min-h-[44px] flex flex-col items-center justify-center gap-1 text-[12px] leading-4 transition-colors ${
                    active
                      ? "text-[#0F172A] font-bold"
                      : "text-[#475569] font-medium hover:text-[#0F172A]"
                  }`}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute top-0 inset-x-3 h-[3px] rounded-b-full bg-[#0F172A]"
                    />
                  )}
                  <Icon size={20} />
                  <span>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
