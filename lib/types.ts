export type Kecamatan =
  | "Banjarmasin Utara"
  | "Banjarmasin Barat"
  | "Banjarmasin Tengah"
  | "Banjarmasin Timur"
  | "Banjarmasin Selatan";

export type ReportCategory =
  | "sighting_few"
  | "sighting_many"
  | "skin_contact";

export type PlaceType =
  | "public_space"
  | "residential"
  | "campus"
  | "commercial";

export type ReportStatus = "pending" | "verified" | "sprayed" | "rejected";

export type ZoneLevel = "aman" | "waspada" | "rawan";

export interface ReportRecord {
  id: string;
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
  status: ReportStatus;
  reporter_hash: string;
  created_at: string;
  verified_at: string | null;
  is_demo?: boolean;
}

export type PublicReport = Omit<ReportRecord, "reporter_hash">;

export interface Puskesmas {
  id: number;
  name: string;
  kecamatan: Kecamatan;
  address: string;
  lat: number;
  lng: number;
  phone: string;
  is_handling_tomcat: boolean;
  distance_km?: number;
}

export interface SprayLog {
  id: string;
  lat: number;
  lng: number;
  area_name: string;
  kecamatan: Kecamatan;
  agency: string;
  sprayed_at: string;
  notes: string;
  is_demo?: boolean;
}

export interface ZoneSummary {
  kecamatan: Kecamatan;
  active_count: number;
  sprayed_count: number;
  skin_contact_count: number;
  level: ZoneLevel;
}

export interface IdentifyInsectResult {
  is_tomcat: boolean;
  status: "likely_tomcat" | "similar_caution" | "not_tomcat";
  confidence: number;
  label: string;
  visual_notes: string[];
  warning: string;
  engine: "gemini_vision" | "local_heuristic";
  disclaimer: string;
}
