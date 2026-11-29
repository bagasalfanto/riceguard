---
scope: redesign/screen-tren
canonical-for: ["blueprint layar /tren", "tren historis dan perbandingan antar tahun"]
sources: ["apps/web/src/features/trends/TrenPage.tsx", "apps/web/src/features/trends/trendsData.ts", "apps/web/src/components/charts/TrendLineChart.tsx", "docs/api/endpoints-public.md", "docs/KAMUS_KOSAKATA.md"]
last-verified: 2026-11-29
---

# Blueprint Layar: Tren Historis (`/tren`)

> Spesifikasi desain ulang halaman **Tren Historis** (`TrenPage`) pada `AppShellLayout`. Rujukan kontrak API: [endpoints-public.md](../api/endpoints-public.md); rujukan kosakata: [KAMUS_KOSAKATA.md](../KAMUS_KOSAKATA.md).

## 1. Tujuan, Pengguna & Mode

- **Pengguna utama:** analis ketahanan pangan, jurnalis data, dan pemangku kebijakan yang memantau lintasan produksi, kebutuhan, **Neraca Beras**, dan rasio swasembada lintas beberapa tahun `Dipublikasikan`.
- **Pertanyaan yang dijawab:** Bagaimana arah pergerakan nasional dari tahun ke tahun, bagaimana perbandingan lintasan hingga 5 provinsi sekaligus, bagaimana peta sebaran status bergeser tiap tahun, dan provinsi mana yang mengalami perubahan status maupun selisih terbesar antara `Tahun A` dan `Tahun B`?
- **Mode interaksi:** **Explore + Compare Multi-Tahun** dengan mekanisme **gating keras `< 2` tahun**: bila jumlah tahun `Dipublikasikan` kurang dari dua (`butuh_minimal_2_tahun === true`), menu disembunyikan di navigasi dan akses langsung `/tren` menampilkan layar gating informatif tanpa grafik palsu.
- **Batasan wajib:** `LimitationBanner` aktif di puncak halaman; garis grafik memakai `connectNulls={false}` agar data provinsi yang absen pada tahun tertentu tampil terputus secara jujur.

## 2. Bayangan Hasil Visual

1. **Shell & Kondisi Gating (`< 2` tahun):** Dalam `AppShellLayout`, bila hanya ada 0–1 tahun `Dipublikasikan`, halaman menampilkan `LimitationBanner` diikuti kartu tengah `EmptyState` bernuansa editorial tenang: ikon kalender `CalendarClock`, judul **Butuh minimal 2 tahun data**, keterangan API (`alasan`, jumlah tahun terpublikasi), dua tombol navigasi balik (`Kembali ke Dasbor` dan `Buka Peta Beras`), serta kartu panduan **Cara Mengaktifkan Tren Multi-Tahun**.
2. **Blok 1 — Grafik Tren Nasional (Saat `>= 2` tahun):** Tajuk `Manrope` **Tren Historis** dengan rentang tahun (`{tahun_awal} – {tahun_akhir}`) dan lencana `{n} tahun terpublikasi`. Kartu pertama menampilkan pemilih 4 metrik sebagai pil editorial (`Produksi Beras`, `Kebutuhan Beras`, `Neraca Beras`, `Rasio Swasembada`) dengan tombol aktif berlatar `--accent-lime` + teks gelap `--accent-lime-foreground`. Deret nilai ringkas per tahun tampil di bawah pemilih, lalu `TrendLineChart` setinggi `320px` bergaris `--primary` beserta garis acuan `y = 0` (untuk `balance`) atau `y = 0,9` (untuk `rasio`).
3. **Blok 2 — Perbandingan Tren Regional (Maks. 5 Provinsi):** Kartu terbagi dua kolom (`lg:grid-cols-[18rem_1fr]`): panel kiri berisi kotak pencarian provinsi, batas pengingat `"Maksimal 5 provinsi tercapai"`, dan daftar centang 38 provinsi (yang dipilih ditandai titik warna garis masing-masing); panel kanan merender `TrendLineChart` multi-garis (5 warna kontras tinggi ramah mode terang & `.dark`) beserta pil chip provinsi terpilih dengan tombol hapus satuan dan `Hapus semua`.
4. **Blok 3 — Peta Historis (Snapshot Tahunan):** Kartu berisi bilah kendali tahun (`<` tahun sebelumnya, `Slider` linimasa beraksen `--primary`/`--accent-lime`, `>` tahun berikutnya, serta pil tahun cepat), diikuti `BaseMap` (`esri-light` bawaan, tinggi `420px`) + `ProvinceLayer` status + `MapLegend` pola, dan bilah ringkasan provinsi terpilih di bawah peta dengan tautan `Detail provinsi`.
5. **Blok 4 — Perbandingan Antar Tahun (`Tahun A → Tahun B`):** Pemilih `Tahun A` dan `Tahun B` di header kartu (`tahun_a < tahun_b`), 4 kartu KPI delta nasional (`Produksi Nasional`, `Kebutuhan Nasional`, `Neraca Beras`, `Status Provinsi` format `Surplus / Seimbang / Defisit`), kotak kartu **Perubahan Status** (`StatusBadge A → StatusBadge B`), kotak pencarian + toggle `Hanya status berubah ({n})`, dan tabel 10 kolom yang dapat diurutkan pada 9 kolom metrik/delta.

## 3. Wireframe Tata Letak (Desktop & Mobile)

### Desktop (`1280px` — Mode Aktif `>= 2` Tahun)

```text
+----------------+----------------------------------------------------------------------+
| Sidebar 256px  | [AppUtilityBar: YearSelect | Rentang 2024-2025 | Tema | Unduh Lap.] |
| ...            +----------------------------------------------------------------------+
| - Rekomendasi  | [!] Neraca Beras = produksi - konsumsi, bukan stok. Baca batasan ->  |
| > Tren Hist.*  +----------------------------------------------------------------------+
| - Data & Met.  | Tren Historis (2024 - 2025)                    [2 tahun terpublikasi]|
|                +----------------------------------------------------------------------+
|                | Tren Nasional - Produksi Beras  [Produksi*][Kebutuhan][Neraca][Rasio]|
|                | [2024: 33,8 jt ton] [2025: 34,7 jt ton]                              |
|                | [                TrendLineChart (320px, Recharts)                  ] |
|                +----------------------------------------------------------------------+
|                | Perbandingan Tren Regional                              [3/5 prov.]  |
|                | [Cari + Checkbox 38 Prov] | [Chip Provinsi + TrendLineChart 5 garis] |
|                +----------------------------------------------------------------------+
|                | Peta Historis (Snapshot Tahunan)             [Snapshot Tahun 2025]   |
|                | [<] [>][======o======] [2024] [2025*]                                |
|                | [        BaseMap esri-light + MapLegend pola (420px)               ] |
|                +----------------------------------------------------------------------+
|                | Perbandingan Antar Tahun        Tahun A: [2024 v] -> Tahun B: [2025v]|
|                | [Delta Prod] [Delta Keb] [Delta Neraca] [Status: S / Seimb / D]      |
|                | [Kartu Perubahan Status A -> B]                                      |
|                | [Cari tabel] [Hanya status berubah (n)]  ->  [Tabel 10 kolom sort]   |
+----------------+----------------------------------------------------------------------+
```

### Mobile (`375px` — Termasuk Gating `< 2` Tahun)

```text
Mode Gating (< 2 tahun):              Mode Aktif (>= 2 tahun):
+-----------------------------------+ +-----------------------------------+
| [=] RiceGuard    [Unduh Laporan]  | | [=] RiceGuard  [2025 v]  [Unduh]  |
+-----------------------------------+ +-----------------------------------+
| [!] Neraca bukan stok. Batasan -> | | Tren Historis                     |
+-----------------------------------+ | [Produksi*][Kebutuhan][Neraca]... |
|       (ikon Kalender)             | | [TrendLineChart Nasional]         |
|  Butuh minimal 2 tahun data       | | [Pemilih Provinsi] -> [Grafik 5x] |
|  Saat ini terdapat 1 tahun...     | | [Slider Tahun] -> [Peta 360px]    |
|  [Kembali ke Dasbor] [Peta Beras] | | [Tahun A v] -> [Tahun B v]        |
+-----------------------------------+ | [4 Kartu Delta] + [Tabel gulir-X] |
                                      +-----------------------------------+
```

## 4. Anatomi Komponen & Pemetaan Token

| Komponen | Peran | Token Utama |
|---|---|---|
| `EmptyState` (Gating) | Layar `< 2` tahun terstruktur | `--card`, `--muted`, `--primary` |
| Pil Metrik & Pil Tahun | Pemilih `metric` & `tahun_peta` | Aktif `--accent-lime` + `--accent-lime-foreground`; nonaktif `--border` |
| `TrendLineChart` (×2) | Grafik garis Recharts `320px` + `ReferenceLine` | `--primary`, `--status-balanced`, `--popover`, `TREND_LINE_COLORS` |
| Panel Pemilih Multi-Provinsi | Pencarian & maks. 5 checkbox + chip warna | `--muted`, `--primary` (`/10`), `--status-balanced` (peringatan batas 5) |
| `HistoricalMapSnapshot` | Slider linimasa + `BaseMap` (`esri-light`) + `MapLegend` | `--card`, `--primary`, `--status-surplus`, `--status-balanced`, `--status-defisit` |
| Kartu Delta & `StatusBadge` | 4 KPI perbandingan + kartu pindah status | `--card`, `--status-surplus-fg`, `--status-balanced-fg`, `--status-defisit-fg` |
| `Table` Perbandingan 10 Kolom | Tabel sortable (`SortHeadButton` + `DeltaPill`) | `--card`, `--border`, `--primary` |

## 5. Kosakata & Copy Bahasa Indonesia Baku

- **Judul halaman (`<h1>`):** `Tren Historis` (menggantikan `Historical Trends`).
- **Judul blok:** `Tren Nasional — {Metrik}`, `Perbandingan Tren Regional` (menggantikan `Regional Trend Comparison`), `Peta Historis (Snapshot Tahunan)`, `Perbandingan Antar Tahun` (menggantikan `Year-to-Year Comparison`).
- **Label metrik:** `Produksi Beras`, `Kebutuhan Beras`, `Neraca Beras` (menggantikan `Rice Balance`), `Rasio Swasembada`.
- **Status provinsi:** `Surplus`, `Seimbang` (menggantikan `Balanced`), `Defisit` beserta ikon `ArrowUpRight` / `Minus` / `ArrowDownRight` dan format delta bertanda (`+` / `−` / `pp`).
- **Pesan gating & tombol:** `Butuh minimal 2 tahun data`, `Kembali ke Dasbor`, `Buka Peta Beras`, `Pilih 3 provinsi contoh`, `Hanya status berubah ({n})`.

## 6. Interaksi, State & Aksesibilitas

1. **Sinkronisasi Parameter URL:** `?metric=produksi|kebutuhan|balance|rasio`, `?kode_bps=32,31,...` (maks. 5), `?tahun_peta=YYYY`, `?tahun_a=YYYY`, `?tahun_b=YYYY` (`tahun_a < tahun_b` dijaga otomatis pada dropdown).
2. **Loading Skeleton:** Saat `metaYearsQuery` atau `nationalTrendsQuery` memuat, tampil 2 `Skeleton` `h-80`; `regionalTrendsQuery` menampilkan `Skeleton` `h-80`; `HistoricalMapSnapshot` menampilkan `Skeleton` `h-[420px]`; `compareQuery` menampilkan 4 `Skeleton` `h-24` + `Skeleton` `h-64`.
3. **Empty & Gating State:** `isInsufficientYears` merender `EmptyState` jujur tanpa grafik. Jika 0 provinsi dipilih pada perbandingan regional, tampil kotak ajakan dengan tombol `Pilih 3 provinsi contoh`. Jika pencarian tabel perbandingan nihil, tampil `"Tidak ada provinsi yang sesuai filter pencarian."`.
4. **Error State:** `metaYearsQuery.error`, `nationalTrendsQuery.error`, `regionalTrendsQuery.error`, `mapError`, dan `compareError` masing-masing menampilkan `Alert` destruktif berisi `formatApiErrorDetail()` dan tombol `Coba lagi` (ditambah `Reset pilihan` / `Reset tahun` bila relevan).
5. **Responsif & Aksesibilitas:** Pada `375px`, panel pemilih provinsi menumpuk di atas grafik dan tabel perbandingan memakai kontainer gulir horizontal. Semua grafik dibungkus `<figure role="group" aria-label={...}>` (`ChartContainer`), tombol metrik memakai `aria-pressed`, dan delta nilai memakai ikon arah + tanda eksplisit selain warna.

## 7. Kontrak Data, API & Berkas Tersentuh

- **Endpoint utama:**
  - `GET /api/v1/meta/years` → `MetaYears` (`jumlah_tahun`, `butuh_minimal_2_tahun`, `tahun[]`, `tahun_terbaru`).
  - `GET /api/v1/trends?metric=&kode_bps=` → `TrendsResponse` (`butuh_minimal_2_tahun`, `alasan`, `tahun_tersedia[]`, `deret[]`, `provinsi_meta[]`).
  - `GET /api/v1/compare?tahun_a=&tahun_b=` → `CompareResponse` (`tahun_a`, `tahun_b`, `butuh_minimal_2_tahun`, `nasional`, `items[]`, `status_berubah[]`).
  - `GET /api/v1/provinces?tahun=&sort=provinsi&order=asc&limit=100` & `GET /api/v1/map/layers?layer=status&tahun=`.
- **Berkas implementasi target (tahap kode nanti):**
  - `apps/web/src/features/trends/TrenPage.tsx`
  - `apps/web/src/features/trends/trendsData.ts`
  - `apps/web/src/components/charts/TrendLineChart.tsx`
