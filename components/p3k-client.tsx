"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import {
  DEFAULT_CENTER,
  PUSKESMAS_BANJARMASIN,
  googleMapsRouteUrl,
} from "@/lib/banjarmasin";
import { sortNearestPuskesmas } from "@/lib/geo";
import type { Puskesmas } from "@/lib/types";
import {
  AlertTriangleIcon,
  CheckIcon,
  LocateGpsIcon,
  MedicalCrossIcon,
  PhoneIcon,
  RouteArrowIcon,
  ShieldCheckIcon,
} from "./icons";

const TRIAGE_STEPS = [
  {
    step: 1,
    title: "Singkirkan Tanpa Memencet",
    body: "Tiup perlahan atau geser serangga menggunakan selembar kertas. Jangan ditepuk atau dipencet dengan tangan kosong karena toksin paederin keluar saat tubuh serangga hancur.",
  },
  {
    step: 2,
    title: "Cuci Air Mengalir & Sabun 1 Menit",
    body: "Segera bilas area kulit yang tersentuh dengan air bersih mengalir dan sabun selama minimal 1 menit. Setelah itu, kompres dingin selama 10-15 menit untuk meredakan rasa panas.",
  },
  {
    step: 3,
    title: "Jangan Digaruk & Pantau Tanda Bahaya",
    body: "Jangan menggaruk luka atau memecahkan lepuhan. Segera ke Puskesmas apabila terkena dekat mata, muncul demam, atau lepuh meluas.",
  },
] as const;

const PREVENTION_ITEMS = [
  {
    id: "warm-light",
    label: "Ganti lampu teras putih terang menjadi warna kuning (warm white) agar tidak menarik tomcat.",
  },
  {
    id: "window-mesh",
    label: "Pasang kasa nyamuk pada jendela dan lubang ventilasi yang terbuka malam hari.",
  },
  {
    id: "door-gap",
    label: "Tutup celah bawah pintu saat malam hari, khususnya setelah hujan turun.",
  },
  {
    id: "shake-linen",
    label: "Kibaskan handuk, sprei, bantal, dan pakaian sebelum dipakai.",
  },
  {
    id: "trim-bushes",
    label: "Bersihkan rumput lembap atau tumpukan tanaman basah di sekitar dinding rumah.",
  },
] as const;

const CHECKLIST_STORAGE_KEY = "radartomcat_p3k_checklist_v1";

function subscribeOnline(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

export function P3kClient() {
  const online = useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true
  );
  const [showAllPuskesmas, setShowAllPuskesmas] = useState<boolean>(false);
  const [puskesmasList, setPuskesmasList] = useState<Puskesmas[]>(() =>
    sortNearestPuskesmas(DEFAULT_CENTER.lat, DEFAULT_CENTER.lng, 5)
  );
  const [originLabel, setOriginLabel] = useState<string>(DEFAULT_CENTER.label);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [loadingNearest, setLoadingNearest] = useState<boolean>(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [checkedIds, setCheckedIds] = useState<string[]>([]);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      try {
        const saved = localStorage.getItem(CHECKLIST_STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) setCheckedIds(parsed.map(String));
        }
      } catch {
        // Abaikan bila localStorage tidak tersedia
      }
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  const loadNearest = useCallback(
    async (lat: number, lng: number, limit: number, label: string) => {
      setLoadingNearest(true);
      try {
        const res = await fetch(
          `/api/puskesmas/nearest?lat=${lat}&lng=${lng}&limit=${limit}`,
          { cache: "no-store" }
        );
        if (!res.ok) throw new Error("offline");
        const data = (await res.json()) as { nearest: Puskesmas[] };
        setPuskesmasList(data.nearest);
        setOriginLabel(label);
      } catch {
        // Fallback offline lokal menggunakan 18 titik puskesmas yang sudah dibundel
        setPuskesmasList(sortNearestPuskesmas(lat, lng, limit));
        setOriginLabel(`${label} (hitungan offline)`);
      } finally {
        setLoadingNearest(false);
      }
    },
    []
  );

  const handleFindNearestGps = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsError(
        "Perangkat tidak mendukung GPS. Menampilkan urutan jarak dari Siring Menara Pandang."
      );
      return;
    }
    setGpsError(null);
    setLoadingNearest(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserCoords(coords);
        loadNearest(
          coords.lat,
          coords.lng,
          showAllPuskesmas ? PUSKESMAS_BANJARMASIN.length : 5,
          "Lokasi GPS Anda"
        );
      },
      () => {
        setLoadingNearest(false);
        setGpsError(
          "Aktifkan GPS untuk melihat puskesmas terdekat dari posisi Anda. Saat ini diurutkan dari Siring Menara Pandang."
        );
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleToggleAll = () => {
    const nextShowAll = !showAllPuskesmas;
    setShowAllPuskesmas(nextShowAll);
    const coords = userCoords ?? DEFAULT_CENTER;
    loadNearest(
      coords.lat,
      coords.lng,
      nextShowAll ? PUSKESMAS_BANJARMASIN.length : 5,
      userCoords ? "Lokasi GPS Anda" : DEFAULT_CENTER.label
    );
  };

  const toggleChecklist = (id: string) => {
    setCheckedIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id];
      try {
        localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Abaikan
      }
      return next;
    });
  };

  return (
    <div className="space-y-8">
      {/* Header status offline */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <h1 className="text-[24px] leading-[30px] font-extrabold tracking-tight text-[#0F172A]">
            Panduan Darurat P3K Tomcat
          </h1>
          <p className="text-[15px] leading-[22px] text-[#475569]">
            Ikuti 3 langkah pertama segera jika kulit bersentuhan dengan serangga tomcat.
          </p>
        </div>

        <span
          role="status"
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-bold border shrink-0 ${
            online
              ? "bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]"
              : "bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]"
          }`}
        >
          <ShieldCheckIcon size={15} />
          <span>{online ? "Tersedia Offline" : "Mode Offline Aktif"}</span>
        </span>
      </div>

      {/* Mode Triage Cepat: 3 Langkah Darurat */}
      <section aria-labelledby="triage-heading" className="space-y-3.5">
        <h2
          id="triage-heading"
          className="text-[14px] font-bold uppercase tracking-wide text-[#475569]"
        >
          Mode Triage Cepat (3 Langkah Darurat)
        </h2>

        <ol className="space-y-3">
          {TRIAGE_STEPS.map((item) => (
            <li
              key={item.step}
              className="bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 flex items-start gap-4"
            >
              <span
                aria-hidden="true"
                className="w-11 h-11 rounded-xl bg-[#0F172A] text-white font-mono-data text-[20px] font-extrabold flex items-center justify-center shrink-0"
              >
                {item.step}
              </span>
              <div className="space-y-1">
                <h3 className="text-[18px] leading-6 font-bold text-[#0F172A]">
                  {item.title}
                </h3>
                <p className="text-[15px] leading-[22px] text-[#0F172A]">
                  {item.body}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <div
          role="note"
          className="rounded-2xl bg-[#FEF2F2] border border-[#FECACA] p-4 flex items-start gap-3 text-[#991B1B]"
        >
          <AlertTriangleIcon size={22} className="shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="text-[15px] font-extrabold">
              Tanda Bahaya: Segera ke Puskesmas atau IGD
            </h3>
            <p className="text-[14px] leading-5">
              Luka terkena area mata atau kelopak, demam, nyeri hebat, lepuhan bernanah, atau ruam meluas cepat.
            </p>
          </div>
        </div>
      </section>

      {/* Puskesmas Terdekat */}
      <section aria-labelledby="puskesmas-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="puskesmas-heading"
              className="text-[18px] leading-6 font-bold text-[#0F172A]"
            >
              Puskesmas Rujukan Terdekat ({PUSKESMAS_BANJARMASIN.length} Titik)
            </h2>
            <p className="text-[13px] text-[#475569]">
              Diurutkan dari: <strong className="text-[#0F172A]">{originLabel}</strong>
            </p>
          </div>

          <button
            type="button"
            onClick={handleFindNearestGps}
            disabled={loadingNearest}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-[#0F172A] text-white text-[13px] font-bold hover:bg-[#1E293B] disabled:opacity-60 transition-colors"
          >
            <LocateGpsIcon size={16} />
            <span>
              {loadingNearest ? "Menghitung Jarak..." : "Cari Puskesmas Terdekat"}
            </span>
          </button>
        </div>

        {gpsError && (
          <p
            role="status"
            className="rounded-xl bg-[#FFFBEB] border border-[#FDE68A] px-3.5 py-2.5 text-[13px] font-medium text-[#92400E]"
          >
            {gpsError}
          </p>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {puskesmasList.map((pkm) => (
            <article
              key={pkm.id}
              className="bg-white border border-[#E2E8F0] rounded-2xl p-4 flex flex-col justify-between gap-3.5"
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-8 h-8 rounded-lg bg-[#059669] text-white flex items-center justify-center shrink-0">
                      <MedicalCrossIcon size={16} />
                    </span>
                    <h3 className="text-[16px] leading-5 font-bold text-[#0F172A]">
                      {pkm.name}
                    </h3>
                  </div>
                  {pkm.distance_km !== undefined && (
                    <span className="px-2.5 py-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-[12px] font-mono-data font-bold shrink-0">
                      {pkm.distance_km.toFixed(1)} km
                    </span>
                  )}
                </div>
                <p className="text-[12px] font-semibold text-[#475569]">
                  {pkm.kecamatan}
                </p>
                <p className="text-[13px] leading-5 text-[#0F172A]">
                  {pkm.address}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <a
                  href={googleMapsRouteUrl(pkm.lat, pkm.lng)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 rounded-xl bg-[#047857] text-white text-[13px] font-bold hover:bg-[#065F46] transition-colors"
                >
                  <RouteArrowIcon size={15} />
                  <span>Buka Rute Maps</span>
                </a>
                <a
                  href={`tel:${pkm.phone.replace(/[^0-9+]/g, "")}`}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 rounded-xl bg-[#F1F5F9] text-[#0F172A] border border-[#CBD5E1] text-[13px] font-semibold hover:bg-[#E2E8F0] transition-colors"
                >
                  <PhoneIcon size={15} />
                  <span className="font-mono-data truncate">{pkm.phone}</span>
                </a>
              </div>
            </article>
          ))}
        </div>

        <button
          type="button"
          onClick={handleToggleAll}
          className="min-h-[44px] px-4 rounded-xl bg-white border border-[#CBD5E1] text-[13px] font-bold text-[#0F172A] hover:bg-[#F1F5F9]"
        >
          {showAllPuskesmas
            ? "Tampilkan 5 Terdekat Saja"
            : `Lihat Semua ${PUSKESMAS_BANJARMASIN.length} Puskesmas Banjarmasin`}
        </button>
      </section>

      {/* Checklist Pencegahan Rumah */}
      <section
        aria-labelledby="prevention-heading"
        className="bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2
              id="prevention-heading"
              className="text-[18px] leading-6 font-bold text-[#0F172A]"
            >
              Checklist Pencegahan di Rumah
            </h2>
            <p className="text-[13px] text-[#475569]">
              Langkah praktis saat musim hujan dan kelembapan tinggi.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-[#F1F5F9] text-[#0F172A] text-[12px] font-mono-data font-bold">
            {checkedIds.length}/{PREVENTION_ITEMS.length} selesai
          </span>
        </div>

        <ul className="space-y-2">
          {PREVENTION_ITEMS.map((item) => {
            const checked = checkedIds.includes(item.id);
            return (
              <li key={item.id}>
                <label
                  className={`flex items-start gap-3 p-3 rounded-xl border min-h-[48px] transition-colors ${
                    checked
                      ? "bg-[#ECFDF5] border-[#A7F3D0]"
                      : "bg-[#F8FAFC] border-[#E2E8F0] hover:bg-[#F1F5F9]"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleChecklist(item.id)}
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                      checked
                        ? "bg-[#047857] border-[#047857] text-white"
                        : "bg-white border-[#64748B]"
                    }`}
                  >
                    {checked && <CheckIcon size={13} />}
                  </span>
                  <span
                    className={`text-[14px] leading-5 ${
                      checked ? "text-[#065F46] line-through" : "text-[#0F172A]"
                    }`}
                  >
                    {item.label}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Disclaimer Medis */}
      <p className="rounded-xl bg-[#F1F5F9] border border-[#E2E8F0] px-4 py-3 text-[13px] leading-5 text-[#475569]">
        <strong className="text-[#0F172A]">Disclaimer Medis:</strong> Panduan ini disusun sebagai edukasi pertolongan pertama awal untuk paparan tomcat dan tidak menggantikan pemeriksaan maupun resep dari dokter atau tenaga kesehatan.
      </p>
    </div>
  );
}
