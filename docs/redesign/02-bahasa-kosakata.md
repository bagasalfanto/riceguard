---
scope: redesign-kosakata
canonical-for: ["migrasi kosakata 100% Bahasa Indonesia baku", "pemetaan label navigasi & judul halaman", "label status & metrik baku", "daftar kata terlarang & batas teknis API"]
sources: ["docs/KAMUS_KOSAKATA.md", "GLOSSARY.md", "apps/web/src/lib/status.ts", "apps/web/src/lib/format.ts", "apps/web/src/features/admin/adminData.ts"]
last-verified: 2026-11-29
---

# Standar Bahasa Indonesia Baku & Kosakata UI Redesign

> Dokumen ini menetapkan pembaruan kosakata antarmuka menjadi **100% Bahasa Indonesia baku** (KBBI & EYD V) untuk seluruh layar redesign, sembari menjaga keutuhan kontrak API, database, parameter URL, dan header ekspor.

Rujukan pendamping: [Rencana Induk](./00-master-plan.md) · [Kamus Kosakata Eksisting](../KAMUS_KOSAKATA.md) · [Glossary Domain](../../GLOSSARY.md).

---

## 1. Prinsip Penyelarasan Bahasa

1. **Semua permukaan antarmuka wajib berbahasa Indonesia baku:** menu navigasi, judul halaman (`<h1>`), tab, tombol aksi, badge status, legenda peta, label sumbu grafik, tooltip, pesan kosong, toast, dan layar error tidak lagi mencampur istilah Inggris seperti *Dashboard*, *Rice Map*, *Balanced*, atau *Draft*.
2. **Batas teknis tidak berubah:** path URL (`/dashboard`, `/peta`, `/analisis`, `/distribusi`, `/rekomendasi`, `/tren`, `/data`, `/laporan`, `/prediksi`, `/admin/*`), query string (`?tahun=`, `?layer=`, `?prov=`, `?status=`, `?pulau=`, `?q=`, `?sort=`, `?order=`, `?defisit=`, `?metric=`, `?kode_bps=`, `?tahun_a=`, `?tahun_b=`, `?compare=`), nilai enum API (`surplus` / `balanced` / `defisit`, `draft` / `published` / `archived`), field JSON `snake_case`, serta header CSV/XLSX (`rice_balance_ton`, `jarak_km`, dll.) **tetap dipertahankan**.
3. **Satu konsep, satu nama:** seluruh 19 cetak biru layar wajib memakai label persis dari tabel di bawah ini tanpa sinonim liar.

---

## 2. Pemetaan Navigasi Publik & CTA

Perubahan label menu utama pada `LandingLayout` (`Header` pil) dan `AppShellLayout` (`Sidebar` & `Sheet` seluler):

| Path URL | Label Sebelumnya | Label Baku Redesign | Aturan Tampil & Catatan |
|---|---|---|---|
| `/` | Logo `RiceGuard` | `Beranda` | Tautan logo + item pertama menu |
| `/dashboard` | `Dashboard` | `Dasbor` | Selalu tampil; `LimitationBanner` aktif |
| `/peta` | `Rice Map` | `Peta Beras` | Selalu tampil; `LimitationBanner` aktif |
| `/analisis` | `Regional Analysis` | `Analisis Wilayah` | Selalu tampil (`Analisis` + detail `/:kode`) |
| `/distribusi` | `Distribution Analysis` | `Distribusi` | Selalu tampil; `LimitationBanner` aktif |
| `/rekomendasi` | `Recommendations` | `Rekomendasi` | Selalu tampil (mencakup tab `/rekomendasi/simulasi`) |
| `/tren` | `Historical Trends` | `Tren Historis` | Disembunyikan bila `butuh_minimal_2_tahun === true` |
| `/data` | `Data & Methodology` | `Data & Metodologi` | Selalu tampil (anchor `#versi`, `#validasi`, `#unduhan`, `#sumber`, `#metodologi`, `#batasan`) |
| `/prediksi` | `Prediksi` | `Prediksi AI` | Dirender **hanya** bila `GET /forecast` berstatus `200` |
| `/laporan` | `Unduh laporan` | `Unduh Laporan` | Tombol CTA utama pada navbar pil & footer sidebar |

---

## 3. Pemetaan Judul Halaman (`<h1>`) & Tab

### 3.1 Layar Publik

| Path URL | Judul Halaman (`<h1>`) Baku | Subjudul / Tab Baku |
|---|---|---|
| `/` | Berasal dinamis dari `GET /content` (`hero`) | Seksi dari `/content` (`about`, `sdg2`, `how_it_works`) + `GET /sources` |
| `/dashboard` | `Dasbor Ketahanan Beras Nasional` | Ringkasan produksi, kebutuhan, neraca, dan peringkat 38 provinsi |
| `/peta` | `Peta Interaktif Keseimbangan Beras` | Mode tunggal & `Mode Banding Tahun` (`?compare=1`) |
| `/analisis` | `Analisis Wilayah 38 Provinsi` | Daftar, filter pulau/status, pencarian, dan peringkat |
| `/analisis/:kode` | `{provinsi}` (nama provinsi terpilih) | Subjudul `Kode BPS {kode_bps} · {pulau}` + rumus terisi |
| `/distribusi` | `Analisis Pasokan & Distribusi` | Peta alur alokasi, tabel surplus/defisit, dan matriks jarak |
| `/rekomendasi` | `Rekomendasi Distribusi & Simulasi` | Tab 1: `Rekomendasi Resmi` |
| `/rekomendasi/simulasi` | `Rekomendasi Distribusi & Simulasi` | Tab 2: `Simulasi Skenario` |
| `/tren` | `Tren Historis Multi-Tahun` | Perbandingan hingga 5 provinsi dan perbandingan antar-tahun |
| `/data` | `Data, Validasi & Metodologi` | Seksi `#versi`, `#validasi`, `#unduhan`, `#sumber`, `#metodologi`, `#batasan` |
| `/laporan` | `Pusat Laporan & Ekspor Data` | 4 jenis laporan; tombol `Cetak / Simpan PDF`, `Unduh CSV`, `Unduh Excel` |
| `/prediksi` | `Prediksi Produksi Beras (Model AI)` | Selalu disertai banner penanda non-resmi |
| `*` (404 Publik) | `Halaman Tidak Ditemukan` | CTA `Kembali ke Dasbor` (`/dashboard`) & `Ke Beranda` (`/`) |

### 3.2 Layar Admin (`AdminLayout` + `/admin/login`)

| Path URL | Label Sidebar Baku | Judul Halaman (`<h1>`) Baku |
|---|---|---|
| `/admin/login` | — | `Masuk Konsol Admin RiceGuard` |
| `/admin` | `Ringkasan` | `Ringkasan Pengelolaan Data` |
| `/admin/versi` | `Versi Dataset` | `Daftar Versi Dataset` |
| `/admin/versi/baru` | `Upload Versi Baru` | `Unggah & Validasi Versi Baru` (path URL `/admin/versi/baru` tetap) |
| `/admin/versi/:id` | *(dari daftar versi)* | `Detail Versi {tahun} (v{version_no})` |
| `/admin/konten` | `Konten & Sumber` | `Pengelolaan Konten & Sumber Data` |
| `/admin/log` | `Log Aktivitas` | `Log Aktivitas Admin` |
| `*` (404 Admin) | — | `Halaman Admin Tidak Ditemukan` + CTA `Kembali ke Ringkasan` (`/admin`) |

---

## 4. Pemetaan Status, Metrik & Status Versi Admin

### 4.1 Status Provinsi (`apps/web/src/lib/status.ts`)

| Nilai API (`status`) | Label Sebelumnya | Label UI Baku | Pola Peta | Simbol Cetak | Keterangan Baku |
|---|---|---|---|---|---|
| `surplus` | `Surplus` | `Surplus` | `solid` | `[+]` | `Produksi beras melebihi kebutuhan` |
| `balanced` | `Balanced` | `Seimbang` | `garis` | `[=]` | `Produksi memenuhi 90–100% kebutuhan (kriteria swasembada FAO 1999)` |
| `defisit` | `Defisit` | `Defisit` | `titik` | `[-]` | `Produksi beras kurang dari 90% kebutuhan` |

### 4.2 Metrik `rice_balance_ton` & Layer Peta

- **Label UI metrik `rice_balance_ton`:** selalu ditulis **`Neraca Beras`** (menggantikan `"Rice balance"` atau `"Balance"`). Dilarang keras menyebutnya `"stok"`.
- **Label layer peta (`/peta`):** `Status Neraca` (`status`), `Produksi Beras` (`produksi`), `Kebutuhan Beras` (`kebutuhan`), `Kepadatan Penduduk` (`kepadatan`, ter-gating saat luas wilayah belum tersedia).

### 4.3 Status Versi Dataset & Validasi (`apps/web/src/features/admin/adminData.ts`)

| Domain | Nilai API | Label Sebelumnya | Label UI Baku | Catatan |
|---|---|---|---|---|
| `version_status` | `draft` | `Draft` | `Draf` | Dapat diedit, dihitung ulang, dipratinjau, atau dihapus |
| `version_status` | `published` | `Published` | `Dipublikasikan` | Dibaca publik; dilarang memakai kata `aktif` atau `final` |
| `version_status` | `archived` | `Archived` | `Diarsipkan` | Versi terdahulu yang dapat dipulihkan (`Pulihkan Versi`) |
| `validasi.status` | `lulus` / `peringatan` / `gagal` | `Lulus` / `Peringatan` / `Gagal` | `Lulus` / `Peringatan` / `Gagal` | Disertai ikon `CheckCircle2` / `AlertTriangle` / `XCircle` |

### 4.4 Label Aksi Audit Log (`AUDIT_ACTION_META`)

| Nilai API `action` | Label UI Baku | Nilai API `action` | Label UI Baku |
|---|---|---|---|
| `upload` | `Unggah` | `duplicate` | `Duplikat` |
| `edit_provinsi` | `Edit Provinsi` | `hapus_draft` | `Hapus Draf` |
| `recompute` | `Hitung Ulang` | `edit_konten` | `Edit Konten` |
| `publish` | `Publikasikan` | `edit_sumber` | `Edit Sumber` |
| `rollback` | `Pulihkan Versi` | — | — |

---

## 5. Daftar Kata Terlarang & Penggantinya

| Kata / Frasa Terlarang di UI | Pengganti Baku yang Wajib Dipakai | Alasan Domain |
|---|---|---|
| `"rute"` / `"jarak rute"` | `Alur alokasi` · `Jarak garis lurus` | RiceGuard menghitung jarak Haversine antar-centroid, bukan jalan darat/laut |
| `"stok"` / `"stok beras"` | `Neraca Beras` | `rice_balance_ton` adalah selisih produksi tahunan dan estimasi kebutuhan, bukan gudang stok |
| `"aktif"` / `"final"` (status versi) | `Dipublikasikan` | Konsisten dengan siklus versi `Draf` / `Dipublikasikan` / `Diarsipkan` |
| `"Balanced"` (teks UI) | `Seimbang` | Penyeragaman 100% Bahasa Indonesia baku |
| `"Dashboard"` / `"Rice Map"` / `"Draft"` | `Dasbor` / `Peta Beras` / `Draf` | Menghilangkan istilah Inggris campuran di navigasi dan badge |
| `"what-if"` | `Simulasi Skenario` | Padanan baku untuk tab `/rekomendasi/simulasi` |
| `"disclaimer"` | `Batasan Klaim` | Istilah resmi pada banner, `#batasan`, dan laporan cetak |

---

## 6. Copy Standar Lintas Layar & Format Angka

1. **`LimitationBanner`:** `"Neraca Beras = produksi − estimasi kebutuhan konsumsi, bukan stok aktual. Rekomendasi bersifat potensial, bukan rencana logistik."` diikuti tautan `"Baca batasan lengkap"` menuju `/data#batasan`.
2. **Empty / Gating standar:**
   - `/tren` (`< 2` tahun): `"Butuh minimal 2 tahun data yang dipublikasikan untuk menampilkan tren historis."`
   - `/prediksi` (`503`): `"Prediksi belum tersedia"` disertai `details.alasan` dari server.
3. **Error standar:** judul menjelaskan kegagalan spesifik (`"Gagal memuat data dasbor"`) + pesan dari `ApiError.message` + tombol `"Coba lagi"`.
4. **Pemformatan angka (`apps/web/src/lib/format.ts`):** locale `"id-ID"` (pemisah ribuan `.`, desimal `,`), em-dash `"—"` untuk nilai kosong, dan kelas CSS `tabular-nums` pada seluruh angka KPI, grafik, dan tabel.
5. **Sinkronisasi dokumen kanonik:** pembaruan `docs/KAMUS_KOSAKATA.md` dan `GLOSSARY.md` dilakukan bersama perubahan kode TSX/TS pada PR implementasi sesuai *Atomic Edit Protocol*.
