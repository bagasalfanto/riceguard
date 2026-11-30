---
scope: kamus-kosakata
canonical-for: ["teks antarmuka", "navigasi & rute UI", "label status", "parameter URL", "header CSV", "larangan kata"]
sources: ["GLOSSARY.md", "apps/web/src/components/layout/LandingLayout.tsx", "apps/web/src/components/layout/AppShellLayout.tsx", "apps/web/src/components/layout/AdminLayout.tsx", "apps/web/src/components/ui/table-pager.tsx", "apps/web/src/router.tsx", "apps/web/src/lib/api.ts", "apps/web/src/lib/status.ts", "apps/web/src/lib/format.ts", "apps/api/app/services/exports.py", "apps/api/app/core/errors.py", "apps/web/src/features/analysis/", "apps/web/src/features/map/"]
last-verified: 2026-11-30
---

# Kamus Kosakata Baku RiceGuard

> Dokumen ini adalah **sumber tunggal kebenaran (single source of truth)** untuk seluruh kosakata yang tampil di antarmuka, navigasi, label status, parameter URL, pesan kesalahan, dan header ekspor RiceGuard.

Rujukan pelengkap: `../GLOSSARY.md` (definisi istilah domain) · `DESIGN.md` (token visual & layout) · `RULES.md` (verifikasi & gaya kode).

---

## 1. Aturan Pakai (Wajib)

### 1.1 Satu Konsep, Satu Nama

Dilarang memakai sinonim bergantian untuk entitas, aksi, atau status yang sama. Konsistensi wajib menembus tujuh permukaan berikut sekaligus:

| # | Permukaan | Contoh Baku |
|---|---|---|
| 1 | Navigasi Pil / Sidebar Publik & Admin | `Distribusi` / `Versi Dataset` |
| 2 | Judul Halaman (`<h1>`) | `Rekomendasi Distribusi & Simulasi` |
| 3 | Judul Tabel / Seksi | `Validasi Data`, `Pusat Unduhan` |
| 4 | Tombol & Label Form | `Unduh Laporan`, `Simpan sebagai Draf` |
| 5 | Pesan Toast / Alert | `Versi berhasil dipublikasikan.` |
| 6 | Parameter URL & Anchor | `?tahun=2025`, `?layer=status`, `/data#batasan` |
| 7 | Header Kolom CSV / Excel | `rice_balance_ton`, `jarak_km` |

### 1.2 Bahasa & Integritas Domain

- **Seluruh permukaan antarmuka:** 100% Bahasa Indonesia baku sesuai KBBI dan format angka `id-ID`, termasuk navigasi utama (`Beranda`, `Dashboard`, `Peta Beras`, `Analisis Wilayah`, `Distribusi`, `Rekomendasi`, `Tren Historis`, `Data & Metodologi`, `Prediksi AI`, CTA `Unduh Laporan`), label status (`Surplus`, `Seimbang`, `Defisit`), metrik (`Neraca Beras`), dan status versi (`Draf`, `Dipublikasikan`, `Diarsipkan`).
- **Kamus menuntun teks antarmuka, bukan mengubah nama kolom DB/API:** identifier teknis `snake_case` (`rice_balance_ton`, `kode_bps`, `kebutuhan_beras_ton`) serta nilai enum API (`surplus`/`balanced`/`defisit`, `draft`/`published`/`archived`) tetap dipakai pada API, CSV, dan Excel.
- **Angka & font:** angka bisnis memakai `tabular-nums` (`Intl.NumberFormat("id-ID")`, `Public Sans`); `font-mono` (`JetBrains Mono`) hanya untuk identifier teknis (`kode_bps`, UUID, JSON detail audit).
- **Base URL API:** relatif same-origin `/api/v1` (`apps/web/src/lib/api.ts`). Host/port backend tidak pernah tampil ke pengguna; `vite dev` mem-proxy `/api` ke `127.0.0.1:8000`.

---

## 2. Istilah Domain & Kata Terlarang

> Definisi rinci istilah domain ada di `../GLOSSARY.md`. Tabel ini mengikat pemakaian istilah di UI dan salinan teks.

| Istilah Baku | Wujud Teknis | Istilah Dilarang (Jangan Dipakai) |
|---|---|---|
| **Versi dataset** | `dataset_versions` | snapshot, batch, rilis |
| **Draf / Dipublikasikan / Diarsipkan** | `version_status` (`draft`/`published`/`archived`) | aktif, final, terbit, Draft/Published/Archived (di UI) |
| **Kebutuhan beras** | `kebutuhan_beras_ton` | demand, konsumsi nasional |
| **Neraca Beras** | `rice_balance_ton` | **stok**, saldo, surplus (untuk nama metrik), Rice balance (di UI) |
| **Rasio swasembada** | `rasio_swasembada` | rasio produksi, self-sufficiency |
| **Surplus / Seimbang / Defisit** | `province_status` (`surplus`/`balanced`/`defisit`) | untung/rugi, lebih/kurang, Balanced (di UI) |
| **Rekomendasi distribusi** | `distribution_recommendations` | **rute**, jadwal kirim, order |
| **Alur alokasi** | garis `FlowLines` di peta | **rute**, jalur logistik |
| **Jarak garis lurus** | `jarak_km` (Haversine) | **jarak tempuh**, **jarak rute** |
| **Simulasi Skenario** | `/rekomendasi/simulasi`, `POST /recommendations/simulate` | what-if, prediksi |
| **Prediksi AI** | `/prediksi`, `GET /forecast` | proyeksi resmi, angka dataset, simulasi |
| **Batasan klaim** | `LimitationBanner`, `site_content.limitations`, `#batasan` | disclaimer, catatan kaki |
| **Cek Harga Wajar / Zona HET** | `HetPriceCheckerCard`, `GET /het/check`, `?layer=zona_het` | HET beras SPHP, harga pasar |
| **Di bawah / Sesuai batas / Di atas HET** | `status_harga` (`di_bawah_het` / `sesuai_het` / `di_atas_het`) | **harga murah**, **harga mahal** |

> [!CAUTION]
> **Larangan kata "rute" & "murah/mahal":** Kata `"rute"` dilarang keras muncul pada label UI, judul, tooltip, legenda peta, maupun teks penjelasan (gunakan **alur alokasi** atau **jarak garis lurus**). Untuk perbandingan HET, dilarang menulis `"harga murah"` atau `"harga mahal"` — selalu gunakan **di bawah HET**, **sesuai batas HET**, atau **di atas HET**, dan jelaskan bahwa HET adalah batas atas non-SPHP.

---

## 3. Navigasi & Peta Halaman (`apps/web/src/router.tsx`)

### 3.1 Halaman Publik (`LandingLayout` & `AppShellLayout`)

| Path | Label Navigasi / Pemicu | Komponen Halaman | Catatan |
|---|---|---|---|
| `/` | `Beranda` / Logo `RiceGuard` (`RiceGuardLogo`) | `LandingPage` | `LandingLayout` (navbar pil mengambang + favicon); seluruh teks dari `/content` dan `/sources` |
| `/dashboard` | `Dashboard` | `DashboardPage` | `AppShellLayout` standar (sidebar `256px`/`72px` dengan `aria-label` & `Tooltip` saat terlipat); KPI ringkas (`juta ton`, `Sebaran Status`), grafik `Neraca per Provinsi` (`Lihat semua 38 provinsi` / `Tampilkan 20 teratas`), kontribusi pulau, peringkat bertab |
| `/peta` | `Peta Beras` | `PetaPage` | `AppShellLayout` kanvas penuh + HUD frosted-light; `LimitationBanner` aktif |
| `/analisis` | `Analisis Wilayah` | `AnalisisPage` (`AnalisisListView`) | Daftar & peringkat 38 provinsi; tab aktif `Tabel`/`Peringkat Wilayah` berlatar hijau (`bg-primary`) di tema terang dan gelap; kolom `Peringkat` rata tengah |
| `/analisis/:kode` | Klik baris/panel provinsi | `AnalisisPage` (`AnalisisDetailView`) | Detail rumus terisi & 404 jika invalid |
| `/distribusi` | `Distribusi` | `DistribusiPage` | `AppShellLayout` kanvas penuh + lengkung Bezier; `LimitationBanner` aktif |
| `/rekomendasi` | `Rekomendasi` | `RekomendasiPage` (tab `Rekomendasi Resmi`) | `LimitationBanner` aktif |
| `/rekomendasi/simulasi` | Tab `Simulasi Skenario` | `RekomendasiPage` (tab `Simulasi Skenario`) | `LimitationBanner` aktif |
| `/tren` | `Tren Historis` | `TrenPage` | Menu disembunyikan jika tahun published < 2 |
| `/data` | `Data & Metodologi` | `DataPage` | Anchor `#versi`, `#validasi`, `#unduhan`, `#sumber`, `#metodologi`, `#batasan` |
| `/laporan` | Tombol `Unduh Laporan` | `LaporanPage` | 4 jenis laporan; tombol `Cetak / Simpan PDF`, `Unduh CSV`, `Unduh Excel` |
| `/prediksi` | `Prediksi AI` | `PrediksiPage` | Menu dirender hanya jika `GET /forecast` = 200 |

### 3.2 Halaman Admin (`AdminLayout` + `/admin/login`)

| Path | Label Sidebar (`AdminLayout`) | Komponen Halaman |
|---|---|---|
| `/admin/login` | Logo `RiceGuard` + badge `Admin` | `AdminLoginPage` |
| `/admin` | `Ringkasan` | `AdminDashboardPage` |
| `/admin/versi` | `Versi Dataset` | `AdminVersionsPage` |
| `/admin/versi/baru` | `Upload Versi Baru` | `AdminUploadWizardPage` |
| `/admin/versi/:id` | (dari daftar versi) | `AdminVersionDetailPage` |
| `/admin/konten` | `Konten & Sumber` | `AdminContentPage` |
| `/admin/log` | `Log Aktivitas` | `AdminAuditLogPage` |

### 3.3 Kontrol Peta & Grafik

Label kontrol baku (dipakai di semua halaman):

| Kontrol | Label Baku | Nilai / Catatan |
|---|---|---|
| Pemilih tema peta | `Pilih tema peta` (`aria-label`) | `Esri Dark Gray` (default), `Esri Light Gray`, `Esri Satelit`, `OpenStreetMap`, `Canvas Polos`, `Otomatis (ikut tema)` |
| Tombol reset tampilan | `Seluruh Indonesia` | Kembali ke pusat & zoom awal Indonesia |
| Pil layer peta | `Layer` + `Status Neraca`, `Produksi Beras`, `Kebutuhan Beras`, `Zona HET` | `Kepadatan Penduduk` disembunyikan selama `luas_km2` kosong |
| Toggle label nilai | `Label Nilai` | Menampilkan angka di centroid provinsi |
| Pemilih urutan grafik | `Urutkan:` | `Produksi tertinggi`, `Produksi terendah`, `Kebutuhan terbesar`, `Kebutuhan terkecil`, `Nama provinsi A-Z`, `Nama provinsi Z-A` |
| Paginasi tabel | `Menampilkan a-b dari N`, `Sebelumnya`, `Berikutnya` | Ukuran halaman rekomendasi resmi 10 baris |
| `Filter rekomendasi resmi` | `Pemasok`, `Penerima` (label di atas select, tanpa titik dua) | Badge header `Bukan rencana logistik` dihapus; catatan tetap di alert |
| HUD Hero Peta 3D (`/`) | `Surplus {n} · Seimbang {n} · Defisit {n}`, `Top 10 aliran potensial · Klik provinsi untuk detail · Bukan rencana logistik (jarak garis lurus)` | Navbar beranda minimalis memuat 5 anchor section (`Tentang`, `Masalah`, `Peta`, `Cara Kerja`, `Data`) + `Unduh Laporan`; beranda memakai foto editorial sawah Indonesia, pratinjau choropleth interaktif, sticky section-stacking full-bleed (`#tentang` proporsional mengikuti teks, section utama `min-h-[100svh]`) + smooth wheel scroll non-intrusif (`useLandingParallax`), animasi angka `CountUp` (`id-ID`), animasi scroll `#tentang`, langkah berikon `#cara-kerja`, serta tata letak hero beranda ringkas agar CTA dan baris status tetap di atas lipatan layar (`md:min-h-[580px]`), dan hero 3D tetap aktif dengan pembatasan 30 FPS bila di bawah 40 FPS (`< 15 FPS` jatuh ke SVG 2D) |

Label yang **tidak** dipakai lagi: `Bukan rencana logistik`, `Catatan rekonsiliasi`, awalan `Peta dasar:`, badge `n/38` pada HUD peta, dan judul `Peta Interaktif Keseimbangan Beras` di HUD.

---

## 4. Status, Badge & Label Cetak

### 4.1 Status Provinsi (`apps/web/src/lib/status.ts`, `apps/api/app/services/pdf.py`)

| Nilai API (`snake_case`) | Label UI | Pola Peta | Simbol PDF (B&W) | Keterangan Baku |
|---|---|---|---|---|
| `surplus` | `Surplus` | `solid` (`///` di PDF) | `[+]` | Produksi beras melebihi kebutuhan |
| `balanced` | `Seimbang` | `garis` (`...` di PDF) | `[=]` | Produksi memenuhi 90-100% kebutuhan (kriteria swasembada FAO 1999) |
| `defisit` | `Defisit` | `titik` (`xxx` di PDF) | `[-]` | Produksi beras kurang dari 90% kebutuhan |

### 4.2 Status Versi & Aturan Validasi

| Domain | Nilai Teknis | Label UI |
|---|---|---|
| Status versi (`VERSION_STATUS_META`) | `draft` / `published` / `archived` | `Draf` / `Dipublikasikan` / `Diarsipkan` |
| Status aturan validasi (`VALIDATION_STYLE`) | `lulus` / `peringatan` / `gagal` | `Lulus` / `Peringatan` / `Gagal` |

---

## 5. Parameter URL & Deep-Linking

| Parameter / Hash | Halaman | Nilai Sah / Kegunaan |
|---|---|---|
| `?tahun=` | Semua halaman data | 4 digit tahun (`2025`), dikelola `useTahun` |
| `?layer=` | `/peta` | `status` (default), `produksi`, `kebutuhan`, `zona_het` (`kepadatan` ter-gating jika `luas_km2` kosong) |
| `?prov=` | `/peta` | `kode_bps` provinsi terpilih (`"31"`, `"32"`, dst.) |
| `?warga=` & `#cek-harga` | `/analisis`, `/analisis/:kode` | `kode_bps` provinsi pada pemilih warga `/analisis` dan fokus kalkulator HET `/analisis/:kode#cek-harga` |
| `?status=` | `/peta`, `/analisis` | `surplus`, `balanced`, `defisit` |
| `?pulau=` | `/analisis` | Nama pulau atau daftar berkoma |
| `?q=` | `/analisis` | Kata kunci nama provinsi atau `kode_bps` |
| `?sort=` & `?order=` | `/analisis` | `provinsi`, `penduduk`, `produksi`, `kebutuhan`, `balance`, `rasio`, `peringkat` (`asc`/`desc`) |
| `?defisit=` | `/distribusi` | `kode_bps` provinsi defisit terpilih pada matriks pemasok |
| `?metric=`, `?kode_bps=`, `?tahun_a=`, `?tahun_b=` | `/tren` | Parameter histori multi-tahun (`metric`: `produksi`, `kebutuhan`, `balance`, `rasio`) |
| `#batasan` | `/data` | Target scroll langsung dari `LimitationBanner` |

---

## 6. Format Angka, Satuan & Header Ekspor

### 6.1 Pemformat Frontend (`apps/web/src/lib/format.ts`)

Seluruh nilai kosong atau tidak terhingga (`null`, `undefined`, `NaN`, `Infinity`) menampilkan em-dash `"—"`. Paginasi tabel klien (`table-pager.tsx`) memakai label baku `Menampilkan a-b dari N` dengan tombol `Sebelumnya` / `Berikutnya`, dan ringkasan jumlah provinsi mengikuti data aktif. Pemisah ribuan `.` dan desimal `,` (`Intl.NumberFormat("id-ID")`): Rentang dan pemisah judul memakai `-` atau `:`, bukan em/en dash; label navigasi memakai `Dashboard`, bukan "Dasbor" (termasuk `Header.tsx`); rentang ambang di `AnalisisDetailView.tsx` (`90% (0,90) - 100% (1,00)`) ikut aturan yang sama, begitu pula `Surplus-Defisit` di `reportsData.ts` dan rentang kelas legenda di `mapData.ts` (`a - b ton`).

- `formatTon(nilai, desimal = 0)` → `"34.690.959 ton"`
- `formatJiwa(nilai)` → `"5.631.760 jiwa"`
- `formatKm(nilai, desimal = 1)` → `"116,8 km"`
- `formatPersen(nilai, desimal = 1)` → `"90,0%"`
- `formatAngka(nilai, desimal = 0)` → angka terformat tanpa satuan

### 6.2 Header CSV & Excel (`apps/api/app/services/exports.py`)

CSV menggunakan encoding `UTF-8 BOM` (`\ufeff`), akhiran baris `\r\n`, desimal titik (mesin), dan tanpa pemisah ribuan:

- **Provinsi (`PROVINCE_CSV_HEADERS`):** `tahun`, `kode_bps`, `kode_kemendagri`, `provinsi`, `pulau`, `lat`, `lng`, `penduduk_jiwa`, `konsumsi_kg_kapita_tahun`, `produksi_padi_ton_gkg`, `produksi_beras_ton`, `kebutuhan_beras_ton`, `rice_balance_ton`, `rasio_swasembada`, `status`
- **Rekomendasi (`RECOMMENDATION_CSV_HEADERS`):** `urutan`, `dari_kode`, `dari`, `ke_kode`, `ke`, `ton`, `jarak_km`
- **Nama sheet Excel (`.xlsx`):** tepat 3 sheet bernama `Provinsi`, `Rekomendasi`, `Metadata`.

---

## 7. Aksi Audit Log & Kode Error API

- **9 Aksi Audit Log Kanonik (`AUDIT_ACTIONS`):** `upload`, `edit_provinsi`, `recompute`, `publish`, `rollback`, `duplicate`, `hapus_draft`, `edit_konten`, `edit_sumber`.
- **Kode Error API (`AppError`):** `INVALID_PARAMS` (400), `UNAUTHORIZED` (401), `FORBIDDEN` (403), `NOT_FOUND` (404), `NO_PUBLISHED_VERSION` (404), `VERSION_NOT_EDITABLE` (409), `LAYER_UNAVAILABLE` (409), `FILE_TOO_LARGE` (413), `VALIDATION_FAILED` (422), `AI_UPSTREAM_ERROR` (502), `AI_UNAVAILABLE` (503), `STORAGE_UNAVAILABLE` (503).
