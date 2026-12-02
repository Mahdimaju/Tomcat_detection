# Product Requirements Document (PRD): RadarTomcat Banjarmasin

* **Nama Produk:** RadarTomcat Banjarmasin
* **Tipe Aplikasi:** Progressive Web App (PWA) — *Crowdsourced Outbreak Radar, AI Insect Checker & P3K Guide*
* **Wilayah Fokus:** Kota Banjarmasin, Kalimantan Selatan (5 Kecamatan: Utara, Barat, Tengah, Timur, Selatan)
* **Versi Dokumen:** 1.0 (MVP Blueprint)
* **Target Rilis MVP:** 7 Hari Kerja

---

## 1. Ringkasan Eksekutif & Masalah

Lonjakan populasi serangga Tomcat (*Paederus*) di Kota Banjarmasin (mencapai lebih dari 120 kasus dermatitis yang tersebar di 18 puskesmas dan area publik seperti Siring Menara Pandang) memperlihatkan dua celah penanganan:

1. **Kesenjangan Informasi Lokasi:** Warga tidak mengetahui titik rawan secara *real-time* sebelum berkunjung ke ruang publik atau saat serangga mulai masuk ke permukiman sekitar.
2. **Kesalahan Penanganan Awal:** Banyak warga salah mengenali tomcat (sering dikira semut biasa), lalu refleks menepuknya di kulit sehingga memicu pelepasan toksin *paederin* dan memperparah luka lepuh.

**Solusi:**
**RadarTomcat Banjarmasin** adalah aplikasi web ringan berbasis peta interaktif yang memungkinkan warga melaporkan temuan tomcat secara cepat tanpa login, memverifikasi foto serangga dengan bantuan AI, melihat zona rawan dan riwayat penyemprotan, serta mengakses panduan P3K dan rute ke puskesmas terdekat secara instan.

### Metrik Keberhasilan (KPI MVP)
* **Waktu Pelaporan:** Rata-rata proses unggah laporan selesai dalam waktu kurang dari 45 detik di perangkat seluler.
* **Akurasi Data Publik:** Minimal 85% laporan yang tampil di peta publik telah lolos pra-validasi AI atau moderasi admin.
* **Keterjangkauan Akses:** Skor Lighthouse Performance dan Accessibility minimal 90 pada jaringan seluler 4G standar.

---

## 2. Target Pengguna & Persona

| Persona | Kebutuhan Utama | Konteks Penggunaan |
| :--- | :--- | :--- |
| **Warga & Pengunjung Ruang Publik** | Mengecek apakah area tujuan aman dari tomcat, memastikan jenis serangga yang ditemui, dan mengetahui langkah P3K bila terkena. | Akses cepat lewat browser HP saat berada di luar rumah (Siring, taman, warung) atau di rumah pada malam hari. |
| **Pelapor Lapangan (Anonim)** | Melaporkan kemunculan tomcat dalam hitungan detik agar tetangga dan petugas segera waspada. | Satu tangan menggunakan kamera HP dengan koneksi internet yang tidak selalu stabil. |
| **Moderator / Relawan / Petugas** | Memvalidasi laporan masuk agar bebas spam, memantau klaster laporan terbanyak, dan menandai titik yang sudah disemprot. | Akses via desktop atau tablet untuk pemantauan harian dan ekspor data lapangan. |

---

## 3. Ruang Lingkup Fitur

### A. Fitur Inti (MVP — Fase 1)

#### 1. Peta Radar & Heatmap Sebaran (`/` - Halaman Utama)
* Menampilkan peta Kota Banjarmasin dengan *heatmap* intensitas temuan dan *marker clustering*.
* **Filter Cepat:** Rentang waktu (24 jam terakhir, 7 hari terakhir, 30 hari), kategori laporan (Temuan Serangga / Kasus Paparan / Area Sudah Disemprot), dan filter per Kecamatan.
* **Status Zona Wilayah:** Ringkasan jumlah laporan aktif per kecamatan (Aman, Waspada, Rawan).
* **Layer Puskesmas Rujukan:** Menampilkan 18 titik Puskesmas di Banjarmasin beserta tombol **"Rute Terdekat"** (membuka navigasi Google Maps langsung dari koordinat pengguna).

#### 2. Lapor Cepat Tanpa Login (`/lapor` atau Bottom Sheet)
* **Deteksi Lokasi Otomatis:** Menggunakan Geolocation API browser dengan opsi geser pin manual di peta.
* **Privasi Lokasi Otomatis:** Koordinat rumah warga digeser/dibulatkan secara acak dalam radius 50–100 meter di sisi server agar alamat persis pelapor tetap aman.
* **Formulir Minimalis:**
  * Foto bukti (opsional untuk laporan kasus, wajib untuk verifikasi tinggi — otomatis dikompresi ke WebP di sisi klien sebelum unggah).
  * Kategori: *Serangga Terlihat (1–3 ekor)*, *Kerumunan Banyak*, atau *Ada Korban Terpapar*.
  * Jenis lokasi: *Ruang Publik*, *Permukiman*, *Kampus/Sekolah*, *Tempat Usaha*.
  * Catatan singkat (maksimal 200 karakter).

#### 3. Cek Serangga Instan Berbasis AI (`/cek-serangga`)
* Pengguna memotret atau mengunggah foto serangga yang ditemui.
* Sistem menganalisis gambar dan menampilkan hasil terstruktur:
  * **Status Identifikasi:** *Kemungkinan Besar Tomcat (Paederus)*, *Mirip / Perlu Waspada*, atau *Bukan Tomcat*.
  * **Tingkat Keyakinan & Ciri Visual:** Menjelaskan ciri yang terdeteksi (misalnya belang hitam-oranye di abdomen, bentuk tubuh ramping).
  * **Instruksi Instan:** Peringatan besar **"JANGAN DITEPUK ATAU DIPENCET"** beserta tombol pintas untuk langsung meneruskan foto ke form **Lapor Cepat**.

#### 4. Panduan Darurat P3K & Pencegahan (`/p3k`)
* **Mode Triage Cepat (3 Langkah Darurat):**
  1. Singkirkan tanpa memencet (tiup atau gunakan kertas).
  2. Cuci segera dengan air mengalir dan sabun selama minimal 1 menit, lalu kompres dingin.
  3. Jangan digaruk; kenali tanda bahaya (luka dekat mata, demam, atau lepuh meluas) yang wajib langsung ke puskesmas.
* **Checklist Pencegahan Rumah:** Panduan praktis saat musim hujan (ganti lampu teras ke warna kuning/warm, pasang kasa nyamuk, tutup celah pintu malam hari).
* **Dukungan Offline (PWA Cache):** Halaman P3K tetap bisa dibuka meski pengguna kehilangan sinyal.

#### 5. Portal Moderasi & Status Penyemprotan (`/admin`)
* Login khusus Admin/Moderator.
* Antrean laporan dengan status `pending`, `verified`, `sprayed` (sudah ditangani/disemprot), dan `rejected` (spam/hoaks).
* Fitur tambah catatan **Log Penyemprotan** (lokasi, tanggal, instansi pelaksana) yang memunculkan tanda hijau di peta publik.
* **Ekspor Data:** Unduh laporan terverifikasi dalam format CSV atau GeoJSON untuk kebutuhan koordinasi lapangan.

### B. Fitur Lanjutan (Fase 2 — Pasca-MVP)
* **Integrasi IoT Webhook:** Endpoint khusus untuk menerima telemetri jumlah tangkapan dari perangkat *Smart UV Trap* secara otomatis.
* **Notifikasi Peringatan Radius (Web Push):** Peringatan otomatis bila muncul klaster baru dalam radius 2 km dari wilayah pilihan pengguna.
* **Verifikasi Komunitas (Upvote/Confirm):** Warga di lokasi yang sama bisa menekan "Saya juga melihat di sekitar sini" untuk menaikkan skor validitas laporan.

---

## 4. Alur Pengguna Utama (User Flows)

### Alur 1: Warga Menemukan Serangga Mencurigakan
1. Pengguna membuka web -> melihat peta Banjarmasin -> menekan tombol aksi utama **"Cek / Lapor"**.
2. Pengguna memilih **"Cek Foto Serangga"** dan mengambil foto lewat kamera HP.
3. Sistem memproses gambar (2–4 detik) -> menampilkan status *"Terdeteksi Tomcat"* + peringatan *"Jangan Ditepuk"*.
4. Pengguna menekan **"Laporkan Lokasi Ini"** -> foto dan koordinat GPS otomatis terisi -> tekan **"Kirim Laporan"**.
5. Laporan masuk dengan label *"Menunggu Verifikasi"* (atau otomatis tampil jika skor keyakinan AI tinggi dan lulus *rate limit*).

### Alur 2: Warga Terpapar Cairan Tomcat
1. Pengguna menekan tab **"P3K Darurat"** di navigasi bawah.
2. Membaca 3 langkah pertolongan pertama dengan tipografi besar dan kontras tinggi.
3. Menekan tombol **"Cari Puskesmas Terdekat"** -> sistem mengurutkan 18 puskesmas berdasarkan jarak GPS pengguna -> membuka rute navigasi.

---

## 5. Arsitektur Teknis & Tech Stack

Dirancang untuk kecepatan *deployment*, biaya operasional rendah (*free-tier friendly*), dan performa tinggi di perangkat seluler:

* **Framework Full-Stack:** Next.js (App Router, TypeScript)
* **Styling & UI:** Tailwind CSS, Lucide React Icons, PWA Manifest + Service Worker (untuk cache halaman P3K)
* **Peta & Geospasial:** Leaflet / MapLibre GL JS dengan tile OpenStreetMap / CartoDB Positron (ringan dan bebas biaya API tinggi) + plugin *heatmap* dan *marker cluster*
* **Database & Backend:** Supabase (PostgreSQL + ekstensi **PostGIS** untuk kalkulasi jarak dan radius, Supabase Storage untuk foto, Supabase Auth untuk Admin)
* **ORM / Query Layer:** Prisma atau Supabase JS Client dengan *Row Level Security (RLS)* ketat
* **AI Image Classification:** Next.js Route Handler terhubung ke Multimodal Vision API dengan skema keluaran JSON terstruktur
* **Proteksi Anti-Spam:** Cloudflare Turnstile (CAPTCHA tak terlihat) + pembatasan kuota (*rate limiting*) berbasis hash IP/perangkat
* **Hosting:** Vercel

---

## 6. Skema Database & Kebijakan Keamanan (PostgreSQL + PostGIS)

### Struktur Tabel Utama

#### 1. Tabel `reports` (Laporan Warga)
| Kolom | Tipe Data | Keterangan |
| :--- | :--- | :--- |
| `id` | `uuid` (PK) | Default `gen_random_uuid()` |
| `location` | `geography(Point, 4326)` | Titik koordinat (sudah di-fuzzing untuk privasi) |
| `kecamatan` | `varchar(50)` | Salah satu dari 5 kecamatan di Banjarmasin |
| `kelurahan` | `varchar(80)` | Nama kelurahan / nama ruang publik |
| `category` | `varchar(30)` | `sighting_few`, `sighting_many`, `skin_contact` |
| `place_type` | `varchar(30)` | `public_space`, `residential`, `campus`, `commercial` |
| `description` | `varchar(200)` | Catatan singkat pelapor |
| `photo_url` | `text` | URL foto terkompresi di Supabase Storage |
| `ai_is_tomcat` | `boolean` | Hasil pra-deteksi AI (opsional) |
| `ai_confidence` | `numeric(4,2)` | Skor keyakinan AI (0.00 hingga 1.00) |
| `status` | `varchar(20)` | `pending`, `verified`, `sprayed`, `rejected` |
| `reporter_hash` | `varchar(64)` | Hash anonim untuk rate-limiting |
| `created_at` | `timestamptz` | Waktu laporan dibuat |
| `verified_at` | `timestamptz` | Waktu diverifikasi admin |

#### 2. Tabel `puskesmas` (Data Rujukan Kesehatan)
| Kolom | Tipe Data | Keterangan |
| :--- | :--- | :--- |
| `id` | `serial` (PK) | ID unik puskesmas |
| `name` | `varchar(120)` | Nama puskesmas (18 titik di Banjarmasin) |
| `kecamatan` | `varchar(50)` | Wilayah kecamatan |
| `address` | `text` | Alamat lengkap |
| `location` | `geography(Point, 4326)` | Koordinat akurat fasilitas kesehatan |
| `phone` | `varchar(30)` | Nomor kontak darurat / layanan |
| `is_handling_tomcat` | `boolean` | Status aktif penanganan kasus dermatitis tomcat |

#### 3. Tabel `spray_logs` (Riwayat Penyemprotan)
| Kolom | Tipe Data | Keterangan |
| :--- | :--- | :--- |
| `id` | `uuid` (PK) | ID unik log |
| `location` | `geography(Point, 4326)` | Titik lokasi penyemprotan |
| `area_name` | `varchar(120)` | Contoh: Siring Menara Pandang / Pemurus Dalam |
| `kecamatan` | `varchar(50)` | Kecamatan terdampak |
| `agency` | `varchar(80)` | BPBD / DKP3 / Dinkes / Swadaya Warga |
| `sprayed_at` | `timestamptz` | Waktu pelaksanaan penyemprotan |
| `notes` | `text` | Catatan tambahan (misal: area aman kembali) |

### Aturan Row Level Security (RLS)
* **`reports`:**
  * `SELECT` publik hanya diizinkan untuk baris dengan `status IN ('verified', 'sprayed')`.
  * `INSERT` publik dikontrol melalui Route Handler server (untuk memaksa validasi Turnstile, kompresi foto, pembersihan EXIF, dan fuzzing koordinat).
  * `UPDATE` & `DELETE` hanya untuk pengguna terautentikasi dengan role `admin` atau `moderator`.
* **`puskesmas` & `spray_logs`:**
  * `SELECT` terbuka untuk publik.
  * `INSERT` / `UPDATE` / `DELETE` hanya untuk role `admin`.

---

## 7. Kontrak API (Next.js Route Handlers)

| Endpoint | Metode | Deskripsi & Parameter Utama |
| :--- | :--- | :--- |
| `/api/reports` | `GET` | Mengambil data pin & heatmap. Query: `days` (1/7/30), `kecamatan`, `status`, `bbox` (batas tampilan peta). |
| `/api/reports` | `POST` | Mengirim laporan baru. Memvalidasi token Turnstile, memeriksa batas 3 laporan/jam per `reporter_hash`, membersihkan EXIF gambar, dan menyimpan koordinat ter-fuzzing. |
| `/api/identify-insect` | `POST` | Menerima gambar terkompresi (maks 1 MB), memanggil model Vision, dan mengembalikan JSON: `{ is_tomcat, confidence, label, visual_notes, warning }`. |
| `/api/puskesmas/nearest` | `GET` | Query: `lat`, `lng`. Menggunakan `ST_Distance` PostGIS untuk mengembalikan 5 puskesmas terdekat beserta jarak dalam kilometer. |
| `/api/admin/reports/[id]` | `PATCH` | Membutuhkan sesi Admin. Mengubah status laporan (`verified`, `sprayed`, `rejected`) dan mencatat `verified_at`. |
| `/api/admin/export` | `GET` | Membutuhkan sesi Admin. Menghasilkan unduhan file CSV atau GeoJSON berdasarkan rentang tanggal. |

---

## 8. Prinsip Desain UI/UX

* **Mobile-First & Akses Satu Tangan:** Peta menempati layar penuh (`100dvh`), kontrol filter berada di bagian atas yang ringkas, sedangkan navigasi utama (*Peta*, *Cek AI*, *Lapor*, *P3K*) berada di *bottom navigation bar*.
* **Visual Jelas & Anti-Clutter:** Menghindari elemen dekoratif berlebihan. Fokus pada keterbacaan instan di bawah sinar matahari maupun malam hari.
* **Sistem Kode Warna Semantik:**
  * **Merah / Oranye Gelap (`#DC2626` / `#EA580C`):** Zona rawan & peringatan *Jangan Ditepuk*.
  * **Kuning Amber (`#D97706`):** Zona waspada (laporan ringan / 1–3 ekor).
  * **Hijau Emerald (`#059669`):** Area yang sudah disemprot & titik lokasi Puskesmas.
  * **Netral Slate (`#0F172A` / `#F8FAFC`):** Latar bersih dengan kontras teks tinggi (WCAG AA).
* **Detail Pin via Bottom Sheet:** Mengetuk pin di peta memunculkan kartu geser dari bawah yang menampilkan foto bukti, waktu relatif ("2 jam lalu"), kategori temuan, dan tombol bagikan tautan lokasi.

---

## 9. Mitigasi Risiko, Privasi & Anti-Hoaks

1. **Perlindungan Privasi Pelapor:**
   * Semua metadata EXIF (tipe HP, koordinat GPS mentah, tanggal asli) dihapus dari file gambar saat proses unggah di server.
   * Koordinat laporan di kawasan permukiman digeser acak 50–100 meter agar rumah warga tidak teridentifikasi secara spesifik.
2. **Pencegahan Spam & Laporan Palsu:**
   * Cloudflare Turnstile pada form pelaporan dan fitur Cek Serangga.
   * Pembatasan kuota: maksimal 3 laporan per jam per perangkat, dan maksimal 5 kali pemindaian AI per jam per pengguna.
   * Laporan tanpa foto otomatis masuk antrean `pending` dan tidak langsung mengubah status zona menjadi merah sebelum diverifikasi atau dikonfirmasi laporan lain di radius 500 meter.
3. **Disclaimer Medis Jelas:**
   * Halaman P3K dan hasil Cek AI menyertakan keterangan singkat bahwa informasi bersifat edukasi pertolongan pertama dan bukan pengganti diagnosis dokter/tenaga medis.

---

## 10. Roadmap Eksekusi Cepat (7 Hari menuju MVP)

| Hari | Target Pencapaian (Deliverables) |
| :--- | :--- |
| **Hari 1** | Inisialisasi proyek Next.js + Tailwind CSS + Supabase. Aktifkan ekstensi PostGIS, jalankan migrasi skema tabel, RLS, dan *seeding* 18 data Puskesmas Banjarmasin. |
| **Hari 2** | Bangun halaman Peta Interaktif (Leaflet + OSM), integrasi `GET /api/reports`, *marker clustering*, *heatmap*, dan filter kecamatan/waktu. |
| **Hari 3** | Bangun alur **Lapor Cepat** (Geolocation, kompresi foto sisi klien, penghapusan EXIF, fuzzing koordinat, integrasi Supabase Storage & Turnstile). |
| **Hari 4** | Bangun fitur **Cek Serangga AI** (`/api/identify-insect`) beserta UI hasil klasifikasi terstruktur dan integrasi tombol pintas ke form lapor. |
| **Hari 5** | Bangun halaman **P3K Darurat** + fitur **Puskesmas Terdekat** (PostGIS `ST_Distance`) serta konfigurasi PWA manifest untuk *offline caching*. |
| **Hari 6** | Bangun **Dashboard Admin** (autentikasi, moderasi status laporan, input log penyemprotan, dan tombol ekspor CSV/GeoJSON). |
| **Hari 7** | Pengujian menyeluruh di perangkat mobile, audit keamanan RLS & *rate limit*, optimasi *bundle*, dan *deployment* produksi ke Vercel. |