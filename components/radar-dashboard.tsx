"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CATEGORY_META,
  DEFAULT_CENTER,
  KECAMATAN_CENTERS,
  KECAMATAN_LIST,
  PUSKESMAS_BANJARMASIN,
  formatRelativeTimeId,
  googleMapsRouteUrl,
} from "@/lib/banjarmasin";
import { sortNearestPuskesmas } from "@/lib/geo";
import type { Kecamatan, PublicReport, SprayLog, ZoneSummary } from "@/lib/types";
import { DetailBottomSheet } from "./detail-bottom-sheet";
import {
  CloseIcon,
  LayersIcon,
  ListIcon,
  LocateGpsIcon,
  LockIcon,
  MedicalCrossIcon,
  ReportFlagIcon,
  RouteArrowIcon,
} from "./icons";
import type { SelectedMapEntity } from "./radar-leaflet-map";

const RadarLeafletMap = dynamic(
  () => import("./radar-leaflet-map").then((m) => m.RadarLeafletMap),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full bg-[#E9EEF3] flex items-center justify-center p-6">
        <p className="text-[14px] font-semibold text-[#475569]">
          Memuat peta Kota Banjarmasin...
        </p>
      </div>
    ),
  }
);

interface ReportsApiResponse {
  days: number;
  reports: PublicReport[];
  spray_logs: SprayLog[];
  zones: ZoneSummary[];
  has_demo_data: boolean;
}

const DAYS_OPTIONS = [
  { value: 1, label: "24 Jam" },
  { value: 7, label: "7 Hari" },
  { value: 30, label: "30 Hari" },
] as const;

export function RadarDashboard() {
  const searchParams = useSearchParams();
  const [days, setDays] = useState<number>(7);
  const [kecamatan, setKecamatan] = useState<string>("");
  const [category, setCategory] = useState<string>("all");

  const [reports, setReports] = useState<PublicReport[]>([]);
  const [sprayLogs, setSprayLogs] = useState<SprayLog[]>([]);
  const [zones, setZones] = useState<ZoneSummary[]>([]);
  const [hasDemoData, setHasDemoData] = useState<boolean>(false);

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [showHeatmap, setShowHeatmap] = useState<boolean>(true);
  const [showPuskesmas, setShowPuskesmas] = useState<boolean>(true);
  const [showListDrawer, setShowListDrawer] = useState<boolean>(false);

  const [selected, setSelected] = useState<SelectedMapEntity | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsStatus, setGpsStatus] = useState<"idle" | "locating" | "granted" | "denied">("idle");
  const [hideGpsBanner, setHideGpsBanner] = useState<boolean>(false);
  const [focusCoords, setFocusCoords] = useState<{
    lat: number;
    lng: number;
    zoom?: number;
    seq: number;
  } | null>(() => {
    const lat = Number(searchParams.get("lat"));
    const lng = Number(searchParams.get("lng"));
    if (Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0) {
      return { lat, lng, zoom: 15, seq: 1 };
    }
    return null;
  });
  const [toast, setToast] = useState<string | null>(() => {
    if (searchParams.get("submitted") !== "1") return null;
    return searchParams.get("verified") === "1"
      ? "Laporan diterima dan langsung tampil di peta."
      : "Laporan diterima dengan status Menunggu Verifikasi moderator.";
  });
  const [reloadSeq, setReloadSeq] = useState<number>(0);
  const focusSeq = useRef(1);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const fetchReports = useCallback(() => {
    setReloadSeq((n) => n + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function load() {
      const params = new URLSearchParams({ days: String(days) });
      if (kecamatan) params.set("kecamatan", kecamatan);
      if (category !== "all") params.set("category", category);

      try {
        const res = await fetch(`/api/reports?${params.toString()}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) throw new Error("Gagal mengambil data laporan.");
        const data = (await res.json()) as ReportsApiResponse;
        if (!active) return;
        setReports(data.reports);
        setSprayLogs(data.spray_logs);
        setZones(data.zones);
        setHasDemoData(data.has_demo_data);
        setError(null);
      } catch (err) {
        if (!active || (err instanceof DOMException && err.name === "AbortError")) {
          return;
        }
        setError(
          "Tidak dapat memuat data peta saat ini. Periksa koneksi Anda lalu coba lagi."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
      controller.abort();
    };
  }, [days, kecamatan, category, reloadSeq]);

  const requestGps = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsStatus("denied");
      return;
    }
    setGpsStatus("locating");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserLocation(coords);
        setGpsStatus("granted");
        focusSeq.current += 1;
        setFocusCoords({ ...coords, zoom: 14, seq: focusSeq.current });
      },
      () => {
        setGpsStatus("denied");
        setHideGpsBanner(false);
        focusSeq.current += 1;
        setFocusCoords({
          lat: DEFAULT_CENTER.lat,
          lng: DEFAULT_CENTER.lng,
          zoom: 13,
          seq: focusSeq.current,
        });
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }, []);

  const handleKecamatanSelect = (value: string) => {
    setKecamatan(value);
    if (value && value in KECAMATAN_CENTERS) {
      const c = KECAMATAN_CENTERS[value as Kecamatan];
      focusSeq.current += 1;
      setFocusCoords({ lat: c.lat, lng: c.lng, zoom: 14, seq: focusSeq.current });
    } else {
      focusSeq.current += 1;
      setFocusCoords({
        lat: DEFAULT_CENTER.lat,
        lng: DEFAULT_CENTER.lng,
        zoom: 13,
        seq: focusSeq.current,
      });
    }
  };

  const zoneTotals = useMemo(() => {
    const rawan = zones.filter((z) => z.level === "rawan").length;
    const waspada = zones.filter((z) => z.level === "waspada").length;
    const aman = zones.filter((z) => z.level === "aman").length;
    return { rawan, waspada, aman };
  }, [zones]);

  const nearestPuskesmas = useMemo(() => {
    const origin = userLocation ?? DEFAULT_CENTER;
    return sortNearestPuskesmas(origin.lat, origin.lng, 1)[0];
  }, [userLocation]);

  const selectedId =
    selected?.kind === "report"
      ? selected.data.id
      : selected?.kind === "spray_log"
        ? selected.data.id
        : selected?.kind === "puskesmas"
          ? `pkm-${selected.data.id}`
          : null;

  const isEmptyResult = !loading && !error && reports.length === 0 && sprayLogs.length === 0;
  const activeTimeLabel =
    days === 1 ? "24 jam" : days === 7 ? "7 hari" : "30 hari";

  return (
    <div className="relative w-full h-[calc(100dvh-64px)] md:h-[calc(100dvh-56px)] overflow-hidden bg-[#E9EEF3]">
      <h1 className="sr-only">
        Peta Radar Sebaran Serangga Tomcat Kota Banjarmasin
      </h1>

      {/* Peta layar penuh */}
      <RadarLeafletMap
        reports={reports}
        puskesmas={PUSKESMAS_BANJARMASIN}
        sprayLogs={sprayLogs}
        showHeatmap={showHeatmap}
        showPuskesmas={showPuskesmas}
        focusCoords={focusCoords}
        userLocation={userLocation}
        selectedId={selectedId}
        onSelect={(entity) => {
          setShowListDrawer(false);
          setSelected(entity);
        }}
      />

      {/* Floating Top Bar: Filter + Status Zona */}
      <div className="pointer-events-none fixed md:absolute top-0 inset-x-0 z-[700] p-3 md:p-4 flex flex-col gap-2 max-w-4xl">
        <div className="pointer-events-auto float-surface rounded-2xl p-2 flex flex-wrap items-center gap-2">
          <div className="flex-1 min-w-[140px]">
            <label htmlFor="filter-kecamatan" className="sr-only">
              Filter Kecamatan
            </label>
            <select
              id="filter-kecamatan"
              value={kecamatan}
              onChange={(e) => handleKecamatanSelect(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-[#F1F5F9] text-[#0F172A] text-[13px] font-semibold border border-[#E2E8F0]"
            >
              <option value="">Semua Kecamatan (5)</option>
              {KECAMATAN_LIST.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-days" className="sr-only">
              Rentang Waktu
            </label>
            <select
              id="filter-days"
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              className="min-h-[44px] px-3 rounded-xl bg-[#F1F5F9] text-[#0F172A] text-[13px] font-semibold border border-[#E2E8F0] font-mono-data"
            >
              {DAYS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-category" className="sr-only">
              Kategori Laporan
            </label>
            <select
              id="filter-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="min-h-[44px] px-3 rounded-xl bg-[#F1F5F9] text-[#0F172A] text-[13px] font-semibold border border-[#E2E8F0]"
            >
              <option value="all">Semua Kategori</option>
              <option value="sighting">Temuan Serangga</option>
              <option value="skin_contact">Kasus Paparan</option>
              <option value="sprayed">Sudah Disemprot</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => setShowListDrawer((prev) => !prev)}
            aria-expanded={showListDrawer}
            aria-label="Buka daftar laporan dan puskesmas"
            className={`inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-xl text-[13px] font-bold border transition-colors ${
              showListDrawer
                ? "bg-[#0F172A] text-white border-[#0F172A]"
                : "bg-white text-[#0F172A] border-[#CBD5E1] hover:bg-[#F1F5F9]"
            }`}
          >
            <ListIcon size={17} />
            <span className="hidden sm:inline">Daftar</span>
          </button>

          <Link
            href="/admin"
            aria-label="Portal Moderator"
            className="md:hidden inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl bg-white text-[#475569] border border-[#E2E8F0] hover:bg-[#F1F5F9]"
          >
            <LockIcon size={17} />
          </Link>
        </div>

        {/* Compact Status Pill Bar (Scrollable horizontal, tanpa scroll halaman) */}
        <div
          aria-label="Ringkasan status zona kecamatan"
          className="pointer-events-auto flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar"
        >
          <div className="float-surface rounded-full px-3 py-1.5 flex items-center gap-3 text-[12px] font-semibold shrink-0">
            <span className="inline-flex items-center gap-1.5 text-[#991B1B]">
              <span
                aria-hidden="true"
                className="w-2.5 h-2.5 rounded-full bg-[#DC2626]"
              />
              <span>Rawan:</span>
              <span className="font-mono-data font-bold">{zoneTotals.rawan}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#92400E]">
              <span
                aria-hidden="true"
                className="w-2.5 h-2.5 rounded-full bg-[#D97706]"
              />
              <span>Waspada:</span>
              <span className="font-mono-data font-bold">{zoneTotals.waspada}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#065F46]">
              <span
                aria-hidden="true"
                className="w-2.5 h-2.5 rounded-full bg-[#059669]"
              />
              <span>Aman:</span>
              <span className="font-mono-data font-bold">{zoneTotals.aman}</span>
            </span>
          </div>

          {zones.map((z) => {
            const shortName = z.kecamatan.replace("Banjarmasin ", "");
            const active = kecamatan === z.kecamatan;
            const dotColor =
              z.level === "rawan"
                ? "bg-[#DC2626]"
                : z.level === "waspada"
                  ? "bg-[#D97706]"
                  : "bg-[#059669]";
            return (
              <button
                key={z.kecamatan}
                type="button"
                onClick={() =>
                  handleKecamatanSelect(active ? "" : z.kecamatan)
                }
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1 rounded-full text-[12px] font-semibold border shrink-0 transition-colors ${
                  active
                    ? "bg-[#0F172A] text-white border-[#0F172A]"
                    : "float-surface text-[#0F172A] hover:bg-[#F1F5F9]"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`w-2 h-2 rounded-full ${dotColor}`}
                />
                <span>{shortName}</span>
                <span className="font-mono-data opacity-85">{z.active_count}</span>
              </button>
            );
          })}

          {hasDemoData && (
            <span className="float-surface rounded-full px-3 py-1.5 text-[11px] font-semibold text-[#475569] shrink-0">
              Mode Simulasi Lokal
            </span>
          )}
        </div>

        {/* Banner GPS tidak memblokir peta */}
        {gpsStatus === "denied" && !hideGpsBanner && (
          <div
            role="status"
            className="pointer-events-auto float-surface rounded-xl px-3.5 py-2 flex items-center justify-between gap-2 text-[12px] text-[#0F172A] max-w-md"
          >
            <span>
              Aktifkan GPS untuk melihat puskesmas terdekat. Peta dipusatkan di Siring Menara Pandang.
            </span>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={requestGps}
                className="min-h-[36px] px-2.5 rounded-lg bg-[#0F172A] text-white font-bold"
              >
                Coba Lagi
              </button>
              <button
                type="button"
                onClick={() => setHideGpsBanner(true)}
                aria-label="Tutup pemberitahuan GPS"
                className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-[#475569] hover:bg-[#F1F5F9]"
              >
                <CloseIcon size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Status Loading & Error */}
      {loading && (
        <div
          role="status"
          aria-live="polite"
          className="fixed md:absolute top-32 left-1/2 -translate-x-1/2 z-[750] float-surface rounded-full px-4 py-2 text-[13px] font-semibold text-[#0F172A]"
        >
          Memuat titik laporan Banjarmasin...
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="fixed md:absolute top-36 left-4 right-4 md:left-1/2 md:-translate-x-1/2 md:max-w-md z-[760] rounded-2xl bg-[#FEF2F2] border border-[#FECACA] p-4 shadow-md flex flex-col gap-3"
        >
          <p className="text-[14px] font-semibold text-[#991B1B]">{error}</p>
          <button
            type="button"
            onClick={fetchReports}
            className="self-start min-h-[44px] px-4 rounded-xl bg-[#DC2626] text-white text-[13px] font-bold hover:bg-[#B91C1C]"
          >
            Muat Ulang Data
          </button>
        </div>
      )}

      {/* Empty State tenang hijau lembut */}
      {isEmptyResult && (
        <div className="fixed md:absolute top-40 left-4 right-4 md:left-1/2 md:-translate-x-1/2 md:max-w-md z-[740] rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] p-4 shadow-[0_4px_12px_rgba(15,23,42,0.08)] space-y-3">
          <p className="text-[14px] font-semibold text-[#065F46]">
            Belum ada laporan tomcat aktif di{" "}
            {kecamatan || "Kota Banjarmasin"} dalam {activeTimeLabel} terakhir.
          </p>
          <div className="flex flex-wrap gap-2">
            {days < 30 && (
              <button
                type="button"
                onClick={() => setDays(30)}
                className="min-h-[44px] px-3.5 rounded-xl bg-[#047857] text-white text-[13px] font-bold hover:bg-[#065F46]"
              >
                Lihat 30 Hari Terakhir
              </button>
            )}
            {(kecamatan || category !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setKecamatan("");
                  setCategory("all");
                }}
                className="min-h-[44px] px-3.5 rounded-xl bg-white text-[#065F46] border border-[#A7F3D0] text-[13px] font-bold hover:bg-[#F8FAFC]"
              >
                Reset Filter
              </button>
            )}
          </div>
        </div>
      )}

      {/* Kontrol mengambang kanan bawah (44x44px min + jarak 8px) */}
      <div className="fixed md:absolute right-3 md:right-4 bottom-20 md:bottom-6 z-[720] flex flex-col items-end gap-2">
        <button
          type="button"
          onClick={requestGps}
          aria-label="Pusatkan peta ke lokasi GPS saya"
          title="Lokasi Saya"
          className={`min-w-[44px] min-h-[44px] px-3 rounded-xl float-surface inline-flex items-center justify-center gap-2 text-[12px] font-bold transition-colors ${
            gpsStatus === "granted"
              ? "bg-[#0F172A] text-white border-[#0F172A]"
              : "text-[#0F172A] hover:bg-[#F1F5F9]"
          }`}
        >
          <LocateGpsIcon size={18} />
          <span className="hidden sm:inline">
            {gpsStatus === "locating" ? "Mencari..." : "GPS"}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setShowPuskesmas((v) => !v)}
          aria-pressed={showPuskesmas}
          aria-label="Tampilkan atau sembunyikan layer 18 Puskesmas"
          className={`min-w-[44px] min-h-[44px] px-3 rounded-xl inline-flex items-center justify-center gap-2 text-[12px] font-bold border shadow-[0_4px_12px_rgba(15,23,42,0.08)] transition-colors ${
            showPuskesmas
              ? "bg-[#047857] text-white border-[#047857]"
              : "bg-white text-[#0F172A] border-[#E2E8F0] hover:bg-[#F1F5F9]"
          }`}
        >
          <MedicalCrossIcon size={17} />
          <span className="hidden sm:inline">Puskesmas</span>
        </button>

        <button
          type="button"
          onClick={() => setShowHeatmap((v) => !v)}
          aria-pressed={showHeatmap}
          aria-label="Tampilkan atau sembunyikan layer heatmap"
          className={`min-w-[44px] min-h-[44px] px-3 rounded-xl inline-flex items-center justify-center gap-2 text-[12px] font-bold border shadow-[0_4px_12px_rgba(15,23,42,0.08)] transition-colors ${
            showHeatmap
              ? "bg-[#0F172A] text-white border-[#0F172A]"
              : "bg-white text-[#0F172A] border-[#E2E8F0] hover:bg-[#F1F5F9]"
          }`}
        >
          <LayersIcon size={17} />
          <span className="hidden sm:inline">Heatmap</span>
        </button>

        {nearestPuskesmas && (
          <a
            href={googleMapsRouteUrl(nearestPuskesmas.lat, nearestPuskesmas.lng)}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] px-3.5 rounded-xl bg-white text-[#065F46] border border-[#A7F3D0] shadow-[0_4px_12px_rgba(15,23,42,0.08)] inline-flex items-center gap-2 text-[12px] font-bold hover:bg-[#ECFDF5] transition-colors"
            title={`Rute ke ${nearestPuskesmas.name}`}
          >
            <RouteArrowIcon size={15} />
            <span>Rute Terdekat</span>
          </a>
        )}

        <Link
          href="/lapor"
          className="min-h-[48px] px-4 rounded-xl bg-[#0F172A] text-white shadow-[0_4px_12px_rgba(15,23,42,0.18)] inline-flex items-center gap-2 text-[14px] font-extrabold hover:bg-[#1E293B] transition-colors"
        >
          <ReportFlagIcon size={17} />
          <span>Lapor Cepat</span>
        </Link>
      </div>

      {/* Daftar aksesibel (alternatif keyboard/screen-reader untuk pin peta) */}
      {showListDrawer && (
        <aside
          aria-label="Daftar laporan aktif dan puskesmas"
          className="fixed md:absolute top-[132px] md:top-[128px] bottom-16 md:bottom-4 left-3 right-3 md:left-4 md:right-auto md:w-[380px] z-[850] bg-white border border-[#E2E8F0] rounded-2xl shadow-[0_4px_20px_rgba(15,23,42,0.14)] flex flex-col overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between">
            <h2 className="text-[15px] font-bold text-[#0F172A]">
              Laporan Tampil ({reports.length})
            </h2>
            <button
              type="button"
              onClick={() => setShowListDrawer(false)}
              aria-label="Tutup daftar laporan"
              className="min-w-[44px] min-h-[44px] -mr-2 rounded-xl flex items-center justify-center text-[#475569] hover:bg-[#F1F5F9]"
            >
              <CloseIcon size={18} />
            </button>
          </div>
          <div className="overflow-y-auto divide-y divide-[#E2E8F0] p-2 space-y-1">
            {reports.length === 0 ? (
              <p className="p-3 text-[13px] text-[#475569]">
                Tidak ada laporan yang cocok dengan filter aktif.
              </p>
            ) : (
              reports.map((r) => {
                const meta = CATEGORY_META[r.category];
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      setSelected({ kind: "report", data: r });
                      setShowListDrawer(false);
                      focusSeq.current += 1;
                      setFocusCoords({
                        lat: r.lat,
                        lng: r.lng,
                        zoom: 15,
                        seq: focusSeq.current,
                      });
                    }}
                    className="w-full text-left p-3 rounded-xl hover:bg-[#F1F5F9] transition-colors space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                          r.status === "sprayed"
                            ? "bg-[#ECFDF5] text-[#065F46]"
                            : meta.severity === "danger"
                              ? "bg-[#FEF2F2] text-[#991B1B]"
                              : "bg-[#FFFBEB] text-[#92400E]"
                        }`}
                      >
                        {r.status === "sprayed" ? "Disemprot" : meta.shortLabel}
                      </span>
                      <span className="text-[11px] font-mono-data text-[#475569]">
                        {formatRelativeTimeId(r.created_at)}
                      </span>
                    </div>
                    <p className="text-[14px] font-bold text-[#0F172A]">
                      {r.kelurahan}
                    </p>
                    <p className="text-[12px] text-[#475569]">{r.kecamatan}</p>
                  </button>
                );
              })
            )}
          </div>
        </aside>
      )}

      {/* Bottom Sheet Detail Pin */}
      <DetailBottomSheet
        key={selectedId ?? "closed"}
        entity={selected}
        userLocation={userLocation}
        onClose={() => setSelected(null)}
        onNotify={showToast}
      />

      {/* Toast Notification di atas bottom nav */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-4 right-4 md:left-1/2 md:-translate-x-1/2 md:max-w-md z-[1100] rounded-xl bg-[#0F172A] text-white px-4 py-3 text-[13px] font-semibold shadow-lg flex items-center justify-between gap-3"
        >
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Tutup notifikasi"
            className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-white/80 hover:text-white"
          >
            <CloseIcon size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
