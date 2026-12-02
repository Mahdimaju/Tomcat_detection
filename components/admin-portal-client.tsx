"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CATEGORY_META,
  KECAMATAN_CENTERS,
  KECAMATAN_LIST,
  PLACE_TYPE_LABELS,
  STATUS_LABELS,
  formatRelativeTimeId,
} from "@/lib/banjarmasin";
import type { Kecamatan, PublicReport, ReportStatus, SprayLog } from "@/lib/types";
import {
  AlertTriangleIcon,
  CheckIcon,
  DownloadIcon,
  LockIcon,
  ShieldCheckIcon,
} from "./icons";

type AdminTab = "queue" | "spray" | "export";

interface AdminDataResponse {
  reports: PublicReport[];
  spray_logs: SprayLog[];
  counts: {
    pending: number;
    verified: number;
    sprayed: number;
    rejected: number;
    spray_logs: number;
  };
}

const AGENCY_PRESETS = [
  "Dinkes Kota Banjarmasin",
  "BPBD Kota Banjarmasin",
  "DKP3 Kota Banjarmasin",
  "Swadaya Warga",
] as const;

export function AdminPortalClient() {
  const [checkingSession, setCheckingSession] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [usingDevDefault, setUsingDevDefault] = useState(false);

  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>("queue");
  const [reports, setReports] = useState<PublicReport[]>([]);
  const [sprayLogs, setSprayLogs] = useState<SprayLog[]>([]);
  const [counts, setCounts] = useState<AdminDataResponse["counts"]>({
    pending: 0,
    verified: 0,
    sprayed: 0,
    rejected: 0,
    spray_logs: 0,
  });

  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<ReportStatus | "all">("all");
  const [kecFilter, setKecFilter] = useState<string>("");

  // Form Log Penyemprotan
  const [areaName, setAreaName] = useState("");
  const [sprayKec, setSprayKec] = useState<Kecamatan>("Banjarmasin Tengah");
  const [agency, setAgency] = useState<string>(AGENCY_PRESETS[0]);
  const [sprayDate, setSprayDate] = useState<string>("");
  const [sprayLat, setSprayLat] = useState<string>(
    String(KECAMATAN_CENTERS["Banjarmasin Tengah"].lat)
  );
  const [sprayLng, setSprayLng] = useState<string>(
    String(KECAMATAN_CENTERS["Banjarmasin Tengah"].lng)
  );
  const [sprayNotes, setSprayNotes] = useState("");
  const [spraySubmitting, setSpraySubmitting] = useState(false);
  const [sprayError, setSprayError] = useState<string | null>(null);

  // Filter Ekspor
  const [exportFrom, setExportFrom] = useState("");
  const [exportTo, setExportTo] = useState("");

  const fetchAdminData = useCallback(async () => {
    setLoadingData(true);
    setDataError(null);
    try {
      const res = await fetch("/api/admin/reports", { cache: "no-store" });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!res.ok) throw new Error("fail");
      const data = (await res.json()) as AdminDataResponse;
      setReports(data.reports);
      setSprayLogs(data.spray_logs);
      setCounts(data.counts);
    } catch {
      setDataError("Gagal memuat antrean moderasi. Coba muat ulang.");
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/admin/session", { cache: "no-store" });
        const data = (await res.json()) as {
          authenticated?: boolean;
          using_default_dev_password?: boolean;
        };
        if (!active) return;
        setSprayDate(new Date().toISOString().slice(0, 16));
        setAuthenticated(Boolean(data.authenticated));
        setUsingDevDefault(Boolean(data.using_default_dev_password));
        if (data.authenticated) {
          await fetchAdminData();
        }
      } catch {
        if (active) setDataError("Gagal memeriksa sesi moderator.");
      } finally {
        if (active) setCheckingSession(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [fetchAdminData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    try {
      const res = await fetch("/api/admin/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setLoginError(data.error || "Gagal masuk ke portal moderator.");
        return;
      }
      setAuthenticated(true);
      setPassword("");
      await fetchAdminData();
    } catch {
      setLoginError("Koneksi gagal saat masuk.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/session", { method: "DELETE" });
    setAuthenticated(false);
    setReports([]);
    setSprayLogs([]);
  };

  const handleStatusChange = async (id: string, nextStatus: ReportStatus) => {
    setUpdatingId(id);
    setActionNotice(null);
    try {
      const res = await fetch(`/api/admin/reports/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setDataError(data.error || "Gagal memperbarui status laporan.");
        return;
      }
      setActionNotice(`Status laporan diperbarui menjadi ${STATUS_LABELS[nextStatus]}.`);
      await fetchAdminData();
    } catch {
      setDataError("Gagal terhubung ke server saat memperbarui status.");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleCreateSprayLog = async (e: React.FormEvent) => {
    e.preventDefault();
    setSprayError(null);
    setActionNotice(null);
    if (areaName.trim().length < 3) {
      setSprayError("Isi nama area penyemprotan (minimal 3 karakter).");
      return;
    }

    setSpraySubmitting(true);
    try {
      const res = await fetch("/api/admin/spray-logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          area_name: areaName.trim(),
          kecamatan: sprayKec,
          agency: agency.trim(),
          sprayed_at: sprayDate
            ? new Date(sprayDate).toISOString()
            : new Date().toISOString(),
          lat: Number(sprayLat),
          lng: Number(sprayLng),
          notes: sprayNotes.trim(),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setSprayError(data.error || "Gagal menyimpan log penyemprotan.");
        return;
      }
      setAreaName("");
      setSprayNotes("");
      setActionNotice("Log penyemprotan ditambahkan dan langsung muncul di peta publik.");
      await fetchAdminData();
    } catch {
      setSprayError("Koneksi terputus saat menyimpan log penyemprotan.");
    } finally {
      setSpraySubmitting(false);
    }
  };

  const filteredReports = useMemo(() => {
    return reports
      .filter((r) => (statusFilter === "all" ? true : r.status === statusFilter))
      .filter((r) => (!kecFilter ? true : r.kecamatan === kecFilter));
  }, [reports, statusFilter, kecFilter]);

  const buildExportUrl = (format: "csv" | "geojson") => {
    const params = new URLSearchParams({ format });
    if (exportFrom) params.set("from", exportFrom);
    if (exportTo) params.set("to", exportTo);
    return `/api/admin/export?${params.toString()}`;
  };

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    const tabs: AdminTab[] = ["queue", "spray", "export"];
    if (e.key === "ArrowRight") {
      e.preventDefault();
      setActiveTab(tabs[(idx + 1) % tabs.length]);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      setActiveTab(tabs[(idx - 1 + tabs.length) % tabs.length]);
    }
  };

  if (checkingSession) {
    return (
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 text-[14px] font-semibold text-[#475569]">
        Memeriksa sesi moderator...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="max-w-md mx-auto bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-5">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-[#0F172A] text-white flex items-center justify-center shrink-0">
            <LockIcon size={20} />
          </span>
          <div>
            <h2 className="text-[18px] leading-6 font-bold text-[#0F172A]">
              Masuk Portal Moderator
            </h2>
            <p className="text-[13px] text-[#475569]">
              Khusus petugas lapangan dan relawan terverifikasi.
            </p>
          </div>
        </div>

        {loginError && (
          <div
            role="alert"
            className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 text-[13px] font-semibold text-[#991B1B]"
          >
            {loginError}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="admin-password"
              className="block text-[13px] font-bold text-[#0F172A]"
            >
              Kata Sandi Moderator
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata sandi moderator"
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F1F5F9] border border-[#CBD5E1] text-[14px] text-[#0F172A] placeholder:text-[#475569]"
            />
          </div>

          <button
            type="submit"
            disabled={loggingIn}
            className="w-full min-h-[48px] px-4 rounded-xl bg-[#0F172A] text-white text-[14px] font-extrabold hover:bg-[#1E293B] disabled:opacity-60 transition-colors"
          >
            {loggingIn ? "Memverifikasi..." : "Masuk ke Antrean Moderasi"}
          </button>
        </form>

        {usingDevDefault && (
          <p className="rounded-xl bg-[#F1F5F9] border border-[#E2E8F0] px-3.5 py-2.5 text-[12px] text-[#475569]">
            Mode pengembangan lokal aktif (env <code className="font-mono-data">ADMIN_PASSWORD</code> belum diatur). Sandi default lokal:{" "}
            <code className="font-mono-data font-bold text-[#0F172A]">banjarmasin2026</code>
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Ringkasan kerja moderator + tombol keluar */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-[13px]">
          <span className="px-3 py-1.5 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] font-semibold">
            Menunggu:{" "}
            <strong className="font-mono-data">{counts.pending}</strong>
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] font-semibold">
            Terverifikasi:{" "}
            <strong className="font-mono-data">{counts.verified}</strong>
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] font-semibold">
            Disemprot:{" "}
            <strong className="font-mono-data">{counts.sprayed}</strong>
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-[#F1F5F9] border border-[#E2E8F0] text-[#0F172A] font-semibold">
            Log Penyemprotan:{" "}
            <strong className="font-mono-data">{counts.spray_logs}</strong>
          </span>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="min-h-[44px] px-4 rounded-xl bg-white border border-[#CBD5E1] text-[13px] font-bold text-[#0F172A] hover:bg-[#F1F5F9]"
        >
          Keluar Sesi
        </button>
      </div>

      {actionNotice && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] px-4 py-3 text-[13px] font-semibold text-[#065F46] flex items-center gap-2"
        >
          <CheckIcon size={16} />
          <span>{actionNotice}</span>
        </div>
      )}

      {dataError && (
        <div
          role="alert"
          className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-4 py-3 text-[13px] font-semibold text-[#991B1B] flex items-center justify-between gap-2"
        >
          <span className="inline-flex items-center gap-2">
            <AlertTriangleIcon size={17} />
            <span>{dataError}</span>
          </span>
          <button
            type="button"
            onClick={fetchAdminData}
            className="min-h-[36px] px-3 rounded-lg bg-[#DC2626] text-white font-bold"
          >
            Muat Ulang
          </button>
        </div>
      )}

      {/* ARIA Tablist */}
      <div
        role="tablist"
        aria-label="Bagian portal moderasi"
        className="flex flex-wrap gap-2 border-b border-[#E2E8F0] pb-3"
      >
        {[
          { id: "queue" as const, label: `Antrean Laporan (${reports.length})` },
          { id: "spray" as const, label: `Log Penyemprotan (${sprayLogs.length})` },
          { id: "export" as const, label: "Ekspor CSV & GeoJSON" },
        ].map((tab, idx) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className={`min-h-[44px] px-4 rounded-xl text-[14px] font-bold border transition-colors ${
                selected
                  ? "bg-[#0F172A] text-white border-[#0F172A]"
                  : "bg-white text-[#475569] border-[#E2E8F0] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Panel 1: Antrean Moderasi */}
      {activeTab === "queue" && (
        <section
          role="tabpanel"
          id="panel-queue"
          aria-labelledby="tab-queue"
          className="space-y-4"
        >
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ["all", "Semua"],
                ["pending", "Menunggu"],
                ["verified", "Terverifikasi"],
                ["sprayed", "Disemprot"],
                ["rejected", "Ditolak"],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setStatusFilter(val)}
                aria-pressed={statusFilter === val}
                className={`min-h-[44px] px-3.5 rounded-full text-[13px] font-bold border transition-colors ${
                  statusFilter === val
                    ? "bg-[#0F172A] text-white border-[#0F172A]"
                    : "bg-white text-[#0F172A] border-[#CBD5E1] hover:bg-[#F1F5F9]"
                }`}
              >
                {label}
              </button>
            ))}

            <div className="ml-auto">
              <label htmlFor="admin-kec-filter" className="sr-only">
                Filter Kecamatan
              </label>
              <select
                id="admin-kec-filter"
                value={kecFilter}
                onChange={(e) => setKecFilter(e.target.value)}
                className="min-h-[44px] px-3 rounded-xl bg-white border border-[#CBD5E1] text-[13px] font-semibold text-[#0F172A]"
              >
                <option value="">Semua Kecamatan</option>
                {KECAMATAN_LIST.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loadingData ? (
            <p className="p-6 bg-white border border-[#E2E8F0] rounded-2xl text-[14px] text-[#475569]">
              Memuat daftar laporan masuk...
            </p>
          ) : filteredReports.length === 0 ? (
            <div className="p-6 bg-white border border-[#E2E8F0] rounded-2xl space-y-2">
              <p className="text-[15px] font-bold text-[#0F172A]">
                Tidak ada laporan pada filter status ini.
              </p>
              <button
                type="button"
                onClick={() => {
                  setStatusFilter("all");
                  setKecFilter("");
                }}
                className="min-h-[44px] px-4 rounded-xl bg-[#F1F5F9] text-[#0F172A] text-[13px] font-bold hover:bg-[#E2E8F0]"
              >
                Tampilkan Semua Laporan
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredReports.map((r) => {
                const cat = CATEGORY_META[r.category];
                const busy = updatingId === r.id;
                const statusBadge =
                  r.status === "verified"
                    ? "bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]"
                    : r.status === "sprayed"
                      ? "bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]"
                      : r.status === "pending"
                        ? "bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]"
                        : "bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]";

                return (
                  <article
                    key={r.id}
                    className="bg-white border border-[#E2E8F0] rounded-2xl p-4 flex flex-col lg:flex-row lg:items-start justify-between gap-4"
                  >
                    <div className="flex flex-col sm:flex-row gap-4 flex-1 min-w-0">
                      {r.photo_url && (
                        <img
                          src={r.photo_url}
                          alt={`Bukti laporan ${r.kelurahan}`}
                          loading="lazy"
                          width={240}
                          height={135}
                          className="w-full sm:w-44 aspect-video object-cover rounded-xl border border-[#E2E8F0] shrink-0"
                        />
                      )}
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[12px] font-bold border ${statusBadge}`}
                          >
                            {STATUS_LABELS[r.status]}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full text-[12px] font-semibold bg-[#F1F5F9] text-[#0F172A]">
                            {cat.shortLabel}
                          </span>
                          {r.is_demo && (
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#F1F5F9] text-[#475569]">
                              Simulasi
                            </span>
                          )}
                          <span className="text-[12px] font-mono-data text-[#475569]">
                            {formatRelativeTimeId(r.created_at)}
                          </span>
                        </div>

                        <h3 className="text-[16px] font-bold text-[#0F172A]">
                          {r.kelurahan}
                        </h3>
                        <p className="text-[13px] text-[#475569]">
                          {r.kecamatan} · {PLACE_TYPE_LABELS[r.place_type]} ·{" "}
                          <span className="font-mono-data">
                            {r.lat.toFixed(4)}, {r.lng.toFixed(4)}
                          </span>
                        </p>
                        {r.description && (
                          <p className="text-[14px] leading-5 text-[#0F172A]">
                            {r.description}
                          </p>
                        )}
                        {r.ai_confidence !== null && (
                          <p className="text-[12px] font-mono-data text-[#475569]">
                            Skor AI: {Math.round(r.ai_confidence * 100)}% (
                            {r.ai_is_tomcat ? "Tomcat" : "Non-Tomcat"})
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap lg:flex-col gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={busy || r.status === "verified"}
                        onClick={() => handleStatusChange(r.id, "verified")}
                        className="min-h-[44px] px-3.5 rounded-xl bg-[#0F172A] text-white text-[13px] font-bold hover:bg-[#1E293B] disabled:opacity-40"
                      >
                        Verifikasi
                      </button>
                      <button
                        type="button"
                        disabled={busy || r.status === "sprayed"}
                        onClick={() => handleStatusChange(r.id, "sprayed")}
                        className="min-h-[44px] px-3.5 rounded-xl bg-[#047857] text-white text-[13px] font-bold hover:bg-[#065F46] disabled:opacity-40"
                      >
                        Tandai Disemprot
                      </button>
                      <button
                        type="button"
                        disabled={busy || r.status === "rejected"}
                        onClick={() => handleStatusChange(r.id, "rejected")}
                        className="min-h-[44px] px-3.5 rounded-xl bg-white text-[#991B1B] border border-[#FECACA] text-[13px] font-bold hover:bg-[#FEF2F2] disabled:opacity-40"
                      >
                        Tolak / Spam
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Panel 2: Log Penyemprotan */}
      {activeTab === "spray" && (
        <section
          role="tabpanel"
          id="panel-spray"
          aria-labelledby="tab-spray"
          className="grid grid-cols-1 lg:grid-cols-12 gap-5"
        >
          <form
            onSubmit={handleCreateSprayLog}
            className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-4 h-fit"
          >
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-[#059669] text-white flex items-center justify-center">
                <ShieldCheckIcon size={18} />
              </span>
              <h2 className="text-[16px] font-bold text-[#0F172A]">
                Catat Penyemprotan Baru
              </h2>
            </div>

            {sprayError && (
              <p
                role="alert"
                className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 text-[13px] font-semibold text-[#991B1B]"
              >
                {sprayError}
              </p>
            )}

            <div className="space-y-1.5">
              <label htmlFor="spray-area" className="block text-[13px] font-bold">
                Nama Lokasi / Area
              </label>
              <input
                id="spray-area"
                type="text"
                required
                maxLength={120}
                value={areaName}
                onChange={(e) => setAreaName(e.target.value)}
                placeholder="Contoh: Siring Menara Pandang / Pemurus Dalam"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F1F5F9] border border-[#CBD5E1] text-[14px] text-[#0F172A] placeholder:text-[#475569]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="spray-kec" className="block text-[13px] font-bold">
                Kecamatan
              </label>
              <select
                id="spray-kec"
                value={sprayKec}
                onChange={(e) => {
                  const next = e.target.value as Kecamatan;
                  setSprayKec(next);
                  setSprayLat(String(KECAMATAN_CENTERS[next].lat));
                  setSprayLng(String(KECAMATAN_CENTERS[next].lng));
                }}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F1F5F9] border border-[#CBD5E1] text-[14px] font-semibold text-[#0F172A]"
              >
                {KECAMATAN_LIST.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="spray-agency" className="block text-[13px] font-bold">
                Instansi Pelaksana
              </label>
              <input
                id="spray-agency"
                type="text"
                required
                value={agency}
                onChange={(e) => setAgency(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F1F5F9] border border-[#CBD5E1] text-[14px] text-[#0F172A]"
              />
              <div className="flex flex-wrap gap-1.5 pt-1">
                {AGENCY_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAgency(preset)}
                    className="px-2.5 py-1 rounded-lg bg-[#F1F5F9] text-[11px] font-semibold text-[#475569] hover:text-[#0F172A] hover:bg-[#E2E8F0]"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="spray-lat" className="block text-[12px] font-bold">
                  Latitude
                </label>
                <input
                  id="spray-lat"
                  type="number"
                  step="0.0001"
                  value={sprayLat}
                  onChange={(e) => setSprayLat(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#F1F5F9] border border-[#CBD5E1] text-[13px] font-mono-data text-[#0F172A]"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="spray-lng" className="block text-[12px] font-bold">
                  Longitude
                </label>
                <input
                  id="spray-lng"
                  type="number"
                  step="0.0001"
                  value={sprayLng}
                  onChange={(e) => setSprayLng(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#F1F5F9] border border-[#CBD5E1] text-[13px] font-mono-data text-[#0F172A]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="spray-date" className="block text-[13px] font-bold">
                Waktu Pelaksanaan
              </label>
              <input
                id="spray-date"
                type="datetime-local"
                value={sprayDate}
                onChange={(e) => setSprayDate(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F1F5F9] border border-[#CBD5E1] text-[13px] font-mono-data text-[#0F172A]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="spray-notes" className="block text-[13px] font-bold">
                Catatan Lapangan
              </label>
              <textarea
                id="spray-notes"
                rows={2}
                maxLength={300}
                value={sprayNotes}
                onChange={(e) => setSprayNotes(e.target.value)}
                placeholder="Contoh: area kembali aman digunakan warga setelah penyemprotan perimeter."
                className="w-full p-3 rounded-xl bg-[#F1F5F9] border border-[#CBD5E1] text-[14px] text-[#0F172A] placeholder:text-[#475569]"
              />
            </div>

            <button
              type="submit"
              disabled={spraySubmitting}
              className="w-full min-h-[48px] px-4 rounded-xl bg-[#047857] text-white text-[14px] font-extrabold hover:bg-[#065F46] disabled:opacity-60"
            >
              {spraySubmitting
                ? "Menyimpan Log..."
                : "Simpan & Tandai Hijau di Peta"}
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            <h2 className="text-[16px] font-bold text-[#0F172A]">
              Riwayat Penyemprotan Tercatat ({sprayLogs.length})
            </h2>
            {sprayLogs.length === 0 ? (
              <p className="p-5 bg-white border border-[#E2E8F0] rounded-2xl text-[14px] text-[#475569]">
                Belum ada catatan penyemprotan tersimpan.
              </p>
            ) : (
              sprayLogs.map((log) => (
                <article
                  key={log.id}
                  className="bg-white border border-[#E2E8F0] rounded-2xl p-4 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[12px] font-bold bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0]">
                      <ShieldCheckIcon size={13} />
                      <span>{log.agency}</span>
                    </span>
                    <span className="text-[12px] font-mono-data text-[#475569]">
                      {new Date(log.sprayed_at).toLocaleString("id-ID", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </span>
                  </div>
                  <h3 className="text-[15px] font-bold text-[#0F172A]">
                    {log.area_name}
                  </h3>
                  <p className="text-[12px] text-[#475569]">
                    {log.kecamatan} ·{" "}
                    <span className="font-mono-data">
                      {log.lat.toFixed(4)}, {log.lng.toFixed(4)}
                    </span>
                  </p>
                  {log.notes && (
                    <p className="text-[14px] leading-5 text-[#0F172A]">
                      {log.notes}
                    </p>
                  )}
                </article>
              ))
            )}
          </div>
        </section>
      )}

      {/* Panel 3: Ekspor CSV / GeoJSON */}
      {activeTab === "export" && (
        <section
          role="tabpanel"
          id="panel-export"
          aria-labelledby="tab-export"
          className="bg-white border border-[#E2E8F0] rounded-2xl p-5 max-w-2xl space-y-4"
        >
          <div className="space-y-1">
            <h2 className="text-[18px] font-bold text-[#0F172A]">
              Ekspor Data Laporan Terverifikasi
            </h2>
            <p className="text-[14px] text-[#475569]">
              Unduh laporan berstatus Terverifikasi dan Sudah Disemprot dalam format CSV (untuk spreadsheet) atau GeoJSON (untuk QGIS / peta lapangan).
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label htmlFor="export-from" className="block text-[13px] font-bold">
                Dari Tanggal (Opsional)
              </label>
              <input
                id="export-from"
                type="date"
                value={exportFrom}
                onChange={(e) => setExportFrom(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F1F5F9] border border-[#CBD5E1] text-[14px] font-mono-data text-[#0F172A]"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="export-to" className="block text-[13px] font-bold">
                Sampai Tanggal (Opsional)
              </label>
              <input
                id="export-to"
                type="date"
                value={exportTo}
                onChange={(e) => setExportTo(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F1F5F9] border border-[#CBD5E1] text-[14px] font-mono-data text-[#0F172A]"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            <a
              href={buildExportUrl("csv")}
              download
              className="inline-flex items-center gap-2 min-h-[48px] px-5 rounded-xl bg-[#0F172A] text-white text-[14px] font-extrabold hover:bg-[#1E293B] transition-colors"
            >
              <DownloadIcon size={17} />
              <span>Unduh CSV</span>
            </a>
            <a
              href={buildExportUrl("geojson")}
              download
              className="inline-flex items-center gap-2 min-h-[48px] px-5 rounded-xl bg-white text-[#0F172A] border border-[#CBD5E1] text-[14px] font-extrabold hover:bg-[#F1F5F9] transition-colors"
            >
              <DownloadIcon size={17} />
              <span>Unduh GeoJSON</span>
            </a>
          </div>
        </section>
      )}
    </div>
  );
}
