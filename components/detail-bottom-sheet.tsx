"use client";

import { useEffect, useRef, useState } from "react";
import {
  CATEGORY_META,
  PLACE_TYPE_LABELS,
  STATUS_LABELS,
  formatRelativeTimeId,
  googleMapsRouteUrl,
} from "@/lib/banjarmasin";
import { haversineDistanceKm } from "@/lib/geo";
import {
  ChevronDownIcon,
  ChevronUpIcon,
  CloseIcon,
  MedicalCrossIcon,
  PhoneIcon,
  RouteArrowIcon,
  ShareIcon,
  ShieldCheckIcon,
} from "./icons";
import type { SelectedMapEntity } from "./radar-leaflet-map";

interface DetailBottomSheetProps {
  entity: SelectedMapEntity | null;
  userLocation: { lat: number; lng: number } | null;
  onClose: () => void;
  onNotify: (message: string) => void;
}

export function DetailBottomSheet({
  entity,
  userLocation,
  onClose,
  onNotify,
}: DetailBottomSheetProps) {
  const [expanded, setExpanded] = useState(false);
  const [zoomPhotoUrl, setZoomPhotoUrl] = useState<string | null>(null);
  const touchStartY = useRef<number | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setExpanded(false);
    setZoomPhotoUrl(null);
    if (entity) {
      requestAnimationFrame(() => closeBtnRef.current?.focus());
    }
  }, [entity]);

  useEffect(() => {
    if (!entity) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (zoomPhotoUrl) {
          setZoomPhotoUrl(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [entity, zoomPhotoUrl, onClose]);

  if (!entity) return null;

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartY.current = e.touches[0]?.clientY ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartY.current === null) return;
    const delta = (e.changedTouches[0]?.clientY ?? 0) - touchStartY.current;
    touchStartY.current = null;
    if (delta < -40) setExpanded(true);
    else if (delta > 50) {
      if (expanded) setExpanded(false);
      else onClose();
    }
  };

  const shareLocation = async (title: string, text: string, lat: number, lng: number) => {
    const shareUrl = `${window.location.origin}/?lat=${lat.toFixed(5)}&lng=${lng.toFixed(5)}`;
    try {
      if (navigator.share) {
        await navigator.share({ title, text, url: shareUrl });
        onNotify("Tautan peringatan dibagikan.");
        return;
      }
    } catch {
      // Pengguna membatalkan dialog share
      return;
    }
    try {
      await navigator.clipboard.writeText(`${text} ${shareUrl}`);
      onNotify("Tautan peringatan disalin ke papan klip.");
    } catch {
      onNotify(`Salin tautan: ${shareUrl}`);
    }
  };

  const sheetHeightClass = expanded ? "max-h-[80dvh]" : "max-h-[48dvh]";

  return (
    <>
      <section
        role="dialog"
        aria-modal="false"
        aria-label="Detail titik peta"
        className={`fixed md:absolute left-0 right-0 md:left-4 md:right-auto md:w-[400px] bottom-16 md:bottom-4 z-[900] bg-white border border-[#E2E8F0] rounded-t-2xl md:rounded-2xl shadow-[0_4px_20px_rgba(15,23,42,0.14)] flex flex-col transition-all duration-150 ${sheetHeightClass}`}
      >
        {/* Drag handle + single-pointer expand toggle (WCAG 2.5.7) */}
        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="px-4 pt-2.5 pb-2 border-b border-[#E2E8F0] flex items-center justify-between gap-2 shrink-0"
        >
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-2 -ml-2 text-[12px] font-semibold text-[#475569] hover:text-[#0F172A] rounded-lg"
            aria-expanded={expanded}
          >
            {expanded ? <ChevronDownIcon size={16} /> : <ChevronUpIcon size={16} />}
            <span>{expanded ? "Ringkas panel" : "Perluas detail"}</span>
          </button>

          <div
            aria-hidden="true"
            className="w-10 h-1 rounded-full bg-[#CBD5E1] hidden sm:block"
          />

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Tutup panel detail"
            className="min-w-[44px] min-h-[44px] -mr-2 rounded-xl flex items-center justify-center text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
          >
            <CloseIcon size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto space-y-3.5">
          {entity.kind === "report" && (() => {
            const report = entity.data;
            const cat = CATEGORY_META[report.category];
            const isSprayed = report.status === "sprayed";
            const badgeStyle = isSprayed
              ? "bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]"
              : cat.severity === "danger"
                ? "bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]"
                : "bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]";

            return (
              <>
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[12px] font-bold border ${badgeStyle}`}
                    >
                      {isSprayed ? STATUS_LABELS.sprayed : cat.label}
                    </span>
                    {report.is_demo && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#F1F5F9] text-[#475569] border border-[#E2E8F0]">
                        Data Simulasi
                      </span>
                    )}
                    <span className="text-[12px] font-medium text-[#475569] font-mono-data">
                      {formatRelativeTimeId(report.created_at)}
                    </span>
                  </div>
                  <h2 className="text-[18px] leading-6 font-bold text-[#0F172A]">
                    {report.kelurahan}
                  </h2>
                  <p className="text-[13px] text-[#475569]">
                    {report.kecamatan} · {PLACE_TYPE_LABELS[report.place_type]}
                  </p>
                </div>

                {report.photo_url ? (
                  <button
                    type="button"
                    onClick={() => setZoomPhotoUrl(report.photo_url)}
                    className="block w-full overflow-hidden rounded-xl border border-[#E2E8F0] text-left group"
                    aria-label="Perbesar foto bukti laporan"
                  >
                    <img
                      src={report.photo_url}
                      alt={`Foto bukti laporan di ${report.kelurahan}`}
                      loading="lazy"
                      width={640}
                      height={360}
                      className="w-full aspect-video object-cover group-hover:opacity-95 transition-opacity"
                    />
                  </button>
                ) : (
                  <div className="rounded-xl bg-[#F1F5F9] border border-[#E2E8F0] px-3 py-2.5 text-[13px] text-[#475569]">
                    Tidak ada foto bukti yang dilampirkan pada laporan ini.
                  </div>
                )}

                {report.description && (
                  <p className="text-[15px] leading-[22px] text-[#0F172A]">
                    {report.description}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#475569]">
                  {report.ai_confidence !== null && (
                    <span className="px-2.5 py-1 rounded-lg bg-[#F1F5F9] font-mono-data">
                      Pra-deteksi: {Math.round(report.ai_confidence * 100)}%
                    </span>
                  )}
                  <span className="px-2.5 py-1 rounded-lg bg-[#F1F5F9] font-mono-data">
                    {report.lat.toFixed(4)}, {report.lng.toFixed(4)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      shareLocation(
                        `Waspada Tomcat: ${report.kelurahan}`,
                        `Laporan ${cat.shortLabel} di ${report.kelurahan}, ${report.kecamatan}.`,
                        report.lat,
                        report.lng
                      )
                    }
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-3 rounded-xl bg-[#0F172A] text-white text-[13px] font-bold hover:bg-[#1E293B] transition-colors"
                  >
                    <ShareIcon size={16} />
                    <span>Bagikan</span>
                  </button>
                  <a
                    href={googleMapsRouteUrl(report.lat, report.lng)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-3 rounded-xl bg-white text-[#0F172A] border border-[#CBD5E1] text-[13px] font-bold hover:bg-[#F1F5F9] transition-colors"
                  >
                    <RouteArrowIcon size={16} />
                    <span>Tandai Rute</span>
                  </a>
                </div>
              </>
            );
          })()}

          {entity.kind === "puskesmas" && (() => {
            const pkm = entity.data;
            const dist = userLocation
              ? haversineDistanceKm(userLocation.lat, userLocation.lng, pkm.lat, pkm.lng)
              : null;

            return (
              <>
                <div className="flex items-start gap-3">
                  <span className="w-10 h-10 rounded-xl bg-[#059669] text-white flex items-center justify-center shrink-0">
                    <MedicalCrossIcon size={20} />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex px-2.5 py-0.5 rounded-full text-[12px] font-bold bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0]">
                        Puskesmas Rujukan
                      </span>
                      {dist !== null && (
                        <span className="text-[12px] font-bold text-[#0F172A] font-mono-data">
                          {dist.toFixed(1)} km
                        </span>
                      )}
                    </div>
                    <h2 className="text-[18px] leading-6 font-bold text-[#0F172A] mt-1">
                      {pkm.name}
                    </h2>
                    <p className="text-[13px] text-[#475569]">{pkm.kecamatan}</p>
                  </div>
                </div>

                <p className="text-[14px] leading-5 text-[#0F172A] bg-[#F1F5F9] rounded-xl p-3">
                  {pkm.address}
                </p>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <a
                    href={googleMapsRouteUrl(pkm.lat, pkm.lng)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-3 rounded-xl bg-[#047857] text-white text-[13px] font-bold hover:bg-[#065F46] transition-colors"
                  >
                    <RouteArrowIcon size={16} />
                    <span>Buka Rute Maps</span>
                  </a>
                  <a
                    href={`tel:${pkm.phone.replace(/[^0-9+]/g, "")}`}
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-3 rounded-xl bg-white text-[#0F172A] border border-[#CBD5E1] text-[13px] font-bold hover:bg-[#F1F5F9] transition-colors"
                  >
                    <PhoneIcon size={16} />
                    <span className="font-mono-data truncate">{pkm.phone}</span>
                  </a>
                </div>
              </>
            );
          })()}

          {entity.kind === "spray_log" && (() => {
            const log = entity.data;
            return (
              <>
                <div className="flex items-start gap-3">
                  <span className="w-10 h-10 rounded-xl bg-[#059669] text-white flex items-center justify-center shrink-0">
                    <ShieldCheckIcon size={20} />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex px-2.5 py-0.5 rounded-full text-[12px] font-bold bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0]">
                        Area Sudah Disemprot
                      </span>
                      {log.is_demo && (
                        <span className="inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#F1F5F9] text-[#475569] border border-[#E2E8F0]">
                          Data Simulasi
                        </span>
                      )}
                    </div>
                    <h2 className="text-[18px] leading-6 font-bold text-[#0F172A] mt-1">
                      {log.area_name}
                    </h2>
                    <p className="text-[13px] text-[#475569]">
                      {log.kecamatan} · {log.agency}
                    </p>
                  </div>
                </div>

                <p className="text-[13px] font-mono-data text-[#475569]">
                  Waktu penyemprotan:{" "}
                  {new Date(log.sprayed_at).toLocaleString("id-ID", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </p>

                {log.notes && (
                  <p className="text-[15px] leading-[22px] text-[#0F172A]">
                    {log.notes}
                  </p>
                )}

                <a
                  href={googleMapsRouteUrl(log.lat, log.lng)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl bg-white text-[#0F172A] border border-[#CBD5E1] text-[13px] font-bold hover:bg-[#F1F5F9] transition-colors"
                >
                  <RouteArrowIcon size={16} />
                  <span>Lihat Lokasi di Google Maps</span>
                </a>
              </>
            );
          })()}
        </div>
      </section>

      {/* Lightbox perbesar foto */}
      {zoomPhotoUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau foto ukuran penuh"
          className="fixed inset-0 z-[1200] bg-[#0F172A]/85 flex items-center justify-center p-4"
          onClick={() => setZoomPhotoUrl(null)}
        >
          <div
            className="relative max-w-3xl w-full bg-white rounded-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#E2E8F0]">
              <span className="text-[14px] font-bold text-[#0F172A]">
                Foto Bukti Laporan
              </span>
              <button
                type="button"
                onClick={() => setZoomPhotoUrl(null)}
                aria-label="Tutup pratinjau foto"
                className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-[#0F172A] hover:bg-[#F1F5F9]"
              >
                <CloseIcon size={20} />
              </button>
            </div>
            <img
              src={zoomPhotoUrl}
              alt="Foto bukti laporan diperbesar"
              width={1080}
              height={720}
              className="w-full max-h-[75dvh] object-contain bg-[#0F172A]"
            />
          </div>
        </div>
      )}
    </>
  );
}
