---
scope: redesign/screen-rekomendasi
canonical-for: ["blueprint layar /rekomendasi", "tab rekomendasi resmi"]
sources: ["apps/web/src/features/recommendations/RekomendasiPage.tsx", "apps/web/src/features/recommendations/OfficialRecommendationsTab.tsx", "apps/web/src/features/recommendations/AllocationExplorer.tsx", "apps/web/src/features/recommendations/recommendationsData.ts", "docs/api/endpoints-public.md", "docs/KAMUS_KOSAKATA.md"]
last-verified: 2026-11-29
---

# Blueprint Layar: Rekomendasi Resmi (`/rekomendasi`)

> Spesifikasi desain ulang tab **Rekomendasi Resmi** (`OfficialRecommendationsTab`) di dalam `RekomendasiPage` pada `AppShellLayout`. Rujukan kontrak API: [endpoints-public.md](../api/endpoints-public.md); rujukan kosakata: [KAMUS_KOSAKATA.md](../KAMUS_KOSAKATA.md).

## 1. Tujuan, Pengguna & Mode

- **Pengguna utama:** perencana kebijakan pangan, analis Bapanas/Dinas Pertanian, dan peneliti yang menelaah pasangan alokasi potensial dari provinsi **Surplus** ke provinsi **Defisit** pada versi `Dipublikasikan`.
- **Pertanyaan yang dijawab:** Provinsi mana saja yang direkomendasikan menyuplai ke mana, berapa volume ton, berapa **jarak garis lurus** antar-centroid, berapa persen kebutuhan penerima yang tertutup, dan mengapa pasangan itu dipilih oleh algoritma *greedy v1*?
- **Mode interaksi:** **Explore + Compare ringan** — ruang kerja analitik editorial dengan filter pemasok/penerima tersinkron URL (`?dari=`, `?ke=`), peta alur alokasi interaktif, tabel deterministik, serta laci penjelasan (*drawer*) tanpa keluar halaman.
- **Batasan wajib:** selalu menampilkan `LimitationBanner` di atas kanvas kerja serta alert penjelas bahwa pasangan bersifat potensial tahunan, bukan jadwal pengiriman atau kapasitas angkut riil.

## 2. Bayangan Hasil Visual

1. **Pita Shell & Batasan:** Di sebelah kiri berdiri sidebar `AppShellLayout` (`256px`, bisa diciutkan ke `72px`) berlatar hangat mineral (`--sidebar`) dengan menu `Rekomendasi` aktif dalam pil hijau limau terkontrol (`--accent-lime`) dan teks gelap kontras tinggi (`--accent-lime-foreground`). Di puncak area utama, `AppUtilityBar` setinggi `56px` menampilkan `YearSelect`, lencana `Dipublikasikan · Tahun {tahun} · v{version_no}`, serta tombol tema terang/gelap. Tepat di bawahnya menempel `LimitationBanner` satu baris bernuansa ambar lembut dengan tautan ke `/data#batasan`.
2. **Tajuk Editorial & Navigasi Tab:** Judul `Manrope` `28px` (`font-semibold tracking-tight`) berbunyi **Rekomendasi Distribusi & Simulasi**, diikuti subjudul ringkas dan dua lencana konteks (`Tahun {tahun} · v{version_no}` dan `Bukan rencana logistik`). Di bawah tajuk terdapat segmen tab bergaya pil editorial: **Rekomendasi Resmi** (aktif dengan sorotan `--accent-lime` + teks `--accent-lime-foreground`) dan **Simulasi Skenario** (`/rekomendasi/simulasi`).
3. **Bilah Filter & Aksi Ekspor:** Kartu tipis (`--card`, border `--border`) menampung dua pemilih sejajar (`Pemasok` dan `Penerima`), tombol `Reset filter` (muncul hanya saat `?dari=` atau `?ke=` aktif), serta di sisi kanan dua tombol aksi: `Unduh CSV` (`outline`) dan `Laporan Lengkap` menuju `/laporan?tahun={tahun}`.
4. **Banner Penjelas & Strip 4 KPI:** Alert beraksen hijau hutan (`--primary`) menjelaskan dasar jarak garis lurus & neraca tahunan. Di bawahnya membentang grid 4 kartu KPI simetris memakai `Public Sans` `tabular-nums`: **Total Dialokasikan** (aksen `--status-surplus` + catatan `total_ton_km`), **Defisit Tertutup** (`persen_defisit_tertutup`), **Jumlah Pasangan** (`{n} alur` + rincian `satu pulau` vs `lintas pulau`), dan **Rata-rata Jarak Tertimbang** (`km`).
5. **Peta Alur Alokasi & Tabel Terpadu:** Kartu peta kanvas terang (`esri-light` sebagai basemap bawaan, tetap mendukung `satellite`/`esri-dark`/`osm`/`minimal`) menampilkan poligon 38 provinsi berstatus `Surplus`/`Seimbang`/`Defisit` plus garis lengkung Bezier `FlowLines` berpanah dan titik halo pemasok–penerima, lengkap dengan `MapLegend` pola (`solid`, `garis`, `titik`). Di bawah peta tersaji tabel penuh **Daftar Rekomendasi Resmi**; mengeklik baris tabel atau garis peta menyorot keduanya sekaligus, memfokuskan kamera peta, dan membuka `Sheet` kanan berisi detail pemasok–penerima, metrik kontribusi, teks `explanation`, dan tautan silang ke `/analisis/{kode}`.

## 3. Wireframe Tata Letak (Desktop & Mobile)

### Desktop (`1280px`)

```text
+----------------+----------------------------------------------------------------------+
| Sidebar 256px  | [AppUtilityBar: YearSelect | Tahun 2025 v1 | Tema | Unduh Laporan] |
| RiceGuard      +----------------------------------------------------------------------+
| - Beranda      | [!] Neraca Beras = produksi - konsumsi, bukan stok. Baca batasan ->  |
| - Dasbor       +----------------------------------------------------------------------+
| - Peta Beras   | Rekomendasi Distribusi & Simulasi        [Tahun 2025 · v1] [Non-log] |
| - Analisis     | [ (Rekomendasi Resmi*) | Simulasi Skenario ]                         |
| - Distribusi   +----------------------------------------------------------------------+
| > Rekomendasi* | Pemasok: [Semua v]  Penerima: [Semua v] [Reset] | [Unduh CSV][Laporan]|
| - Tren         +----------------------------------------------------------------------+
| - Data         | (i) Rekomendasi potensial berbasis data tahunan, bukan logistik      |
| - Prediksi AI  +------------------+------------------+---------------+----------------+
|                | Total Dialokasi  | Defisit Tertutup | Jml Pasangan  | Jarak Tertimb. |
|                | 1.234.567 ton    | 100,0%           | 24 alur       | 412,5 km       |
|                +------------------+------------------+---------------+----------------+
|                | Peta Alur Alokasi Resmi (2025)                           [24 alur]   |
|                | +-----------------------------------------------------+------------+ |
|                | | [Basemap esri-light]  Surplus -> Bezier -> Defisit  | Sheet Detail|
|                | | [Legenda: solid / garis / titik]                    | (saat klik) |
|                | +-----------------------------------------------------+------------+ |
|                | Daftar Rekomendasi Resmi                                 [24 baris]  |
|                | | #1 | Jawa Timur -> DKI Jakarta | 450.000 ton | 665,2 km | [>]    | |
+----------------+----------------------------------------------------------------------+
```

### Mobile (`375px`)

```text
+-----------------------------------+
| [=] RiceGuard  [2025 v]  [Unduh]  |
+-----------------------------------+
| [!] Neraca bukan stok. Batasan -> |
+-----------------------------------+
| Rekomendasi Distribusi & Simulasi |
| [Rekomendasi Resmi* | Simulasi]   |
+-----------------------------------+
| Pemasok:  [Semua pemasok       v] |
| Penerima: [Semua penerima      v] |
| [Unduh CSV]  [Laporan Lengkap]    |
+-----------------------------------+
| [KPI 1: Total Dialokasikan]       |
| [KPI 2: Defisit Tertutup]         |
| [KPI 3: Jumlah Pasangan]          |
| [KPI 4: Rata-rata Jarak]          |
+-----------------------------------+
| Peta Alur Alokasi Resmi (360px)   |
+-----------------------------------+
| Daftar Rekomendasi Resmi (scroll) |
| (Klik baris -> Sheet bawah/kanan) |
+-----------------------------------+
```

## 4. Anatomi Komponen & Pemetaan Token

| Komponen | Lokasi / Peran | Token Utama |
|---|---|---|
| `AppShellLayout` + Sidebar | Shell navigasi publik & `AppUtilityBar` | `--background`, `--sidebar`, `--accent-lime`, `--accent-lime-foreground` |
| `LimitationBanner` | Banner batasan klaim wajib 1 baris | `--muted`, `--border`, `--foreground` |
| `Tabs` (`TabsList`, `TabsTrigger`) | Pemindah `/rekomendasi` ↔ `/rekomendasi/simulasi` | Tab aktif `--accent-lime` + `--accent-lime-foreground` |
| `Card` Bilah Filter & Aksi | Select `Pemasok`, `Penerima`, `Reset filter`, `Unduh CSV`, `Laporan Lengkap` | `--card`, `--border`, `--primary`, `--ring` |
| `Alert` Info Algoritma | Penjelasan jarak garis lurus & versi published | `--primary` (border `/25`, bg `/5`) |
| `KpiCard` (×4) | Ringkasan `AllocationExplorer` | `--card`, `--status-surplus-fg`, `--status-balanced-fg` |
| `BaseMap` + `ProvinceLayer` + `FlowLines` | Peta interaktif (`esri-light` default) + garis alur alokasi | `--status-surplus`, `--status-balanced`, `--status-defisit`, `--hud-bg`, `--hud-border` |
| `Table` Daftar Rekomendasi | 8 kolom alokasi (`tabular-nums`, `JetBrains Mono` pada `kode_bps`) | `--card`, `--border`, `--primary` (`/10` baris terpilih) |
| `Sheet` Detail Alokasi | Panel samping/bawah `explanation` & tautan analisis | `--popover`, `--status-surplus`, `--status-defisit`, `--primary` |

## 5. Kosakata & Copy Bahasa Indonesia Baku

- **Judul halaman (`<h1>`):** `Rekomendasi Distribusi & Simulasi`
- **Label tab:** `Rekomendasi Resmi` dan `Simulasi Skenario` (menggantikan kapitalisasi parsial `Rekomendasi resmi`).
- **Label filter & aksi:** `Pemasok:`, `Semua pemasok`, `Penerima:`, `Semua penerima`, `Reset filter`, `Unduh CSV`, `Laporan Lengkap`.
- **Label KPI & tabel:** `Total Dialokasikan`, `Defisit Tertutup`, `Jumlah Pasangan`, `Rata-rata Jarak Tertimbang`, `Peta Alur Alokasi Resmi ({tahun})`, `Daftar Rekomendasi Resmi`, `Urutan`, `Volume (ton)`, `Jarak Garis Lurus`, `% Kebutuhan Penerima`, `Koneksi` (`Satu pulau` / `Lintas pulau`), `Detail`.
- **Label status provinsi:** `Surplus`, `Seimbang` (bukan `Balanced`), `Defisit`.
- **Larangan kosakata:** nol pemakaian kata terlarang penunjuk jalur logistik; seluruh teks dan tooltip selalu memakai **alur alokasi** dan **jarak garis lurus**, serta **Neraca Beras** (bukan `stok`).

## 6. Interaksi, State & Aksesibilitas

1. **Sinkronisasi URL & Filter:** Mengubah `Pemasok` atau `Penerima` memperbarui `?dari={kode}` dan `?ke={kode}` (`replace: true`) sambil mempertahankan `?tahun=`. `matchingCodes` menyorot provinsi terkait pada `ProvinceLayer`.
2. **Interaksi Peta ↔ Tabel ↔ Sheet:** Mengeklik baris tabel (`onClick` atau `Enter`/`Space` karena `tabIndex={0}`) atau garis `FlowLines` memanggil `handleSelectAllocation`, menandai baris (`aria-selected="true"`), mengarahkan kamera peta ke titik tengah pemasok–penerima (`zoom: 5.5`), dan membuka `Sheet` detail penjelasan.
3. **Loading Skeleton:** Saat `recQuery.isLoading || !ringkasan`, tampil 4 `Skeleton` KPI (`h-24`), `Skeleton` peta (`h-[460px]`), dan `Skeleton` tabel (`h-72`); saat peta memuat GeoJSON/provinsi tampil `Skeleton` `h-[440px]`.
4. **Empty State:** Bila `items.length === 0`, kotak pesan menampilkan `"Tidak ada alur alokasi yang cocok dengan filter pemasok atau penerima ini."` disertai tombol `Reset filter` bila filter aktif, atau `"Belum ada rekomendasi alokasi untuk versi dataset ini."`.
5. **Error State:** `recQuery.error` dan `mapError` masing-masing menampilkan `Alert` (`variant="destructive"`) berisi pesan `ApiError` dan tombol `Coba lagi` yang memanggil `refetch()`.
6. **Responsif & Aksesibilitas:** Breakpoint `375px` (filter menumpuk vertikal, KPI 1 kolom, tabel gulir horizontal), `768px` (KPI 2 kolom), `1280px` (KPI 4 kolom, sidebar penuh). Fokus keyboard memakai `outline: 2px solid var(--ring)`; status tidak pernah bergantung pada warna saja berkat `MapLegend` pola `solid`/`garis`/`titik` dan lencana teks `Satu pulau`/`Lintas pulau`.

## 7. Kontrak Data, API & Berkas Tersentuh

- **Endpoint utama:**
  - `GET /api/v1/recommendations?tahun=&version_id=&dari_kode=&ke_kode=` → `RecommendationsResponse` (`tahun`, `version`, `ringkasan`, `items[]`).
  - `GET /api/v1/provinces?tahun=&version_id=` → `ProvincesResponse` (opsi dropdown pemasok/penerima dan data poligon `ProvinceLayer`).
  - GeoJSON statis `/geo/provinsi-38.min.geojson` (di-cache React Query).
- **Ekspor CSV sisi klien:** `buildRecommendationsCsv(items)` menghasilkan UTF-8 BOM (`\uFEFF`), `\r\n`, dan 7 kolom baku `urutan,dari_kode,dari,ke_kode,ke,ton,jarak_km`.
- **Berkas implementasi target (tahap kode nanti):**
  - `apps/web/src/features/recommendations/RekomendasiPage.tsx`
  - `apps/web/src/features/recommendations/OfficialRecommendationsTab.tsx`
  - `apps/web/src/features/recommendations/AllocationExplorer.tsx`
  - `apps/web/src/features/recommendations/recommendationsData.ts`
