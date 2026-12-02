"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  CATEGORY_META,
  DEFAULT_CENTER,
  KECAMATAN_CENTERS,
  KECAMATAN_LIST,
  PLACE_TYPE_LABELS,
} from "@/lib/banjarmasin";
import {
  PENDING_REPORT_DRAFT_KEY,
  compressPhotoClient,
  type PendingScanDraft,
} from "@/lib/client-image";
import { inferKecamatan, isInBanjarmasin } from "@/lib/geo";
import type { Kecamatan, PlaceType, ReportCategory } from "@/lib/types";
import {
  AlertTriangleIcon,
  CameraIcon,
  CheckIcon,
  CloseIcon,
  LocateGpsIcon,
  ShieldCheckIcon,
} from "./icons";

const MiniLocationPicker = dynamic(
  () => import("./mini-location-picker").then((m) => m.MiniLocationPicker),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-56 rounded-xl bg-[#E9EEF3] border border-[#E2E8F0] flex items-center justify-center text-[13px] font-semibold text-[#475569]">
        Memuat peta lokasi...
      </div>
    ),
  }
);

const CATEGORIES: ReportCategory[] = [
  "sighting_few",
  "sighting_many",
  "skin_contact",
];

const PLACE_TYPES: PlaceType[] = [
  "public_space",
  "residential",
  "campus",
  "commercial",
];

export function ReportForm() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [lat, setLat] = useState<number>(DEFAULT_CENTER.lat);
  const [lng, setLng] = useState<number>(DEFAULT_CENTER.lng);
  const [kecamatan, setKecamatan] = useState<Kecamatan>("Banjarmasin Tengah");
  const [kelurahan, setKelurahan] = useState<string>("");
  const [category, setCategory] = useState<ReportCategory>("sighting_few");
  const [placeType, setPlaceType] = useState<PlaceType>("residential");
  const [description, setDescription] = useState<string>("");

  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [photoSizeKb, setPhotoSizeKb] = useState<number | null>(null);
  const [compressing, setCompressing] = useState<boolean>(false);
  const [aiDraft, setAiDraft] = useState<{
    isTomcat: boolean;
    confidence: number;
    label: string;
  } | null>(null);

  const [gpsNotice, setGpsNotice] = useState<string | null>(null);
  const [locating, setLocating] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [kelurahanError, setKelurahanError] = useState<string | null>(null);

  // Muat draf foto + hasil AI jika pengguna datang dari /cek-serangga
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      try {
        const raw = sessionStorage.getItem(PENDING_REPORT_DRAFT_KEY);
        if (!raw) return;
        const draft = JSON.parse(raw) as PendingScanDraft;
        if (draft.photoDataUrl) {
          setPhotoDataUrl(draft.photoDataUrl);
          setPhotoSizeKb(draft.sizeKb);
          setAiDraft({
            isTomcat: draft.aiIsTomcat,
            confidence: draft.aiConfidence,
            label: draft.aiLabel,
          });
        }
        sessionStorage.removeItem(PENDING_REPORT_DRAFT_KEY);
      } catch {
        // Abaikan jika sessionStorage tidak tersedia
      }
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  const updateCoords = (nextLat: number, nextLng: number) => {
    setLat(nextLat);
    setLng(nextLng);
    setKecamatan(inferKecamatan(nextLat, nextLng));
  };

  const handleUseGps = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsNotice(
        "Perangkat tidak mendukung GPS. Geser pin secara manual pada peta di atas."
      );
      return;
    }
    setLocating(true);
    setGpsNotice(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const nextLat = Math.round(pos.coords.latitude * 1e6) / 1e6;
        const nextLng = Math.round(pos.coords.longitude * 1e6) / 1e6;
        if (!isInBanjarmasin(nextLat, nextLng)) {
          setGpsNotice(
            "Lokasi GPS berada di luar Kota Banjarmasin. Pin tetap diarahkan ke area Banjarmasin agar Anda bisa menyesuaikannya."
          );
          return;
        }
        updateCoords(nextLat, nextLng);
        setGpsNotice("Koordinat GPS diperbarui. Anda tetap bisa menggeser pin.");
      },
      () => {
        setLocating(false);
        setGpsNotice(
          "Akses GPS ditolak atau mati. Pin dipusatkan di Siring Menara Pandang; ketuk peta untuk memindahkan."
        );
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleKecamatanChange = (nextKec: Kecamatan) => {
    setKecamatan(nextKec);
    const center = KECAMATAN_CENTERS[nextKec];
    setLat(center.lat);
    setLng(center.lng);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);
    setCompressing(true);
    try {
      const compressed = await compressPhotoClient(file);
      setPhotoDataUrl(compressed.dataUrl);
      setPhotoSizeKb(compressed.sizeKb);
      setAiDraft(null);
    } catch {
      setFormError("Gagal memproses foto. Pastikan file berupa gambar JPG, PNG, atau WebP.");
    } finally {
      setCompressing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setKelurahanError(null);

    if (kelurahan.trim().length < 2) {
      setKelurahanError("Isi nama kelurahan atau patokan tempat (minimal 2 karakter).");
      document.getElementById("kelurahan-input")?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lat,
          lng,
          kecamatan,
          kelurahan: kelurahan.trim(),
          category,
          place_type: placeType,
          description: description.trim(),
          photo_data_url: photoDataUrl,
          ai_is_tomcat: aiDraft?.isTomcat ?? null,
          ai_confidence: aiDraft?.confidence ?? null,
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        auto_verified?: boolean;
        report?: { lat: number; lng: number };
      };

      if (!res.ok) {
        setFormError(data.error || "Gagal mengirim laporan. Silakan coba lagi.");
        return;
      }

      const targetLat = data.report?.lat ?? lat;
      const targetLng = data.report?.lng ?? lng;
      router.push(
        `/?submitted=1&verified=${data.auto_verified ? "1" : "0"}&lat=${targetLat}&lng=${targetLng}`
      );
    } catch {
      setFormError("Koneksi terputus saat mengirim laporan. Periksa internet lalu coba lagi.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {formError && (
        <div
          role="alert"
          className="rounded-2xl bg-[#FEF2F2] border border-[#FECACA] p-4 flex items-start gap-3 text-[#991B1B]"
        >
          <AlertTriangleIcon size={20} className="shrink-0 mt-0.5" />
          <p className="text-[14px] font-semibold leading-5">{formError}</p>
        </div>
      )}

      {/* Langkah 1: Lokasi */}
      <section
        aria-labelledby="step-1-heading"
        className="bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-lg bg-[#0F172A] text-white font-mono-data text-[13px] font-bold flex items-center justify-center shrink-0">
              1
            </span>
            <h2
              id="step-1-heading"
              className="text-[16px] font-bold text-[#0F172A]"
            >
              Titik Lokasi Temuan
            </h2>
          </div>

          <button
            type="button"
            onClick={handleUseGps}
            disabled={locating}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl bg-[#F1F5F9] text-[#0F172A] border border-[#CBD5E1] text-[13px] font-bold hover:bg-[#E2E8F0] disabled:opacity-60 transition-colors"
          >
            <LocateGpsIcon size={16} />
            <span>{locating ? "Mendeteksi..." : "Gunakan GPS"}</span>
          </button>
        </div>

        <MiniLocationPicker lat={lat} lng={lng} onChange={updateCoords} />

        {/* Alternatif aksesibel untuk geser pin tanpa drag (WCAG 2.5.7) */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#475569]">
          <span className="font-mono-data">
            Pin: {lat.toFixed(5)}, {lng.toFixed(5)}
          </span>
          <div className="flex items-center gap-1" role="group" aria-label="Geser pin koordinat">
            <button
              type="button"
              onClick={() => updateCoords(Math.round((lat + 0.0015) * 1e6) / 1e6, lng)}
              className="min-w-[36px] min-h-[36px] px-2 rounded-lg bg-[#F1F5F9] border border-[#CBD5E1] font-bold text-[#0F172A] hover:bg-[#E2E8F0]"
              aria-label="Geser pin ke utara"
            >
              U
            </button>
            <button
              type="button"
              onClick={() => updateCoords(Math.round((lat - 0.0015) * 1e6) / 1e6, lng)}
              className="min-w-[36px] min-h-[36px] px-2 rounded-lg bg-[#F1F5F9] border border-[#CBD5E1] font-bold text-[#0F172A] hover:bg-[#E2E8F0]"
              aria-label="Geser pin ke selatan"
            >
              S
            </button>
            <button
              type="button"
              onClick={() => updateCoords(lat, Math.round((lng - 0.0015) * 1e6) / 1e6)}
              className="min-w-[36px] min-h-[36px] px-2 rounded-lg bg-[#F1F5F9] border border-[#CBD5E1] font-bold text-[#0F172A] hover:bg-[#E2E8F0]"
              aria-label="Geser pin ke barat"
            >
              B
            </button>
            <button
              type="button"
              onClick={() => updateCoords(lat, Math.round((lng + 0.0015) * 1e6) / 1e6)}
              className="min-w-[36px] min-h-[36px] px-2 rounded-lg bg-[#F1F5F9] border border-[#CBD5E1] font-bold text-[#0F172A] hover:bg-[#E2E8F0]"
              aria-label="Geser pin ke timur"
            >
              T
            </button>
          </div>
        </div>

        <p className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] px-3.5 py-2.5 text-[13px] font-medium text-[#065F46] flex items-center gap-2">
          <ShieldCheckIcon size={17} className="shrink-0" />
          <span>
            Lokasi permukiman otomatis disamarkan 50-100m di server demi privasi rumah pelapor.
          </span>
        </p>

        {gpsNotice && (
          <p role="status" className="text-[13px] text-[#475569]">
            {gpsNotice}
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="space-y-1.5">
            <label
              htmlFor="kecamatan-select"
              className="block text-[13px] font-bold text-[#0F172A]"
            >
              Kecamatan
            </label>
            <select
              id="kecamatan-select"
              value={kecamatan}
              onChange={(e) => handleKecamatanChange(e.target.value as Kecamatan)}
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F1F5F9] border border-[#CBD5E1] text-[14px] font-semibold text-[#0F172A]"
            >
              {KECAMATAN_LIST.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="kelurahan-input"
              className="block text-[13px] font-bold text-[#0F172A]"
            >
              Kelurahan / Patokan Tempat <span className="text-[#DC2626]">*</span>
            </label>
            <input
              id="kelurahan-input"
              type="text"
              required
              maxLength={80}
              value={kelurahan}
              onChange={(e) => {
                setKelurahan(e.target.value);
                if (kelurahanError) setKelurahanError(null);
              }}
              placeholder="Contoh: Siring Menara Pandang / Sungai Miai"
              aria-invalid={Boolean(kelurahanError)}
              aria-describedby={kelurahanError ? "kelurahan-error" : undefined}
              className={`w-full min-h-[46px] px-3.5 rounded-xl bg-[#F1F5F9] border text-[14px] text-[#0F172A] placeholder:text-[#475569] ${
                kelurahanError ? "border-[#DC2626]" : "border-[#CBD5E1]"
              }`}
            />
            {kelurahanError && (
              <p
                id="kelurahan-error"
                role="alert"
                className="text-[12px] font-semibold text-[#991B1B]"
              >
                {kelurahanError}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Langkah 2: Kategori & Jenis Lokasi */}
      <section
        aria-labelledby="step-2-heading"
        className="bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 space-y-4"
      >
        <div className="flex items-center gap-2.5">
          <span className="w-7 h-7 rounded-lg bg-[#0F172A] text-white font-mono-data text-[13px] font-bold flex items-center justify-center shrink-0">
            2
          </span>
          <h2
            id="step-2-heading"
            className="text-[16px] font-bold text-[#0F172A]"
          >
            Tingkat Temuan &amp; Jenis Lokasi
          </h2>
        </div>

        <fieldset className="space-y-2.5">
          <legend className="text-[13px] font-bold text-[#0F172A] mb-2">
            Kategori Temuan
          </legend>
          <div className="grid grid-cols-1 gap-2.5">
            {CATEGORIES.map((catKey) => {
              const meta = CATEGORY_META[catKey];
              const checked = category === catKey;
              const tone =
                meta.severity === "danger"
                  ? checked
                    ? "border-[#DC2626] bg-[#FEF2F2]"
                    : "border-[#CBD5E1] bg-white hover:bg-[#F8FAFC]"
                  : checked
                    ? "border-[#D97706] bg-[#FFFBEB]"
                    : "border-[#CBD5E1] bg-white hover:bg-[#F8FAFC]";

              return (
                <label
                  key={catKey}
                  className={`flex items-start gap-3 p-3.5 rounded-xl border-2 transition-colors min-h-[56px] ${tone}`}
                >
                  <input
                    type="radio"
                    name="category"
                    value={catKey}
                    checked={checked}
                    onChange={() => setCategory(catKey)}
                    className="mt-1 w-4 h-4 accent-[#0F172A]"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[15px] font-bold text-[#0F172A]">
                        {meta.label}
                      </span>
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                          meta.severity === "danger"
                            ? "bg-[#DC2626] text-white"
                            : "bg-[#FFFBEB] text-[#92400E] border border-[#FDE68A]"
                        }`}
                      >
                        {catKey === "skin_contact"
                          ? "Darurat"
                          : catKey === "sighting_many"
                            ? "Rawan"
                            : "Waspada"}
                      </span>
                    </div>
                    <p className="text-[13px] text-[#475569] mt-0.5">
                      {meta.hint}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="text-[13px] font-bold text-[#0F172A]">
            Jenis Lokasi
          </legend>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {PLACE_TYPES.map((pt) => {
              const active = placeType === pt;
              return (
                <label
                  key={pt}
                  className={`min-h-[44px] px-3 py-2 rounded-xl border text-[13px] font-semibold flex items-center justify-center text-center transition-colors ${
                    active
                      ? "bg-[#0F172A] text-white border-[#0F172A]"
                      : "bg-[#F1F5F9] text-[#0F172A] border-[#E2E8F0] hover:bg-[#E2E8F0]"
                  }`}
                >
                  <input
                    type="radio"
                    name="place_type"
                    value={pt}
                    checked={active}
                    onChange={() => setPlaceType(pt)}
                    className="sr-only"
                  />
                  <span>{PLACE_TYPE_LABELS[pt]}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      </section>

      {/* Langkah 3: Foto & Catatan */}
      <section
        aria-labelledby="step-3-heading"
        className="bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 space-y-4"
      >
        <div className="flex items-center gap-2.5">
          <span className="w-7 h-7 rounded-lg bg-[#0F172A] text-white font-mono-data text-[13px] font-bold flex items-center justify-center shrink-0">
            3
          </span>
          <h2
            id="step-3-heading"
            className="text-[16px] font-bold text-[#0F172A]"
          >
            Foto Bukti &amp; Catatan Singkat
          </h2>
        </div>

        <div className="space-y-2.5">
          <input
            ref={fileInputRef}
            id="report-photo"
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="sr-only"
          />

          {!photoDataUrl ? (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={compressing}
              className="w-full min-h-[84px] rounded-xl border-2 border-dashed border-[#CBD5E1] bg-[#F8FAFC] hover:bg-[#F1F5F9] p-4 flex flex-col items-center justify-center gap-1.5 text-[#0F172A] transition-colors"
            >
              <CameraIcon size={24} />
              <span className="text-[14px] font-bold">
                {compressing
                  ? "Mengompresi foto ke WebP..."
                  : "Ambil / Unggah Foto (Disarankan)"}
              </span>
              <span className="text-[12px] text-[#475569]">
                Otomatis dikompresi ke WebP dan metadata EXIF dihapus sebelum dikirim.
              </span>
            </button>
          ) : (
            <div className="rounded-xl border border-[#CBD5E1] overflow-hidden bg-[#F8FAFC]">
              <img
                src={photoDataUrl}
                alt="Pratinjau foto bukti laporan"
                width={640}
                height={360}
                className="w-full aspect-video object-cover"
              />
              <div className="p-3 flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <p className="text-[13px] font-bold text-[#065F46] inline-flex items-center gap-1.5">
                    <CheckIcon size={15} />
                    <span>
                      Foto dikompresi ke {photoSizeKb ?? 0} KB (WebP, EXIF dihapus)
                    </span>
                  </p>
                  {aiDraft && (
                    <p className="text-[12px] text-[#475569]">
                      Terhubung dari Cek Serangga: {aiDraft.label} (
                      {Math.round(aiDraft.confidence * 100)}%)
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPhotoDataUrl(null);
                    setPhotoSizeKb(null);
                    setAiDraft(null);
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                  className="inline-flex items-center gap-1 min-h-[44px] px-3 rounded-xl bg-white border border-[#CBD5E1] text-[13px] font-bold text-[#0F172A] hover:bg-[#F1F5F9]"
                >
                  <CloseIcon size={15} />
                  <span>Hapus Foto</span>
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="report-notes"
              className="text-[13px] font-bold text-[#0F172A]"
            >
              Catatan Lapangan (Opsional)
            </label>
            <span className="text-[12px] font-mono-data text-[#475569]">
              {description.length}/200
            </span>
          </div>
          <textarea
            id="report-notes"
            rows={3}
            maxLength={200}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Contoh: muncul sekitar pukul 19.30 dekat lampu teras atau dinding ruang tamu."
            className="w-full p-3.5 rounded-xl bg-[#F1F5F9] border border-[#CBD5E1] text-[14px] text-[#0F172A] placeholder:text-[#475569]"
          />
        </div>
      </section>

      <div className="space-y-2.5">
        <button
          type="submit"
          disabled={submitting || compressing}
          className="w-full min-h-[52px] px-5 rounded-xl bg-[#0F172A] text-white text-[15px] font-extrabold hover:bg-[#1E293B] disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
        >
          {submitting && (
            <span
              aria-hidden="true"
              className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin"
            />
          )}
          <span>{submitting ? "Mengirim Laporan..." : "Kirim Laporan Tanpa Login"}</span>
        </button>
        <p className="text-[12px] text-[#475569] text-center">
          Batas kirim 3 laporan per jam per perangkat untuk menjaga keakuratan peta warga.
        </p>
      </div>
    </form>
  );
}
