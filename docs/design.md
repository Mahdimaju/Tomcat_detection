# Design System & UI/UX Specification: RadarTomcat Banjarmasin

* **Produk:** RadarTomcat Banjarmasin (PWA)
* **Arah Visual:** *Field-Ready Civic Utility* — terinspirasi dari instrumen cuaca darurat, peta topografi, dan panduan medis lapangan.
* **Prinsip Anti-Slop:** Tidak ada gradien ungu/neon generik, tidak ada *glassmorphism* berlebihan yang merusak keterbacaan peta, tidak ada *hero banner* pemasaran. Pengguna membuka web langsung melihat peta aktif dalam < 1 detik.

---

## 1. Filosofi Desain & Konteks Penggunaan

Aplikasi ini digunakan dalam dua kondisi ekstrem di lapangan:
1. **Luar Ruangan Terik (Siang/Sore di Siring atau Jalan):** Layar HP memantulkan cahaya matahari. Teks dan penanda zona harus memiliki kontras tinggi (minimal rasio **7:1** untuk aksi utama).
2. **Malam Hari & Kondisi Panik (Saat Tomcat Masuk Rumah):** Pengguna mungkin sedang cemas atau baru saja terpapar. Navigasi harus bisa dioperasikan **satu tangan (zona ibu jari)** dengan tombol berukuran besar dan hierarki instruksi yang tegas.

---

## 2. Sistem Warna (Color Tokens)

Menggunakan palet netral hangat yang bersih (*Warm Slate/Stone*) agar warna semantik bahaya (Merah/Oranye) dan aman (Hijau) langsung menonjol tanpa membuat mata lelah.

### A. Permukaan & Teks (Light Mode — Default Lapangan)
| Token | Hex | Penggunaan |
| :--- | :--- | :--- |
| `--bg-canvas` | `#F8FAFC` | Latar belakang halaman non-peta (P3K, Admin) |
| `--bg-surface` | `#FFFFFF` | Kartu, Bottom Sheet, Bottom Navigation Bar |
| `--bg-subtle` | `#F1F5F9` | Input field, chip filter tidak aktif, blok info sekunder |
| `--border-default` | `#E2E8F0` | Garis pemisah 1px antar kartu dan daftar |
| `--text-primary` | `#0F172A` | Judul utama, angka statistik, instruksi P3K |
| `--text-secondary` | `#475569` | Label waktu ("12 mnt lalu"), alamat, keterangan |
| `--text-muted` | `#64748B` | Placeholder input, metadata sekunder |

### B. Warna Semantik (Status Zona & Aksi)
| Token | Hex | Latar Lembut (Badge) | Penggunaan |
| :--- | :--- | :--- | :--- |
| `--danger-solid` | `#DC2626` | `#FEF2F2` (Border `#FECACA`) | Zona Rawan, Peringatan "JANGAN DITEPUK", Laporan Korban Terpapar |
| `--warning-solid` | `#D97706` | `#FFFBEB` (Border `#FDE68A`) | Zona Waspada, Temuan 1–3 ekor, Status `pending` |
| `--safe-solid` | `#059669` | `#ECFDF5` (Border `#A7F3D0`) | Area Sudah Disemprot (`sprayed`), Pin Puskesmas, Status Aman |
| `--action-primary` | `#0F172A` | `#1E293B` (Hover) | Tombol CTA utama (*Kirim Laporan*, *Cek Foto*) — kontras maksimal tanpa bentrok dengan warna peta |

> **Aturan Keras:** Jangan gunakan warna merah (`#DC2626`) untuk tombol navigasi biasa. Merah hanya boleh muncul untuk **bahaya aktif, peringatan medis, atau zona rawan**.

---

## 3. Tipografi (Typography)

Menggunakan pasangan font yang sangat tajam di layar kecil dan mendukung angka tabular (`tabular-nums`) untuk jarak (km), waktu, dan jumlah kasus.

* **Primary UI & Headings:** `Plus Jakarta Sans` (Google Fonts) — geometris, modern, sangat mudah dibaca dalam bahasa Indonesia.
* **Data, Koordinat & Angka:** `JetBrains Mono` atau `font-variant-numeric: tabular-nums` pada `Plus Jakarta Sans`.

### Skala Tipografi (Mobile-First)
| Peran | Ukuran / Line-Height | Weight | Penggunaan |
| :--- | :--- | :--- | :--- |
| `Display / Alert` | `24px / 30px` | `800` (ExtraBold) | Banner "JANGAN DITEPUK", Judul P3K Darurat |
| `Title / Sheet` | `18px / 24px` | `700` (Bold) | Judul Bottom Sheet, Nama Puskesmas |
| `Section Header` | `14px / 20px` | `700` (Bold) | Subjudul daftar, label kategori (Uppercase ringan `tracking-wide`) |
| `Body Default` | `15px / 22px` | `400` / `500` | Deskripsi laporan, langkah P3K |
| `Caption / Meta` | `12px / 16px` | `500` (Medium) | Timestamp, jarak "1.4 km", label tab navigasi |

---

## 4. Layout, Grid & Ergonomi Satu Tangan

### Struktur Layar Utama (`/` — Peta Radar)
Layar penuh `100dvh` tanpa *scroll* halaman utama. Semua interaksi menggunakan *overlay* ringan.

```text
+---------------------------------------+
| [ Cari / Filter Kecamatan v ] [ 7H v ]|  <- Floating Top Bar (Safe Area)
| (●) Rawan: 3  (●) Waspada: 2          |  <- Compact Status Pill (Scrollable)
+---------------------------------------+
|                                       |
|           PETA BANJARMASIN            |
|        (CartoDB Positron Tile)        |
|                                       |
|         [Heatmap + Clusters]          |
|                                       |
|                              [ (+) ]  |  <- Tombol GPS / Puskesmas Toggle
|                         [ ! LAPOR ]   |  <- Floating Action Button (opsional)
+---------------------------------------+
|  [Peta]   [Cek AI]   [Lapor]   [P3K]  |  <- Bottom Nav Bar (Height: 64px)
+---------------------------------------+
```

### Aturan Spasi & Ukuran Sentuh (Touch Targets)
* **Grid Dasar:** Kelipatan `4px` (`4, 8, 12, 16, 20, 24, 32`).
* **Ukuran Sentuh Minimum:** Semua tombol, pin klaster, dan tab minimal `44px × 44px`.
* **Border Radius:**
  * Kartu & Bottom Sheet: `16px` (`rounded-2xl`)
  * Tombol & Input: `12px` (`rounded-xl`)
  * Badge & Filter Pill: `9999px` (`rounded-full`)
* **Elevasi (Shadow):** Gunakan bayangan tipis dan tegas (`0 4px 12px rgba(15, 23, 42, 0.08)`) ditambah `1px solid #E2E8F0` agar komponen mengambang tetap jelas di atas peta.

---

## 5. Spesifikasi Komponen Kunci

### 1. Peta & Simbologi Marker
* **Basemap:** CartoDB Positron (abu-abu terang bersih) agar warna merah/kuning/hijau dari data laporan langsung terbaca tanpa gangguan warna jalan yang ramai.
* **Marker Temuan:**
  * *Kerumunan / Korban:* Lingkaran merah `#DC2626` dengan ring putih 2px dan efek *pulse* halus khusus laporan `< 6 jam`.
  * *Temuan Ringan (1–3 ekor):* Lingkaran amber `#D97706` dengan ring putih 2px.
  * *Sudah Disemprot:* Ikon perisai/centang hijau `#059669`.
  * *Puskesmas:* Ikon palang medis putih di dalam kotak membulat hijau `#059669`.

### 2. Detail Laporan (Draggable Bottom Sheet)
Saat pengguna mengetuk pin di peta, muncul *Bottom Sheet* dari bawah (tinggi awal 40% layar, bisa ditarik ke 80%):
* **Header:** Badge status + Waktu relatif (*"24 menit lalu"*) + Nama Kelurahan/Area.
* **Konten:** Foto bukti (rasio 16:9, `object-cover`, klik untuk perbesar) + Catatan pelapor + Tag tipe lokasi (*Ruang Publik*).
* **Footer Aksi:** Tombol *"Bagikan Peringatan"* (Web Share API / salin tautan) dan *"Tandai Rute"*.

### 3. Alur Lapor Cepat (`/lapor`)
Dirancang agar selesai dalam **< 45 detik** dengan maksimal 3 langkah dalam satu layar vertikal (*single-page form*):
1. **Lokasi (Otomatis):** Peta mini dengan pin di tengah + label *"Lokasi otomatis disamarkan 50–100m demi privasi"*.
2. **Kategori (3 Tombol Pilihan Besar / Radio Cards):**
   * `1–3 Ekor` (Waspada)
   * `Kerumunan Banyak` (Rawan)
   * `Ada Korban Terpapar` (Darurat)
3. **Foto & Catatan:** Tombol kamera lebar dengan teks *"Ambil / Unggah Foto (Disarankan)"*. Indikator kompresi otomatis tampil ringkas (*"Foto dikompresi ke 180 KB"*).

### 4. Halaman Cek Serangga AI (`/cek-serangga`)
* **State Awal:** Area unggah/kamera besar dengan ilustrasi perbandingan singkat (*Ciri Tomcat: Tubuh ramping belang hitam-oranye*).
* **State Loading:** Skeleton + teks progres jujur (*"Menganalisis pola warna & bentuk tubuh..."*).
* **State Hasil (Jika Tomcat Terdeteksi):**
  * **Banner Atas (Merah Solid `#DC2626`):** `JANGAN DITEPUK ATAU DIPENCET`
  * **Kartu Hasil:** Label *"Kemungkinan Besar Tomcat (92%)"* + 2 poin alasan visual.
  * **Dua Tombol Aksi Berdampingan:**
    * Primer (`#0F172A`): **"Laporkan Lokasi Ini"** (otomatis membawa foto ke form `/lapor`).
    * Sekunder (Outline Merah): **"Buka Panduan P3K"**.

### 5. Halaman P3K Darurat & Puskesmas (`/p3k`)
* **Mode Triage Cepat:** 3 kartu bernomor besar (`1`, `2`, `3`) dengan ikon kontras tinggi:
  1. **Tiup / Singkirkan dengan Kertas** (Jangan disentuh tangan kosong).
  2. **Cuci Air Mengalir & Sabun 1 Menit** (Lalu kompres dingin).
  3. **Jangan Digaruk** (Segera ke Puskesmas jika dekat mata atau melepuh luas).
* **Daftar Puskesmas Terdekat:** Menampilkan 5 Puskesmas terdekat berdasarkan GPS, lengkap dengan jarak (`1.2 km`), kecamatan, dan tombol langsung **"Buka Rute Maps"**.
* **Indikator Offline:** Badge kecil di pojok atas *"Tersedia Offline"* untuk memberi rasa aman saat sinyal hilang.

---

## 6. Micro-Interactions & Edge States

* **Empty State (Filter Kosong):** Jika tidak ada laporan di kecamatan/rentang waktu terpilih, tampilkan kartu tenang berwarna hijau lembut: *"Belum ada laporan tomcat aktif di Banjarmasin Utara dalam 24 jam terakhir."* + tombol *"Lihat 7 Hari Terakhir"*.
* **GPS Ditolak / Mati:** Jangan blokir aplikasi. Otomatis pusatkan peta di **Siring Menara Pandang (`-3.3186, 114.5944`)** dan tampilkan banner tipis *"Aktifkan GPS untuk melihat puskesmas terdekat"*.
* **Rate Limit / Anti-Spam:** Jika pengguna mengirim terlalu cepat, tampilkan pesan sopan dan jelas: *"Anda sudah mengirim 3 laporan dalam 1 jam terakhir. Coba lagi nanti untuk menjaga akurasi data."*
* **Haptic & Feedback:** Tombol kirim menggunakan *loading spinner* inline dan langsung berpindah ke halaman peta dengan *toast notification* di atas navigasi bawah.

---

## 7. Checklist Aksesibilitas & Performa UI

* [ ] Kontras warna teks utama terhadap latar minimal **7:1** (WCAG AAA) untuk keterbacaan di bawah sinar matahari.
* [ ] Semua ikon navigasi bawah wajib memiliki **label teks** di bawahnya (tidak boleh ikon saja).
* [ ] Animasi *pulse* pada pin peta menghormati preferensi sistem `prefers-reduced-motion`.
* [ ] Gambar bukti laporan menggunakan `loading="lazy"` dan rasio aspek tetap (`aspect-video`) untuk mencegah *Cumulative Layout Shift (CLS)*.