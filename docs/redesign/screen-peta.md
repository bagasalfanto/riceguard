---
scope: redesign/screen-peta
canonical-for: ["blueprint halaman peta beras /peta", "kanvas penuh Leaflet & HUD kaca terang", "mode banding 2 tahun tersinkron"]
sources: ["apps/web/src/features/map/PetaPage.tsx", "apps/web/src/features/map/ProvinceDetailPanel.tsx", "apps/web/src/features/map/mapData.ts", "apps/web/src/components/map/BaseMap.tsx", "apps/web/public/data/het-2025.json", "docs/api/endpoints-public.md", "docs/KAMUS_KOSAKATA.md"]
last-verified: 2026-11-29
---

# Blueprint Layar: Peta Beras Interaktif (`/peta`)

> Spesifikasi desain ulang untuk `PetaPage` dan `ProvinceDetailPanel` pada path `/peta` (termasuk `?compare=1`). Merujuk pada [token desain](./01-design-tokens.md), [kosakata baku](./02-bahasa-kosakata.md), dan [arsitektur peta HUD](./03-shell-navigasi-peta.md).

## 1. Tujuan, Pengguna & Mode

- **Pengguna sasaran:** analis spasial, perencana pangan daerah, jurnalis, dan pengambil keputusan yang ingin membaca pola geografis surplus–defisit 38 provinsi serta membandingkan perubahan antar tahun.
- **Mode interaksi:** **Spatial-Analytical** full-canvas di dalam `AppShellLayout` — memaksimalkan luas peta Nusantara sebagai pusat visual sambil meletakkan kontrol pencarian, layer, dan inspektor di dalam HUD kaca-buram terang.
- **Tujuan utama:**
  1. Menampilkan peta tematik 38 provinsi dengan default basemap terang bersih (`esri-light`) dan 4 layer aktif (`status`, `produksi`, `kebutuhan`, `zona_het`) + layer ter-gating (`kepadatan`).
  2. Menyediakan inspektor cepat (`ProvinceDetailPanel`) per provinsi (`?prov={kode_bps}`) di sisi kanan desktop atau bottom sheet mobile, lengkap dengan acuan **Zona HET (Kepbadan 299/2025)** dan pintasan ke `Cek Harga Wajar`.
  3. Mendukung `Mode Banding Tahun` (`?compare=1&tahun_a=...&tahun_b=...`) dengan sinkronisasi pan & zoom dua arah bila tersedia `>= 2` tahun `published`.

## 2. Bayangan Hasil Visual

Peta tidak lagi terjepit di dalam kartu kotak di bawah panel filter bertingkat. Pada `PetaPage`, bilah samping kiri `AppShellLayout`, bilah utilitas tipis, dan `LimitationBanner` membingkai satu **kanvas Leaflet penuh** (`calc(100vh - 96px)` desktop, `min-h-[560px]`) berbasemap default `esri-light` (abu-abu pucat bersih, kontras tinggi untuk poligon `--status-surplus`, `--status-balanced`, dan `--status-defisit`).

Mengambang di **sudut kiri atas peta** (`top-4 left-4`) adalah kapsul HUD kaca-buram (`--hud-bg`, `backdrop-blur-md`, bayangan halus) berisi: lencana `Peta Beras · 38/38 provinsi`, input pencarian `ProvinceSearch`, dua dropdown ringkas (`Status` & `Pulau`), tombol `Reset filter` bila aktif, serta tombol `Mode Banding Tahun` (hanya muncul bila `butuh_minimal_2_tahun === false`). Di **bawah tengah/kiri peta** mengambang pil kontrol layer (`Status Neraca`, `Produksi Beras`, `Kebutuhan Beras`, `Kepadatan Penduduk` nonaktif bertip alasan), pemilih `Basemap`, dan sakelar `Label Nilai` di samping `MapLegend` yang bisa dilipat. Di **kanan atas** duduk tombol `Seluruh Indonesia` dan di **kanan bawah** kontrol zoom.

Ketika pengguna mengklik satu provinsi (misalnya Jawa Barat), poligon disorot batas tegas `--ring`, kamera terbang halus (`flyTo` `0.85s`), dan kartu HUD mengambang di **sisi kanan** (`w-[360px]`, tinggi maks `calc(100% - 2rem)`) menampilkan `ProvinceDetailPanel`: tajuk provinsi + `kode_bps` mono, blok `Neraca Beras` berwarna status, grid 6 angka metrik, catatan peran potensial (memakai `jarak garis lurus` sesuai kamus baku), dan tombol penuh `Analisis Lengkap`. Pada mode `?compare=1`, kanvas terbagi rapi menjadi dua panel peta berdampingan (`Tahun A` dan `Tahun B`) dengan pan/zoom tersinkronisasi lewat `MapSyncController`.

## 3. Wireframe Tata Letak (Desktop & Mobile)

### Desktop (`1280px`) — Mode Tunggal & Mode `?compare=1`

```text
+---------------+-------------------------------------------------------------------+
| [AppShell]    | [Data 2025]  [Mode Banding Tahun (jika >=2 thn)]          [Tema]  |
|  RiceGuard    +-------------------------------------------------------------------+
|               | [!] Neraca = produksi - estimasi konsumsi, bukan stok aktual. ... |
| > Peta Beras  +-------------------------------------------------------------------+
|               |  +-[HUD Kiri Atas]------------------+       [Seluruh Indonesia]   |
|  Mode         |  | Peta Beras · 38/38 prov          |                             |
|  Tunggal:     |  | [Cari provinsi (Enter)...]       |       +-[HUD Kanan]-------+ |
|               |  | [Status v] [Pulau v] [Reset]     |       | Kode BPS 32·Jawa  | |
|               |  +----------------------------------+       | JAWA BARAT        | |
|               |                                             | [↗ Surplus]       | |
|               |      KANVAS PETA NUSANTARA (esri-light)     | +1.930.163 ton    | |
|               |      38 poligon GeoJSON + centroid label    | [Grid 6 metrik]   | |
|               |                                             | Peran potensial   | |
|               |  +-[Legenda]-+  +-[HUD Pil Bawah]---------+ | [Analisis Lengkap]| |
|               |  | Surplus   |  | (Status)(Prod)(Keb)(Kp*)| +-------------------+ |
|               |  | Seimbang  |  | [Basemap v] [Label]     |            [ + | - ]  |
|               +--+-----------+--+-------------------------+-----------------------+
|                                                                                   |
|  Mode ?compare=1 (ganti kanvas tunggal menjadi 2 kolom sinkron):                  |
|  +-[HUD Filter Bersama: Layer | Cari | Status | Pulau | Basemap | Label]--------+ |
|  +--------------------------------------+ +-------------------------------------+ |
|  | Tahun A [2024 v] [S][Sb][D]          | | Tahun B [2025 v] [S][Sb][D]         | |
|  | BaseMap A (syncView <-> B) + Legenda | | BaseMap B (syncView <-> A) + Legenda| |
|  +--------------------------------------+ +-------------------------------------+ |
```

### Mobile (`375px`)

```text
+---------------------------------------+
| [=] RiceGuard    [2025] [Banding] [T] |
+---------------------------------------+
| [!] Neraca = produksi - konsumsi...   |
+---------------------------------------+
| +-----------------------------------+ |
| | [Cari provinsi...]  [Filter v]    | |  <- HUD ringkas di atas peta
| +-----------------------------------+ |
| |                                   | |
| |  KANVAS PETA (h-[62vh] min 400px) | |
| |  [Legenda (ringkas)]   [+][-][R]  | |
| +-----------------------------------+ |
| | Pil Layer (scroll-x):             | |
| | (Status)(Produksi)(Kebutuhan)     | |
| +-----------------------------------+ |
|  (Klik provinsi -> Bottom Sheet 85vh  |
|   berisi ProvinceDetailPanel)         |
+---------------------------------------+
```

## 4. Anatomi Komponen & Pemetaan Token

| Komponen | Perilaku & Struktur | Pemetaan Token |
|---|---|---|
| `BaseMap` | Leaflet `INDONESIA_BOUNDS` (`[-13,92]`–`[10,144]`), `minZoom: 4`, `maxZoom: 10`, default **`esri-light`** | Kanvas `--muted`; overlay HUD memakai `--hud-bg` (`oklch(0.99 0.004 95 / 0.88)`), `--hud-border`, `backdrop-blur-md` |
| `ProvinceLayer` | `public/geo/provinsi-38.min.geojson`, poligon tak cocok filter redup (`fillOpacity: 0.14`), terpilih `weight: 2.8` | `--status-surplus` / `--status-balanced` / `--status-defisit` (layer `status`), `--seq-1..5` (kuantil), border `--ring` |
| HUD Kiri Atas + `ProvinceSearch` | Combobox ARIA (`ArrowUp`/`ArrowDown`/`Enter`/`Escape`), filter `?status=` & `?pulau=`, badge `matchingCodes.size / 38` | Input `--card`, opsi aktif `--accent-lime` atau `--accent` |
| HUD Pil Layer & `MapLegend` | Radiogroup `Status Neraca`, `Produksi Beras`, `Kebutuhan Beras`, `Kepadatan Penduduk` (disabled + tooltip); legenda `solid`/`garis`/`titik` | Pil layer aktif `--accent-lime` & `--accent-lime-foreground`; swatch pola CSS di `MapLegend` |
| `ProvinceDetailPanel` | Panel mengambang kanan (`lg+`) / `Sheet side="bottom"` (`< 1024px`). Menampilkan cakupan nasional bila `prov` kosong | `--hud-bg` / `--card`; angka `tabular-nums`; `kode_bps` `JetBrains Mono` |
| `CompareMapPanel` (`?compare=1`) | 2 panel berdampingan `Tahun A` & `Tahun B` memakai `MapSyncController` | Badge panel A/B; kontrol bersama; klik poligon memperbarui panel detail untuk tahun panel tersebut |

## 5. Kosakata & Copy Bahasa Indonesia Baku

| Elemen | Salinan Baku | Catatan / Larangan |
|---|---|---|
| Judul & Keterangan | `Peta Interaktif Keseimbangan Beras` — `Peta sebaran surplus, seimbang, dan defisit beras {n} provinsi tahun {tahun}.` | Mode banding: `Perbandingan peta neraca beras tahun {tahunA} dan {tahunB} dengan sinkronisasi zoom & geser.` |
| Opsi Layer | `Status Neraca`, `Produksi Beras`, `Kebutuhan Beras`, `Kepadatan Penduduk` | Tooltip nonaktif: `Data luas wilayah (km²) belum tersedia di dataset` |
| Pilihan Basemap | `Esri Light Gray` (**default**), `Otomatis (Ikut Tema)`, `Esri Dark Gray`, `OpenStreetMap`, `Esri Satelit`, `Canvas Polos` | Mengubah default dari `satellite` ke `esri-light` |
| Status & Metrik | `Surplus`, `Seimbang`, `Defisit`; `Neraca Beras` | **Wajib** `Seimbang` untuk status `balanced`; **dilarang** `stok` |
| Peran Potensial | `...berpotensi menjadi pemasok/penerima terdekat berdasarkan jarak garis lurus.` / `...memenuhi 90–100% kebutuhan (ambang batas seimbang kriteria swasembada FAO 1999).` | Menjaga akurasi metodologi sesuai [kosakata baku](./02-bahasa-kosakata.md) |
| Tombol Aksi | `Seluruh Indonesia`, `Mode Banding Tahun`, `Reset filter`, `Label nilai`, `Analisis Lengkap` | — |

## 6. Interaksi, State & Aksesibilitas

- **Loading Skeleton:** menampilkan `Skeleton` penuh di kanvas peta (`h-[560px] rounded-xl`) + placeholder HUD kanan saat `geoQuery` atau `provincesQuery` memuat; di `?compare=1` tiap panel menampilkan `Skeleton h-[420px]` mandiri.
- **Empty / Gating State:** `Kepadatan Penduduk` ter-gating permanen (`disabled` + `aria-disabled="true"` + tooltip) saat `luas_km2` kosong (`409 LAYER_UNAVAILABLE`). `Mode Banding Tahun` disembunyikan bila `butuh_minimal_2_tahun === true`. Bila belum ada provinsi dipilih, `ProvinceDetailPanel` menampilkan instruksi klik + rekap `Surplus` / `Seimbang` / `Defisit`.
- **Error State:** gagal memuat GeoJSON atau `/provinces` memunculkan `Alert` destruktif `Gagal memuat data peta` dengan tombol `Coba lagi` yang me-refetch query gagal. Jika API gagal sementara, `mapData.ts` juga mendukung fallback snapshot statis saat `VITE_USE_API_MAP=false`.
- **Responsif (`375px` / `768px` / `1280px`):** di `< 1024px` (`375px` dan `768px`), panel kanan disembunyikan dan diganti `Sheet side="bottom"` (`max-h-[82svh]`) saat `?prov=` terisi; mode banding menumpuk panel A di atas panel B.
- **Keyboard & Redundansi Non-Warna:** `ProvinceSearch` memakai `role="combobox"` + `aria-activedescendant`; semua tombol layer memakai `role="radio"` + `aria-checked`; `MapLegend` memadukan warna + swatch pola (`solid`, `garis`, `titik`) + ikon arah + label teks.

## 7. Kontrak Data, API & Berkas Tersentuh

| Sumber / Berkas | Kontrak / Perubahan |
|---|---|
| `GET /api/v1/meta/years` | `tahun[]`, `butuh_minimal_2_tahun`, `tahun_terbaru` untuk gating `?compare=1` |
| `GET /api/v1/provinces?tahun=&limit=100` | Daftar 38 `ProvinceRecord` (`kode_bps`, `provinsi`, `pulau`, `lat`, `lng`, `produksi_beras_ton`, `kebutuhan_beras_ton`, `rice_balance_ton`, `rasio_swasembada`, `status`) |
| `GET /api/v1/map/layers?tahun=&layer=` | `values[kode_bps]`, `classes[]` (`color_token`, `pola`, `min`, `max`), `satuan`; `409 LAYER_UNAVAILABLE` untuk `kepadatan` |
| `public/geo/provinsi-38.min.geojson` | Batas 38 poligon GeoJSON (di-cache `staleTime: Infinity`) |
| Query URL | `?tahun=`, `?layer=status\|produksi\|kebutuhan`, `?prov={kode_bps}`, `?status=`, `?pulau=`, `?compare=1`, `?tahun_a=`, `?tahun_b=` |
| `apps/web/src/components/map/BaseMap.tsx` | Default `basemap="esri-light"`, penyesuaian gaya HUD terang |
| `apps/web/src/features/map/PetaPage.tsx` & `ProvinceDetailPanel.tsx` | Konversi ke tata letak full-canvas HUD, label `Seimbang` & `Neraca Beras` |
