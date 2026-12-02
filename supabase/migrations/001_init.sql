-- RadarTomcat Banjarmasin: PostgreSQL + PostGIS Schema & RLS
-- Jalankan di Supabase SQL Editor untuk mengaktifkan backend produksi

CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Tabel laporan warga
CREATE TABLE IF NOT EXISTS public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  location geography(Point, 4326) NOT NULL,
  kecamatan varchar(50) NOT NULL CHECK (
    kecamatan IN (
      'Banjarmasin Utara',
      'Banjarmasin Barat',
      'Banjarmasin Tengah',
      'Banjarmasin Timur',
      'Banjarmasin Selatan'
    )
  ),
  kelurahan varchar(80) NOT NULL,
  category varchar(30) NOT NULL CHECK (
    category IN ('sighting_few', 'sighting_many', 'skin_contact')
  ),
  place_type varchar(30) NOT NULL CHECK (
    place_type IN ('public_space', 'residential', 'campus', 'commercial')
  ),
  description varchar(200) NOT NULL DEFAULT '',
  photo_url text,
  ai_is_tomcat boolean,
  ai_confidence numeric(4,2) CHECK (ai_confidence >= 0 AND ai_confidence <= 1),
  status varchar(20) NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'verified', 'sprayed', 'rejected')
  ),
  reporter_hash varchar(64) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  verified_at timestamptz
);

CREATE INDEX IF NOT EXISTS reports_location_gix ON public.reports USING GIST (location);
CREATE INDEX IF NOT EXISTS reports_status_created_idx ON public.reports (status, created_at DESC);
CREATE INDEX IF NOT EXISTS reports_kecamatan_idx ON public.reports (kecamatan);

-- 2. Tabel 18 Puskesmas rujukan Kota Banjarmasin
CREATE TABLE IF NOT EXISTS public.puskesmas (
  id serial PRIMARY KEY,
  name varchar(120) NOT NULL UNIQUE,
  kecamatan varchar(50) NOT NULL,
  address text NOT NULL,
  location geography(Point, 4326) NOT NULL,
  phone varchar(30) NOT NULL,
  is_handling_tomcat boolean NOT NULL DEFAULT true
);

CREATE INDEX IF NOT EXISTS puskesmas_location_gix ON public.puskesmas USING GIST (location);

-- 3. Tabel riwayat penyemprotan
CREATE TABLE IF NOT EXISTS public.spray_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  location geography(Point, 4326) NOT NULL,
  area_name varchar(120) NOT NULL,
  kecamatan varchar(50) NOT NULL,
  agency varchar(80) NOT NULL,
  sprayed_at timestamptz NOT NULL DEFAULT now(),
  notes text NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS spray_logs_location_gix ON public.spray_logs USING GIST (location);
CREATE INDEX IF NOT EXISTS spray_logs_sprayed_at_idx ON public.spray_logs (sprayed_at DESC);

-- Fungsi RPC PostGIS untuk mencari 5 puskesmas terdekat
CREATE OR REPLACE FUNCTION public.nearest_puskesmas(
  user_lat double precision,
  user_lng double precision,
  result_limit integer DEFAULT 5
)
RETURNS TABLE (
  id integer,
  name varchar,
  kecamatan varchar,
  address text,
  lat double precision,
  lng double precision,
  phone varchar,
  is_handling_tomcat boolean,
  distance_km numeric
)
LANGUAGE sql
STABLE
AS $$
  SELECT
    p.id,
    p.name,
    p.kecamatan,
    p.address,
    ST_Y(p.location::geometry) AS lat,
    ST_X(p.location::geometry) AS lng,
    p.phone,
    p.is_handling_tomcat,
    ROUND((ST_Distance(p.location, ST_SetSRID(ST_MakePoint(user_lng, user_lat), 4326)::geography) / 1000.0)::numeric, 2) AS distance_km
  FROM public.puskesmas p
  ORDER BY p.location <-> ST_SetSRID(ST_MakePoint(user_lng, user_lat), 4326)::geography
  LIMIT GREATEST(1, LEAST(result_limit, 18));
$$;

-- Row Level Security (RLS)
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.puskesmas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.spray_logs ENABLE ROW LEVEL SECURITY;

-- Publik hanya boleh membaca laporan yang sudah verified atau sprayed
CREATE POLICY "public_read_verified_reports" ON public.reports
  FOR SELECT USING (status IN ('verified', 'sprayed'));

-- Admin/Moderator boleh membaca, memperbarui, dan menghapus semua laporan
CREATE POLICY "admin_manage_reports" ON public.reports
  FOR ALL USING ((auth.jwt() ->> 'role') IN ('admin', 'moderator', 'service_role'))
  WITH CHECK ((auth.jwt() ->> 'role') IN ('admin', 'moderator', 'service_role'));

-- Puskesmas & spray_logs terbuka untuk dibaca publik
CREATE POLICY "public_read_puskesmas" ON public.puskesmas
  FOR SELECT USING (true);

CREATE POLICY "admin_manage_puskesmas" ON public.puskesmas
  FOR ALL USING ((auth.jwt() ->> 'role') IN ('admin', 'service_role'))
  WITH CHECK ((auth.jwt() ->> 'role') IN ('admin', 'service_role'));

CREATE POLICY "public_read_spray_logs" ON public.spray_logs
  FOR SELECT USING (true);

CREATE POLICY "admin_manage_spray_logs" ON public.spray_logs
  FOR ALL USING ((auth.jwt() ->> 'role') IN ('admin', 'moderator', 'service_role'))
  WITH CHECK ((auth.jwt() ->> 'role') IN ('admin', 'moderator', 'service_role'));

-- Seeding 18 Puskesmas Kota Banjarmasin
INSERT INTO public.puskesmas (name, kecamatan, address, location, phone, is_handling_tomcat)
VALUES
  ('Puskesmas Cempaka', 'Banjarmasin Tengah', 'Jl. Cempaka Besar No. 1, Kel. Mawar / Kertak Baru Ilir', ST_SetSRID(ST_MakePoint(114.5902, -3.3218), 4326)::geography, '0819-5270-1000', true),
  ('Puskesmas S. Parman', 'Banjarmasin Tengah', 'Jl. Antasan Kecil Barat No. 22 RT. 13, Kel. Pasar Lama', ST_SetSRID(ST_MakePoint(114.5887, -3.3119), 4326)::geography, '0511-3363467', true),
  ('Puskesmas Sungai Mesa', 'Banjarmasin Tengah', 'Jl. Pahlawan No. 59, Kel. Seberang Mesjid', ST_SetSRID(ST_MakePoint(114.5988, -3.3156), 4326)::geography, '0823-3773-9123', true),
  ('Puskesmas Gadang Hanyar', 'Banjarmasin Tengah', 'Jl. Pekapuran B Laut RT. 16 No. 11, Kel. Pekapuran Laut', ST_SetSRID(ST_MakePoint(114.5974, -3.3248), 4326)::geography, '0511-327112', true),
  ('Puskesmas Kayu Tangi', 'Banjarmasin Utara', 'Jl. Cemara Raya No. 147, Kel. Sungai Miai', ST_SetSRID(ST_MakePoint(114.5912, -3.2896), 4326)::geography, '0852-4626-9554', true),
  ('Puskesmas Sungai Jingah', 'Banjarmasin Utara', 'Jl. Sungai Jingah No. 6 RT. 03, Kel. Sungai Jingah', ST_SetSRID(ST_MakePoint(114.6032, -3.3018), 4326)::geography, '0851-0131-3039', true),
  ('Puskesmas Alalak Tengah', 'Banjarmasin Utara', 'Jl. HKSN Komp. AMD Permai No. 1, Kel. Alalak Tengah', ST_SetSRID(ST_MakePoint(114.5764, -3.2792), 4326)::geography, '0877-3868-4463', true),
  ('Puskesmas Alalak Selatan', 'Banjarmasin Utara', 'Jl. Alalak Selatan RT. 04 No. 8, Kel. Alalak Selatan', ST_SetSRID(ST_MakePoint(114.5718, -3.2932), 4326)::geography, '0511-3302210', true),
  ('Puskesmas Terminal (Sungai Lulut)', 'Banjarmasin Timur', 'Jl. Pramuka Komp. Satelit Permai No. 99A RT. 19, Kel. Sungai Lulut', ST_SetSRID(ST_MakePoint(114.6268, -3.3324), 4326)::geography, '0511-3272570', true),
  ('Puskesmas Cempaka Putih', 'Banjarmasin Timur', 'Jl. Simpang Kuripan No. 14, Kel. Kebun Bunga', ST_SetSRID(ST_MakePoint(114.6068, -3.3212), 4326)::geography, '0851-5145-2144', true),
  ('Puskesmas 9 Nopember', 'Banjarmasin Timur', 'Jl. Keramat Raya No. 128, Kel. Benua Anyar', ST_SetSRID(ST_MakePoint(114.6145, -3.3118), 4326)::geography, '0812-5669-8913', true),
  ('Puskesmas Karang Mekar', 'Banjarmasin Timur', 'Jl. Ratu Zaleha No. 30 RT. 17, Kel. Karang Mekar', ST_SetSRID(ST_MakePoint(114.6114, -3.3259), 4326)::geography, '0821-5037-5411', true),
  ('Puskesmas Pekauman', 'Banjarmasin Selatan', 'Jl. K.S. Tubun No. 151, Kel. Pekauman', ST_SetSRID(ST_MakePoint(114.5914, -3.3368), 4326)::geography, '0811-5022-911', true),
  ('Puskesmas Pemurus Dalam', 'Banjarmasin Selatan', 'Jl. Dharmawangsa RT. 41 Komp. Beruntung Jaya, Kel. Pemurus Dalam', ST_SetSRID(ST_MakePoint(114.6138, -3.3568), 4326)::geography, '0511-6744421', true),
  ('Puskesmas Pemurus Baru', 'Banjarmasin Selatan', 'Jl. Prona 1 No. 29 RT. 14, Kel. Pemurus Baru', ST_SetSRID(ST_MakePoint(114.6062, -3.3484), 4326)::geography, '0853-4738-4945', true),
  ('Puskesmas Kelayan Dalam', 'Banjarmasin Selatan', 'Gg. Aliyah XII No. 54 RT. 12 Jl. Kelayan A, Kel. Kelayan Dalam', ST_SetSRID(ST_MakePoint(114.5952, -3.3418), 4326)::geography, '0812-5655-8226', true),
  ('Puskesmas Banjarmasin Indah', 'Banjarmasin Barat', 'Jl. Barito Hilir RT. 17 No. 54, Kel. Telaga Biru', ST_SetSRID(ST_MakePoint(114.5678, -3.3264), 4326)::geography, '0813-5196-6689', true),
  ('Puskesmas Teluk Tiram', 'Banjarmasin Barat', 'Jl. Teluk Tiram Darat No. 128, Kel. Teluk Tiram', ST_SetSRID(ST_MakePoint(114.5784, -3.3282), 4326)::geography, '0887-0514-6948', true)
ON CONFLICT (name) DO NOTHING;
