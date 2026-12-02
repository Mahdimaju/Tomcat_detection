import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import type {
  Kecamatan,
  PlaceType,
  PublicReport,
  ReportCategory,
  ReportRecord,
  ReportStatus,
  SprayLog,
} from "./types";

interface StoreData {
  reports: ReportRecord[];
  spray_logs: SprayLog[];
}

// shortcut: local JSON persistence when Supabase env is unset, upgrade to Supabase PostGIS client when NEXT_PUBLIC_SUPABASE_URL is configured
const STORE_PATH = path.join(process.cwd(), "data", "store.json");
let memoryStore: StoreData | null = null;

function buildSeedData(): StoreData {
  const now = Date.now();
  const hour = 60 * 60 * 1000;
  const day = 24 * hour;

  const reports: ReportRecord[] = [
    {
      id: "sim-rpt-01",
      lat: -3.3183,
      lng: 114.5948,
      kecamatan: "Banjarmasin Tengah",
      kelurahan: "Siring Menara Pandang (Simulasi)",
      category: "sighting_many",
      place_type: "public_space",
      description:
        "Data simulasi: beberapa serangga mendekati lampu sorot dermaga saat sore menjelang malam.",
      photo_url: null,
      ai_is_tomcat: true,
      ai_confidence: 0.91,
      status: "verified",
      reporter_hash: "seed-demo",
      created_at: new Date(now - 2 * hour).toISOString(),
      verified_at: new Date(now - 90 * 60 * 1000).toISOString(),
      is_demo: true,
    },
    {
      id: "sim-rpt-02",
      lat: -3.3142,
      lng: 114.5919,
      kecamatan: "Banjarmasin Tengah",
      kelurahan: "Pasar Lama (Simulasi)",
      category: "skin_contact",
      place_type: "residential",
      description:
        "Data simulasi: warga melapor kontak di lengan setelah lampu teras dibiarkan menyala putih terang.",
      photo_url: null,
      ai_is_tomcat: true,
      ai_confidence: 0.88,
      status: "verified",
      reporter_hash: "seed-demo",
      created_at: new Date(now - 4 * hour).toISOString(),
      verified_at: new Date(now - 3 * hour).toISOString(),
      is_demo: true,
    },
    {
      id: "sim-rpt-03",
      lat: -3.2914,
      lng: 114.5902,
      kecamatan: "Banjarmasin Utara",
      kelurahan: "Sungai Miai / Kayu Tangi (Simulasi)",
      category: "sighting_few",
      place_type: "campus",
      description:
        "Data simulasi: terlihat 2 ekor di koridor lantai dua dekat lampu neon pasca hujan.",
      photo_url: null,
      ai_is_tomcat: true,
      ai_confidence: 0.86,
      status: "verified",
      reporter_hash: "seed-demo",
      created_at: new Date(now - 14 * hour).toISOString(),
      verified_at: new Date(now - 12 * hour).toISOString(),
      is_demo: true,
    },
    {
      id: "sim-rpt-04",
      lat: -3.3249,
      lng: 114.6148,
      kecamatan: "Banjarmasin Timur",
      kelurahan: "Kuripan / Karang Mekar (Simulasi)",
      category: "sighting_many",
      place_type: "residential",
      description:
        "Data simulasi: temuan di sekitar dinding luar rumah dekat lahan rumput basah.",
      photo_url: null,
      ai_is_tomcat: true,
      ai_confidence: 0.93,
      status: "verified",
      reporter_hash: "seed-demo",
      created_at: new Date(now - 2 * day).toISOString(),
      verified_at: new Date(now - 44 * hour).toISOString(),
      is_demo: true,
    },
    {
      id: "sim-rpt-05",
      lat: -3.3541,
      lng: 114.6119,
      kecamatan: "Banjarmasin Selatan",
      kelurahan: "Pemurus Dalam (Simulasi)",
      category: "sighting_few",
      place_type: "residential",
      description:
        "Data simulasi: 3 ekor terlihat di jendela kamar malam hari, sudah disingkirkan dengan kertas.",
      photo_url: null,
      ai_is_tomcat: null,
      ai_confidence: null,
      status: "sprayed",
      reporter_hash: "seed-demo",
      created_at: new Date(now - 4 * day).toISOString(),
      verified_at: new Date(now - 3 * day).toISOString(),
      is_demo: true,
    },
    {
      id: "sim-rpt-06",
      lat: -3.3274,
      lng: 114.5721,
      kecamatan: "Banjarmasin Barat",
      kelurahan: "Telaga Biru (Simulasi)",
      category: "sighting_few",
      place_type: "commercial",
      description:
        "Data simulasi: 1 ekor ditemukan di area teras ruko dekat saluran air.",
      photo_url: null,
      ai_is_tomcat: true,
      ai_confidence: 0.79,
      status: "pending",
      reporter_hash: "seed-demo",
      created_at: new Date(now - 5 * hour).toISOString(),
      verified_at: null,
      is_demo: true,
    },
  ];

  const spray_logs: SprayLog[] = [
    {
      id: "sim-spray-01",
      lat: -3.3198,
      lng: 114.5941,
      area_name: "Taman Siring 0 KM (Simulasi)",
      kecamatan: "Banjarmasin Tengah",
      agency: "DKP3 & Dinkes Kota Banjarmasin",
      sprayed_at: new Date(now - 18 * hour).toISOString(),
      notes: "Data simulasi: penyemprotan insektisida terarah pada vegetasi tepi sungai dan tiang lampu.",
      is_demo: true,
    },
    {
      id: "sim-spray-02",
      lat: -3.3545,
      lng: 114.6122,
      area_name: "Komp. Beruntung Jaya, Pemurus Dalam (Simulasi)",
      kecamatan: "Banjarmasin Selatan",
      agency: "BPBD & Swadaya Warga",
      sprayed_at: new Date(now - 3 * day).toISOString(),
      notes: "Data simulasi: pembersihan semak dan penyemprotan perimeter perumahan.",
      is_demo: true,
    },
  ];

  return { reports, spray_logs };
}

async function loadStore(): Promise<StoreData> {
  if (memoryStore) return memoryStore;
  try {
    const raw = await fs.readFile(STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as StoreData;
    if (Array.isArray(parsed.reports) && Array.isArray(parsed.spray_logs)) {
      memoryStore = parsed;
      return memoryStore;
    }
  } catch {
    // Store belum ada: inisialisasi dengan data simulasi awal yang bertanda jelas
  }
  memoryStore = buildSeedData();
  await saveStore(memoryStore);
  return memoryStore;
}

async function saveStore(data: StoreData): Promise<void> {
  memoryStore = data;
  try {
    await fs.mkdir(path.dirname(STORE_PATH), { recursive: true });
    const tmp = `${STORE_PATH}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(data, null, 2), "utf8");
    await fs.rename(tmp, STORE_PATH);
  } catch {
    // Fallback aman untuk filesystem read-only (serverless)
  }
}

export function toPublicReport(record: ReportRecord): PublicReport {
  const { reporter_hash: _hidden, ...rest } = record;
  void _hidden;
  return rest;
}

export interface ReportFilterOptions {
  days?: number;
  kecamatan?: string | null;
  category?: string | null;
  status?: string | null;
  bbox?: [number, number, number, number] | null; // [minLng, minLat, maxLng, maxLat]
}

export async function listPublicReports(
  filters: ReportFilterOptions = {}
): Promise<{ reports: PublicReport[]; spray_logs: SprayLog[] }> {
  const store = await loadStore();
  const days = filters.days && [1, 7, 30].includes(filters.days) ? filters.days : 7;
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;

  const reports = store.reports
    .filter((r) => r.status === "verified" || r.status === "sprayed")
    .filter((r) => new Date(r.created_at).getTime() >= cutoff)
    .filter((r) => !filters.kecamatan || r.kecamatan === filters.kecamatan)
    .filter((r) => {
      if (!filters.category || filters.category === "all") return true;
      if (filters.category === "sighting") {
        return r.category === "sighting_few" || r.category === "sighting_many";
      }
      if (filters.category === "sprayed") {
        return r.status === "sprayed";
      }
      return r.category === filters.category;
    })
    .filter((r) => {
      if (!filters.status || filters.status === "all") return true;
      return r.status === filters.status;
    })
    .filter((r) => {
      if (!filters.bbox) return true;
      const [minLng, minLat, maxLng, maxLat] = filters.bbox;
      return (
        r.lng >= minLng &&
        r.lng <= maxLng &&
        r.lat >= minLat &&
        r.lat <= maxLat
      );
    })
    .sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )
    .map(toPublicReport);

  const spray_logs = store.spray_logs
    .filter((s) => new Date(s.sprayed_at).getTime() >= cutoff)
    .filter((s) => !filters.kecamatan || s.kecamatan === filters.kecamatan)
    .sort(
      (a, b) =>
        new Date(b.sprayed_at).getTime() - new Date(a.sprayed_at).getTime()
    );

  return { reports, spray_logs };
}

export async function listAdminData(): Promise<{
  reports: PublicReport[];
  spray_logs: SprayLog[];
}> {
  const store = await loadStore();
  return {
    reports: [...store.reports]
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      )
      .map(toPublicReport),
    spray_logs: [...store.spray_logs].sort(
      (a, b) =>
        new Date(b.sprayed_at).getTime() - new Date(a.sprayed_at).getTime()
    ),
  };
}

export interface CreateReportInput {
  lat: number;
  lng: number;
  kecamatan: Kecamatan;
  kelurahan: string;
  category: ReportCategory;
  place_type: PlaceType;
  description: string;
  photo_url: string | null;
  ai_is_tomcat: boolean | null;
  ai_confidence: number | null;
  reporter_hash: string;
  status: ReportStatus;
}

export async function createReport(
  input: CreateReportInput
): Promise<PublicReport> {
  const store = await loadStore();
  const now = new Date().toISOString();
  const record: ReportRecord = {
    id: crypto.randomUUID(),
    lat: input.lat,
    lng: input.lng,
    kecamatan: input.kecamatan,
    kelurahan: input.kelurahan,
    category: input.category,
    place_type: input.place_type,
    description: input.description,
    photo_url: input.photo_url,
    ai_is_tomcat: input.ai_is_tomcat,
    ai_confidence: input.ai_confidence,
    status: input.status,
    reporter_hash: input.reporter_hash,
    created_at: now,
    verified_at: input.status === "verified" ? now : null,
    is_demo: false,
  };

  store.reports.unshift(record);
  await saveStore(store);
  return toPublicReport(record);
}

export async function updateReportStatus(
  id: string,
  status: ReportStatus
): Promise<PublicReport | null> {
  const store = await loadStore();
  const idx = store.reports.findIndex((r) => r.id === id);
  if (idx === -1) return null;

  const updated: ReportRecord = {
    ...store.reports[idx],
    status,
    verified_at:
      status === "verified" || status === "sprayed"
        ? new Date().toISOString()
        : store.reports[idx].verified_at,
  };
  store.reports[idx] = updated;
  await saveStore(store);
  return toPublicReport(updated);
}

export interface CreateSprayLogInput {
  lat: number;
  lng: number;
  area_name: string;
  kecamatan: Kecamatan;
  agency: string;
  sprayed_at: string;
  notes: string;
}

export async function createSprayLog(
  input: CreateSprayLogInput
): Promise<SprayLog> {
  const store = await loadStore();
  const log: SprayLog = {
    id: crypto.randomUUID(),
    lat: input.lat,
    lng: input.lng,
    area_name: input.area_name,
    kecamatan: input.kecamatan,
    agency: input.agency,
    sprayed_at: input.sprayed_at,
    notes: input.notes,
    is_demo: false,
  };

  store.spray_logs.unshift(log);
  await saveStore(store);
  return log;
}
