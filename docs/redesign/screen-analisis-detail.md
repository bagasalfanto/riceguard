---
scope: redesign/screen-analisis-detail
canonical-for: ["blueprint halaman detail provinsi /analisis/:kode", "rumus terisi & pengukur rasio FAO", "rekomendasi terkait & peta mini lokasi"]
sources: ["apps/web/src/features/analysis/AnalisisDetailView.tsx", "apps/web/src/features/analysis/CitizenOverviewCard.tsx", "apps/web/src/features/analysis/HetPriceCheckerCard.tsx", "apps/web/src/features/analysis/analysisData.ts", "apps/web/public/data/metrics-2025.json", "docs/api/endpoints-public.md", "docs/KAMUS_KOSAKATA.md"]
last-verified: 2026-11-29
---

# Blueprint Layar: Detail Analisis Provinsi (`/analisis/:kode`)

> Spesifikasi desain ulang untuk `AnalisisDetailView` pada path `/analisis/:kode`. Merujuk pada [token desain](./01-design-tokens.md), [kosakata baku](./02-bahasa-kosakata.md), dan [shell analitik](./03-shell-navigasi-peta.md).

## 1. Tujuan, Pengguna & Mode

- **Pengguna sasaran:** analis data daerah, pemeriksa metodologi, akademisi, dan pengambil kebijakan yang ingin memverifikasi bagaimana angka kebutuhan, `Neraca Beras`, rasio swasembada, dan pasangan alokasi satu provinsi dihitung.
- **Mode interaksi:** **Editorial-Explore + Traceability** di dalam `AppShellLayout` — menggabungkan transparansi rumus terisi langkah demi langkah dengan konteks geografis dan histori tahunan.
- **Tujuan utama:**
  1. Menampilkan ringkasan status provinsi, nilai `Neraca Beras`, pengukur visual rasio swasembada terhadap ambang batas FAO 1999 (`0,90`–`1,00`), dan ringkasan naratif otomatis.
  2. Menyajikan kartu **Provinsiku, Versi Sederhana** (`CitizenOverviewCard`) dan **Cek Harga Wajar** (`HetPriceCheckerCard` dengan anchor `#cek-harga`) untuk warga di bagian atas sebelum metrik teknis.
  3. Membedah asal angka lewat 4 kartu analisis (Produksi, Konsumsi, Rumus Kebutuhan, Rumus Neraca Beras) lengkap dengan tooltip glosarium dari `metrics-2025.json`.
  4. Menunjukkan lokasi spasial via peta mini interaktif, daftar rekomendasi alokasi terkait (`rekomendasi_terkait`), dan grafik perbandingan historis bila tersedia `>= 2` tahun `published`.

## 2. Bayangan Hasil Visual

Membuka `/analisis/32` (Jawa Barat), pengguna melihat tautan kembali `← Daftar 38 Provinsi` di kiri atas dan tombol `Buka di Peta Beras` di kanan atas. Di bawahnya berdiri **Kartu Ringkasan Provinsi** berlatar putih hangat bersih: metadata atas menampilkan `Kode BPS 32` dalam font mono (`JetBrains Mono`), pulau (`Jawa`), dan versi data (`Tahun 2025 (v1)`). Nama provinsi tampil besar dengan `Manrope`, berseberangan dengan lencana status berikon (`↗ Surplus`) dan angka `Neraca Beras` berukuran hero (`tabular-nums`).

Bagian bawah kartu ringkasan memuat **Pengukur Rasio Swasembada** (skala visual `0%–200%`): batang kemajuan hijau hutan berhenti sesuai rasio, dengan dua garis penanda vertikal berlabel `0,90` (pada `45%` lebar) dan `1,00` (pada `50%` lebar) untuk menjelaskan kriteria FAO 1999 secara visual. Tepat di bawah pengukur terdapat kotak narasi ringkas berlatar `--muted/35` yang merangkai angka produksi, kebutuhan, dan status provinsi dalam satu paragraf Bahasa Indonesia baku.

Di tengah halaman tersusun grid `2 + 1` kolom (`lg:grid-cols-3`): sisi kiri (`2` kolom) berisi kisi `2×2` kartu analitik (`Analisis Produksi`, `Analisis Konsumsi`, `Perhitungan Kebutuhan Beras`, `Perhitungan Neraca Beras`). Masing-masing kartu memiliki tombol ikon info `(i)` di pojok kanan judul yang membuka tooltip definisi & sumber resmi BPS/Bapanas. Kartu rumus menampilkan persamaan simbolik dan blok kotak monospace (`JetBrains Mono`) berisi angka terisi langsung dari `detail.perhitungan[]`. Sisi kanan (`1` kolom) menampung kartu `Lokasi Provinsi` dengan `BaseMap` (`esri-light`) yang otomatis terfokus ke koordinat provinsi (`zoom: 6.2`) dan bisa diklik untuk berpindah ke provinsi tetangga.

Di bawah grid berdiri kartu `Rekomendasi Terkait` (pemasok atau penerima, atau penjelasan resmi mengapa provinsi `Seimbang` tidak masuk alokasi), dan — bila `detail.riwayat.length >= 2` — kartu `Perbandingan Historis` berupa grafik batang produksi vs kebutuhan antar tahun `published`.

## 3. Wireframe Tata Letak (Desktop & Mobile)

### Desktop (`1280px`)

```text
+---------------+-------------------------------------------------------------------+
| [AppShell]    | [Data 2025]                                               [Tema]  |
|  RiceGuard    +-------------------------------------------------------------------+
|               |  [<- Daftar 38 Provinsi]                 [Peta: Buka di Peta]     |
| > Analisis    |  +--------------------------------------------------------------+ |
|   Wilayah     |  | Kode BPS 32 · Jawa · Tahun 2025 (v1)          [↗ Surplus]    | |
|               |  | H1: Jawa Barat                              +1.930.163 ton   | |
|               |  |--------------------------------------------------------------| |
|               |  | Rasio Swasembada: 141,0% (1,4102)   Ambang FAO: 0,90 - 1,00  | |
|               |  | [======================|===|=============================]   | |
|               |  |                        0,90 1,00                             | |
|               |  | [Narasi ringkasan otomatis dari template_ringkasan]          | |
|               |  +--------------------------------------------------------------+ |
|               |                                                                   |
|               |  +----------------------+ +----------------------+ +------------+ |
|               |  | Analisis Produksi (i)| | Analisis Konsumsi (i)| | Lokasi     | |
|               |  | Beras: ... ton       | | Penduduk: ... jiwa   | | Provinsi   | |
|               |  | Padi GKG: ... ton    | | Konsumsi: ... kg/thn | | [BaseMap   | |
|               |  +----------------------+ +----------------------+ |  esri-light| |
|               |  +----------------------+ +----------------------+ |  zoom 6.2] | |
|               |  | Hitung Kebutuhan (i) | | Hitung Neraca (i)    | |            | |
|               |  | [mono: P x C / 1000] | | [mono: Prod - Keb]   | |            | |
|               |  +----------------------+ +----------------------+ +------------+ |
|               |                                                                   |
|               |  +-[Rekomendasi Penerima / Pemasok / Keterlibatan]--------------+ |
|               |  | # | Tujuan/Pemasok + explanation | Alokasi | Jarak | % | Konek| |
|               |  +--------------------------------------------------------------+ |
|               |  +-[Perbandingan Historis (jika riwayat.length >= 2)]-----------+ |
+---------------+-------------------------------------------------------------------+
```

### Mobile (`375px`)

```text
+---------------------------------------+
| [=] RiceGuard    [2025] [Lap.] [Tema] |
+---------------------------------------+
| [<- Daftar 38 Prov]   [Buka di Peta]  |
| +-----------------------------------+ |
| | BPS 32 · Jawa · Tahun 2025 (v1)   | |
| | H1: Jawa Barat · [↗ Surplus]      | |
| | +1.930.163 ton                    | |
| | [Gauge Rasio 0,90 | 1,00]         | |
| | [Narasi ringkasan]                | |
| +-----------------------------------+ |
| | Analisis Produksi                 | |
| +-----------------------------------+ |
| | Analisis Konsumsi                 | |
| +-----------------------------------+ |
| | Perhitungan Kebutuhan Beras       | |
| +-----------------------------------+ |
| | Perhitungan Neraca Beras          | |
| +-----------------------------------+ |
| | Lokasi Provinsi (BaseMap 270px)   | |
| +-----------------------------------+ |
| | Rekomendasi Terkait (scroll-x)    | |
| +-----------------------------------+ |
+---------------------------------------+
```

## 4. Anatomi Komponen & Pemetaan Token

| Komponen | Perilaku & Struktur | Pemetaan Token |
|---|---|---|
| Kartu Header & Gauge Rasio | `Progress` (`(rasio_swasembada / 2) * 100`, clamp `0–100%`) + penanda absolut `left: 45%` (`0,90`) & `50%` (`1,00`) | `--card`; batang `--primary`; penanda `0,90` `--status-balanced`, `1,00` `--status-surplus` |
| `MetricInfo` Tooltip | Tombol ikon `(i)` memuat `penjelasan` dan `sumber` dari `/data/metrics-2025.json` | `--popover`, `--border`, fokus `--ring` |
| 4 Kartu Rumus & Metrik | Blok formula memakai `detail.perhitungan` (`langkah === "kebutuhan"` / `"balance"` / `"klasifikasi"`) | Kotak rumus `bg-muted/40 font-mono`; nilai presisi `tabular-nums` |
| `Lokasi Provinsi` (`BaseMap`) | `basemap="esri-light"`, `zoom: 6.2`, klik poligon lain memanggil `navigate(/analisis/${kodeBaru})` | `height: 270px`, highlight poligon `--ring` |
| Tabel `rekomendasi_terkait` | Menampilkan daftar pemasok/penerima, `explanation`, `ton`, `jarak_km`, `persen_kebutuhan_penerima`, `satu_pulau` | Badge `Satu pulau` / `Lintas pulau`; tautan provinsi ke `/analisis/${targetCode}` |
| `Perbandingan Historis` | Render kondisional hanya bila `detail.riwayat.length >= 2`; Recharts `BarChart` (`height: 280`) | `Produksi` `--status-surplus`, `Kebutuhan` `--status-defisit` |

## 5. Kosakata & Copy Bahasa Indonesia Baku

| Elemen | Salinan Baku | Catatan / Larangan |
|---|---|---|
| Aksi Atas | `Daftar 38 Provinsi`, `Buka di Peta Beras` | — |
| 4 Judul Kartu Analisis | `Analisis Produksi`, `Analisis Konsumsi`, `Perhitungan Kebutuhan Beras`, `Perhitungan Neraca Beras` | Menggantikan judul berbahasa Inggris (`Production Analysis`, dll.) |
| Label Metrik & Status | `Neraca Beras`, `Surplus`, `Seimbang`, `Defisit` | Menggantikan istilah berbahasa Inggris; **dilarang** `stok` |
| Header Tabel Terkait | `Rekomendasi Penerima dari Provinsi Ini` / `Rekomendasi Pemasok untuk Provinsi Ini` / `Keterlibatan Pencocokan Distribusi` | Kolom: `#`, `Tujuan (Defisit)`/`Pemasok (Surplus)`, `Alokasi`, `Jarak Garis Lurus`, `% Kebutuhan Penerima`, `Koneksi` — sesuai [kosakata baku](./02-bahasa-kosakata.md) |
| Status `Seimbang` Kosong | `Provinsi kategori seimbang (rasio 0,90–1,00) tidak ikut pencocokan distribusi.` | Menjelaskan aturan FAO 1999 |
| Halaman 404 | `Provinsi tidak ditemukan (404)` — `Kode provinsi {kode} tidak terdaftar pada dataset tahun {tahun}.` + `Kembali ke Analisis Wilayah` | — |

## 6. Interaksi, State & Aksesibilitas

- **Loading Skeleton:** menampilkan skeleton tombol kembali (`h-8 w-52`), kartu ringkasan (`h-36`), dan dua blok analitik (`h-56`). Peta mini menampilkan `Skeleton h-[270px]` sampai GeoJSON siap.
- **Empty / 404 / Conditional State:**
  - `404 NOT_FOUND`: kartu ramah dengan kode `JetBrains Mono` dan tombol kembali ke `/analisis`.
  - Provinsi `Seimbang` atau tanpa alokasi: kotak informasi tenang menggantikan tabel kosong.
  - `detail.riwayat.length < 2`: seksi `Perbandingan Historis` disembunyikan sepenuhnya.
- **Error State:** error selain `404` menampilkan `Alert` destruktif `Gagal memuat analisis provinsi` + tombol `Coba lagi` (`detailQuery.refetch()`).
- **Responsif (`375px` / `768px` / `1280px`):** `375px` menumpuk seluruh kartu `1` kolom dan mengizinkan scroll horizontal pada tabel `rekomendasi_terkait`; `768px` menata `2×2` kartu analitik; `1280px` mendudukkan peta mini di kolom ketiga di samping blok `2×2`.
- **Keyboard & Redundansi Non-Warna:** tombol `(i)` `MetricInfo` dapat difokuskan via Tab dan memiliki `aria-label="Penjelasan {item.label}"`; badge status menyertakan ikon + label; nilai `Neraca Beras` disertai tanda `+`/`−`.

## 7. Kontrak Data, API & Berkas Tersentuh

| Sumber / Berkas | Kontrak / Perubahan |
|---|---|
| `GET /api/v1/provinces/{kode_bps}?tahun=` | `ProvinceDetailResponse`: seluruh kolom `ProvinceItem`, `version`, `perhitungan[]`, `rekomendasi_terkait[]`, `catatan?`, `riwayat[]` |
| `GET /data/metrics-2025.json` | Kamus glosarium `metrik[]` & `template_ringkasan` untuk narasi dan tooltip |
| `GET /api/v1/provinces?tahun=&limit=100` & GeoJSON | Data `ProvinceLayer` pada peta mini lokasi |
| `apps/web/src/features/analysis/AnalisisDetailView.tsx` | Pembaruan label Bahasa Indonesia baku (`Analisis Produksi`, `Neraca Beras`, `Seimbang`), `basemap="esri-light"` |
| `apps/web/src/features/analysis/analysisData.ts` | Tetap menggunakan `useProvinceDetail` (tanpa retry pada `404`) & `useMetricsDictionary` |
