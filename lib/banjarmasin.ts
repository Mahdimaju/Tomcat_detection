import type {
  Kecamatan,
  PlaceType,
  Puskesmas,
  ReportCategory,
  ReportStatus,
} from "./types";

export const DEFAULT_CENTER = {
  lat: -3.3186,
  lng: 114.5944,
  label: "Siring Menara Pandang",
} as const;

export const BANJARMASIN_BOUNDS = {
  minLat: -3.395,
  maxLat: -3.245,
  minLng: 114.525,
  maxLng: 114.665,
} as const;

export const KECAMATAN_LIST: Kecamatan[] = [
  "Banjarmasin Tengah",
  "Banjarmasin Utara",
  "Banjarmasin Timur",
  "Banjarmasin Selatan",
  "Banjarmasin Barat",
];

export const KECAMATAN_CENTERS: Record<Kecamatan, { lat: number; lng: number }> = {
  "Banjarmasin Tengah": { lat: -3.3194, lng: 114.5908 },
  "Banjarmasin Utara": { lat: -3.2878, lng: 114.5882 },
  "Banjarmasin Timur": { lat: -3.3218, lng: 114.6184 },
  "Banjarmasin Selatan": { lat: -3.3502, lng: 114.5965 },
  "Banjarmasin Barat": { lat: -3.3212, lng: 114.5668 },
};

// 18 Puskesmas Kota Banjarmasin (sumber referensi Dinas Kesehatan Kota Banjarmasin)
export const PUSKESMAS_BANJARMASIN: Puskesmas[] = [
  {
    id: 1,
    name: "Puskesmas Cempaka",
    kecamatan: "Banjarmasin Tengah",
    address: "Jl. Cempaka Besar No. 1, Kel. Mawar / Kertak Baru Ilir",
    lat: -3.3218,
    lng: 114.5902,
    phone: "0819-5270-1000",
    is_handling_tomcat: true,
  },
  {
    id: 2,
    name: "Puskesmas S. Parman",
    kecamatan: "Banjarmasin Tengah",
    address: "Jl. Antasan Kecil Barat No. 22 RT. 13, Kel. Pasar Lama",
    lat: -3.3119,
    lng: 114.5887,
    phone: "0511-3363467",
    is_handling_tomcat: true,
  },
  {
    id: 3,
    name: "Puskesmas Sungai Mesa",
    kecamatan: "Banjarmasin Tengah",
    address: "Jl. Pahlawan No. 59, Kel. Seberang Mesjid",
    lat: -3.3156,
    lng: 114.5988,
    phone: "0823-3773-9123",
    is_handling_tomcat: true,
  },
  {
    id: 4,
    name: "Puskesmas Gadang Hanyar",
    kecamatan: "Banjarmasin Tengah",
    address: "Jl. Pekapuran B Laut RT. 16 No. 11, Kel. Pekapuran Laut",
    lat: -3.3248,
    lng: 114.5974,
    phone: "0511-327112",
    is_handling_tomcat: true,
  },
  {
    id: 5,
    name: "Puskesmas Kayu Tangi",
    kecamatan: "Banjarmasin Utara",
    address: "Jl. Cemara Raya No. 147, Kel. Sungai Miai",
    lat: -3.2896,
    lng: 114.5912,
    phone: "0852-4626-9554",
    is_handling_tomcat: true,
  },
  {
    id: 6,
    name: "Puskesmas Sungai Jingah",
    kecamatan: "Banjarmasin Utara",
    address: "Jl. Sungai Jingah No. 6 RT. 03, Kel. Sungai Jingah",
    lat: -3.3018,
    lng: 114.6032,
    phone: "0851-0131-3039",
    is_handling_tomcat: true,
  },
  {
    id: 7,
    name: "Puskesmas Alalak Tengah",
    kecamatan: "Banjarmasin Utara",
    address: "Jl. HKSN Komp. AMD Permai No. 1, Kel. Alalak Tengah",
    lat: -3.2792,
    lng: 114.5764,
    phone: "0877-3868-4463",
    is_handling_tomcat: true,
  },
  {
    id: 8,
    name: "Puskesmas Alalak Selatan",
    kecamatan: "Banjarmasin Utara",
    address: "Jl. Alalak Selatan RT. 04 No. 8, Kel. Alalak Selatan",
    lat: -3.2932,
    lng: 114.5718,
    phone: "0511-3302210",
    is_handling_tomcat: true,
  },
  {
    id: 9,
    name: "Puskesmas Terminal (Sungai Lulut)",
    kecamatan: "Banjarmasin Timur",
    address: "Jl. Pramuka Komp. Satelit Permai No. 99A RT. 19, Kel. Sungai Lulut",
    lat: -3.3324,
    lng: 114.6268,
    phone: "0511-3272570",
    is_handling_tomcat: true,
  },
  {
    id: 10,
    name: "Puskesmas Cempaka Putih",
    kecamatan: "Banjarmasin Timur",
    address: "Jl. Simpang Kuripan No. 14, Kel. Kebun Bunga",
    lat: -3.3212,
    lng: 114.6068,
    phone: "0851-5145-2144",
    is_handling_tomcat: true,
  },
  {
    id: 11,
    name: "Puskesmas 9 Nopember",
    kecamatan: "Banjarmasin Timur",
    address: "Jl. Keramat Raya No. 128, Kel. Benua Anyar",
    lat: -3.3118,
    lng: 114.6145,
    phone: "0812-5669-8913",
    is_handling_tomcat: true,
  },
  {
    id: 12,
    name: "Puskesmas Karang Mekar",
    kecamatan: "Banjarmasin Timur",
    address: "Jl. Ratu Zaleha No. 30 RT. 17, Kel. Karang Mekar",
    lat: -3.3259,
    lng: 114.6114,
    phone: "0821-5037-5411",
    is_handling_tomcat: true,
  },
  {
    id: 13,
    name: "Puskesmas Pekauman",
    kecamatan: "Banjarmasin Selatan",
    address: "Jl. K.S. Tubun No. 151, Kel. Pekauman",
    lat: -3.3368,
    lng: 114.5914,
    phone: "0811-5022-911",
    is_handling_tomcat: true,
  },
  {
    id: 14,
    name: "Puskesmas Pemurus Dalam",
    kecamatan: "Banjarmasin Selatan",
    address: "Jl. Dharmawangsa RT. 41 Komp. Beruntung Jaya, Kel. Pemurus Dalam",
    lat: -3.3568,
    lng: 114.6138,
    phone: "0511-6744421",
    is_handling_tomcat: true,
  },
  {
    id: 15,
    name: "Puskesmas Pemurus Baru",
    kecamatan: "Banjarmasin Selatan",
    address: "Jl. Prona 1 No. 29 RT. 14, Kel. Pemurus Baru",
    lat: -3.3484,
    lng: 114.6062,
    phone: "0853-4738-4945",
    is_handling_tomcat: true,
  },
  {
    id: 16,
    name: "Puskesmas Kelayan Dalam",
    kecamatan: "Banjarmasin Selatan",
    address: "Gg. Aliyah XII No. 54 RT. 12 Jl. Kelayan A, Kel. Kelayan Dalam",
    lat: -3.3418,
    lng: 114.5952,
    phone: "0812-5655-8226",
    is_handling_tomcat: true,
  },
  {
    id: 17,
    name: "Puskesmas Banjarmasin Indah",
    kecamatan: "Banjarmasin Barat",
    address: "Jl. Barito Hilir RT. 17 No. 54, Kel. Telaga Biru",
    lat: -3.3264,
    lng: 114.5678,
    phone: "0813-5196-6689",
    is_handling_tomcat: true,
  },
  {
    id: 18,
    name: "Puskesmas Teluk Tiram",
    kecamatan: "Banjarmasin Barat",
    address: "Jl. Teluk Tiram Darat No. 128, Kel. Teluk Tiram",
    lat: -3.3282,
    lng: 114.5784,
    phone: "0887-0514-6948",
    is_handling_tomcat: true,
  },
];

export const CATEGORY_META: Record<
  ReportCategory,
  { label: string; shortLabel: string; severity: "warning" | "danger"; hint: string }
> = {
  sighting_few: {
    label: "Serangga Terlihat (1-3 ekor)",
    shortLabel: "1-3 Ekor",
    severity: "warning",
    hint: "Waspada: temuan terbatas di sekitar lokasi",
  },
  sighting_many: {
    label: "Kerumunan Banyak",
    shortLabel: "Kerumunan",
    severity: "danger",
    hint: "Rawan: koloni atau beberapa titik berdekatan",
  },
  skin_contact: {
    label: "Ada Korban Terpapar",
    shortLabel: "Korban Terpapar",
    severity: "danger",
    hint: "Darurat: warga mengalami kontak cairan atau ruam",
  },
};

export const PLACE_TYPE_LABELS: Record<PlaceType, string> = {
  public_space: "Ruang Publik",
  residential: "Permukiman",
  campus: "Kampus / Sekolah",
  commercial: "Tempat Usaha",
};

export const STATUS_LABELS: Record<ReportStatus, string> = {
  pending: "Menunggu Verifikasi",
  verified: "Terverifikasi",
  sprayed: "Sudah Disemprot",
  rejected: "Ditolak",
};

export function formatRelativeTimeId(isoDate: string, nowMs = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((nowMs - new Date(isoDate).getTime()) / 1000));
  if (diffSec < 60) return "Baru saja";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} menit lalu`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} jam lalu`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 30) return `${diffDay} hari lalu`;
  return new Date(isoDate).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function isRecentUrgent(isoDate: string, nowMs = Date.now()): boolean {
  const sixHoursMs = 6 * 60 * 60 * 1000;
  return nowMs - new Date(isoDate).getTime() < sixHoursMs;
}

export function googleMapsRouteUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat.toFixed(6)},${lng.toFixed(6)}`;
}
