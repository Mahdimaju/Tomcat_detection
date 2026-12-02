"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  PENDING_REPORT_DRAFT_KEY,
  compressPhotoClient,
  type CompressedPhotoResult,
} from "@/lib/client-image";
import type { IdentifyInsectResult } from "@/lib/types";
import {
  AlertTriangleIcon,
  CameraIcon,
  MedicalCrossIcon,
  ReportFlagIcon,
  ScanInsectIcon,
  TomcatAnatomyDiagram,
} from "./icons";

export function InsectCheckerClient() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [photo, setPhoto] = useState<CompressedPhotoResult | null>(null);
  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<IdentifyInsectResult | null>(null);

  const runAnalysis = async (compressed: CompressedPhotoResult) => {
    setAnalyzing(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch("/api/identify-insect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image_data_url: compressed.dataUrl,
          visual_hints: compressed.visualHints,
        }),
      });

      const data = (await res.json()) as {
        result?: IdentifyInsectResult;
        error?: string;
      };

      if (!res.ok || !data.result) {
        setError(data.error || "Gagal memproses foto serangga. Coba ambil foto ulang.");
        return;
      }

      setResult(data.result);
    } catch {
      setError("Koneksi terputus saat menganalisis gambar. Periksa jaringan lalu ulangi.");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setResult(null);
    try {
      const compressed = await compressPhotoClient(file);
      setPhoto(compressed);
      await runAnalysis(compressed);
    } catch {
      setError("File tidak dapat dibaca sebagai gambar. Gunakan format JPG, PNG, atau WebP.");
    }
  };

  const handleForwardToReport = () => {
    if (photo && result) {
      try {
        sessionStorage.setItem(
          PENDING_REPORT_DRAFT_KEY,
          JSON.stringify({
            photoDataUrl: photo.dataUrl,
            sizeKb: photo.sizeKb,
            aiIsTomcat: result.is_tomcat,
            aiConfidence: result.confidence,
            aiLabel: result.label,
          })
        );
      } catch {
        // Lanjut ke halaman lapor meski sessionStorage diblokir
      }
    }
    router.push("/lapor");
  };

  const resetScanner = () => {
    setPhoto(null);
    setResult(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const showDangerBanner =
    result && (result.status === "likely_tomcat" || result.status === "similar_caution");

  return (
    <div className="space-y-6">
      <input
        ref={inputRef}
        id="insect-photo-input"
        type="file"
        accept="image/*"
        onChange={handleFilePick}
        className="sr-only"
      />

      {/* State Hasil: Banner Peringatan Merah Solid untuk Tomcat / Mirip */}
      {showDangerBanner && (
        <div
          role="alert"
          className="rounded-2xl bg-[#DC2626] text-white p-5 space-y-1.5 border border-[#991B1B]"
        >
          <div className="flex items-center gap-2.5">
            <AlertTriangleIcon size={24} className="shrink-0" />
            <p className="text-[22px] sm:text-[24px] leading-[28px] font-extrabold tracking-tight">
              JANGAN DITEPUK ATAU DIPENCET
            </p>
          </div>
          <p className="text-[15px] leading-[22px] text-white/95">
            {result.warning}
          </p>
        </div>
      )}

      {/* State Awal: Area Kamera + Diagram Perbandingan */}
      {!photo && !analyzing && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-2xl p-5 flex flex-col justify-between gap-5">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-2 text-[13px] font-bold text-[#475569]">
                <ScanInsectIcon size={18} />
                <span>Pemeriksa Visual Serangga</span>
              </span>
              <h2 className="text-[18px] leading-6 font-bold text-[#0F172A]">
                Potret serangga dari jarak dekat (10-15 cm)
              </h2>
              <p className="text-[14px] leading-[21px] text-[#475569]">
                Gunakan cahaya cukup agar belang hitam dan oranye pada bagian tubuh terlihat jelas. Foto dikompresi di perangkat Anda dan metadata EXIF dihapus otomatis.
              </p>
            </div>

            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="w-full min-h-[136px] rounded-2xl border-2 border-dashed border-[#0F172A] bg-[#F8FAFC] hover:bg-[#F1F5F9] p-5 flex flex-col items-center justify-center gap-2.5 text-[#0F172A] transition-colors"
            >
              <span className="w-12 h-12 rounded-xl bg-[#0F172A] text-white flex items-center justify-center">
                <CameraIcon size={24} />
              </span>
              <span className="text-[16px] font-extrabold">
                Ambil Foto / Pilih dari Galeri
              </span>
              <span className="text-[12px] text-[#475569]">
                Maksimal 5 pemindaian per jam · Format JPG, PNG, atau WebP
              </span>
            </button>
          </div>

          <aside className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-4">
            <h2 className="text-[15px] font-bold text-[#0F172A]">
              Perbandingan Ciri Tomcat (Paederus)
            </h2>
            <TomcatAnatomyDiagram />
            <ul className="space-y-2 text-[14px] leading-5 text-[#0F172A]">
              <li className="flex items-start gap-2">
                <span aria-hidden="true" className="mt-1.5 w-2 h-2 rounded-full bg-[#DC2626] shrink-0" />
                <span>Tubuh ramping memanjang 7-10 mm, sering dikira semut besar.</span>
              </li>
              <li className="flex items-start gap-2">
                <span aria-hidden="true" className="mt-1.5 w-2 h-2 rounded-full bg-[#D97706] shrink-0" />
                <span>Kombinasi warna kontras: kepala hitam, dada oranye kemerahan, sayap pendek hitam, perut belang oranye-hitam.</span>
              </li>
              <li className="flex items-start gap-2">
                <span aria-hidden="true" className="mt-1.5 w-2 h-2 rounded-full bg-[#0F172A] shrink-0" />
                <span>Saat merasa terganggu, ujung perutnya melengkung ke atas seperti kalajengking.</span>
              </li>
            </ul>
          </aside>
        </div>
      )}

      {/* State Loading: Skeleton + Progres Jujur */}
      {analyzing && (
        <div
          role="status"
          aria-live="polite"
          className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-4"
        >
          {photo && (
            <img
              src={photo.dataUrl}
              alt="Foto serangga yang sedang dianalisis"
              width={640}
              height={360}
              className="w-full max-w-md mx-auto aspect-video object-cover rounded-xl border border-[#E2E8F0]"
            />
          )}
          <div className="max-w-md mx-auto space-y-3">
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="w-5 h-5 rounded-full border-2 border-[#CBD5E1] border-t-[#0F172A] animate-spin shrink-0"
              />
              <p className="text-[15px] font-bold text-[#0F172A]">
                Menganalisis pola warna &amp; bentuk tubuh...
              </p>
            </div>
            <div className="h-3 rounded-full bg-[#F1F5F9] w-full" />
            <div className="h-3 rounded-full bg-[#F1F5F9] w-4/5" />
          </div>
        </div>
      )}

      {/* State Error */}
      {error && !analyzing && (
        <div
          role="alert"
          className="rounded-2xl bg-[#FEF2F2] border border-[#FECACA] p-5 space-y-3"
        >
          <p className="text-[15px] font-bold text-[#991B1B]">{error}</p>
          <div className="flex flex-wrap gap-2.5">
            {photo && (
              <button
                type="button"
                onClick={() => runAnalysis(photo)}
                className="min-h-[44px] px-4 rounded-xl bg-[#0F172A] text-white text-[13px] font-bold hover:bg-[#1E293B]"
              >
                Coba Analisis Ulang
              </button>
            )}
            <button
              type="button"
              onClick={resetScanner}
              className="min-h-[44px] px-4 rounded-xl bg-white text-[#0F172A] border border-[#CBD5E1] text-[13px] font-bold hover:bg-[#F1F5F9]"
            >
              Pilih Foto Lain
            </button>
          </div>
        </div>
      )}

      {/* State Hasil */}
      {result && photo && !analyzing && (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-12">
            <div className="md:col-span-5 bg-[#0F172A] flex items-center justify-center">
              <img
                src={photo.dataUrl}
                alt="Foto serangga hasil pemindaian"
                width={640}
                height={360}
                className="w-full aspect-video md:h-full object-cover"
              />
            </div>

            <div className="md:col-span-7 p-5 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex px-3 py-1 rounded-full text-[12px] font-bold border ${
                    result.status === "likely_tomcat"
                      ? "bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]"
                      : result.status === "similar_caution"
                        ? "bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]"
                        : "bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]"
                  }`}
                >
                  {result.status === "likely_tomcat"
                    ? "Terdeteksi Tomcat"
                    : result.status === "similar_caution"
                      ? "Perlu Waspada"
                      : "Tidak Terindikasi Tomcat"}
                </span>
                <span className="px-2.5 py-1 rounded-full text-[12px] font-mono-data font-bold bg-[#F1F5F9] text-[#0F172A]">
                  Keyakinan {Math.round(result.confidence * 100)}%
                </span>
                <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#F1F5F9] text-[#475569]">
                  {result.engine === "gemini_vision"
                    ? "Vision AI"
                    : "Heuristik Warna Lokal"}
                </span>
              </div>

              <h2 className="text-[20px] leading-7 font-extrabold text-[#0F172A]">
                {result.label}
              </h2>

              <div className="space-y-2">
                <h3 className="text-[13px] font-bold uppercase tracking-wide text-[#475569]">
                  Ciri Visual yang Terbaca
                </h3>
                <ul className="space-y-1.5 text-[14px] leading-[21px] text-[#0F172A] list-disc pl-5">
                  {result.visual_notes.map((note, idx) => (
                    <li key={idx}>{note}</li>
                  ))}
                </ul>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleForwardToReport}
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-4 rounded-xl bg-[#0F172A] text-white text-[14px] font-extrabold hover:bg-[#1E293B] transition-colors"
                >
                  <ReportFlagIcon size={17} />
                  <span>Laporkan Lokasi Ini</span>
                </button>
                <Link
                  href="/p3k"
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-4 rounded-xl bg-white text-[#991B1B] border-2 border-[#DC2626] text-[14px] font-extrabold hover:bg-[#FEF2F2] transition-colors"
                >
                  <MedicalCrossIcon size={17} />
                  <span>Buka Panduan P3K</span>
                </Link>
              </div>

              <div className="pt-2 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
                <span className="text-[12px] text-[#475569]">
                  Foto terkompresi: {photo.sizeKb} KB (WebP)
                </span>
                <button
                  type="button"
                  onClick={resetScanner}
                  className="min-h-[44px] px-3 rounded-xl text-[13px] font-bold text-[#0F172A] hover:bg-[#F1F5F9]"
                >
                  Pindai Foto Lain
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Disclaimer medis wajib (PRD Bagian 9) */}
      <p className="rounded-xl bg-[#F1F5F9] border border-[#E2E8F0] px-4 py-3 text-[13px] leading-5 text-[#475569]">
        <strong className="text-[#0F172A]">Disclaimer:</strong> Informasi identifikasi bersifat edukasi kewaspadaan awal dan bukan pengganti diagnosis dokter atau tenaga medis.
      </p>
    </div>
  );
}
