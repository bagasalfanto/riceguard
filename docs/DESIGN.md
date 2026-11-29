---
scope: design
canonical-for: ["token tema OKLCH", "komponen layout publik & admin", "komponen peta & grafik", "desain cetak PDF", "aksesibilitas & responsif"]
sources: ["apps/web/index.html", "apps/web/src/styles/index.css", "apps/web/src/components/", "apps/web/src/features/reports/", "apps/api/app/templates/reports/laporan.html"]
last-verified: 2026-11-30
---

# Spesifikasi Desain UI RiceGuard

> Berkas kanonik untuk token tema, arsitektur layout publik & admin, desain komponen peta/grafik, state UI standar, dan standar aksesibilitas. Seluruh teks antarmuka mengikuti `KAMUS_KOSAKATA.md`.

## 1. Prinsip Desain, Tipografi & Keterbacaan

- **Dunia visual editorial agraria terang (*light-editorial agrarian*):** permukaan mineral putih-hangat (`--background: oklch(0.968 0.008 95)`), hijau hutan dalam sebagai primer (`--primary: oklch(0.405 0.115 152)`), dan aksen limau terkendali (`--accent-lime`) khusus untuk pil aktif, sorotan CTA, dan alur terpilih. Mode gelap (`.dark`) tetap dirawat penuh sebagai tema sekunder.
- **Tipografi (`apps/web/index.html`):** `Manrope` untuk display/heading (`--font-display`), `Public Sans` untuk antarmuka, tabel, dan angka bisnis `tabular-nums` (`--font-sans`), serta `JetBrains Mono` (`--font-mono`) khusus `kode_bps`, UUID, dan detail JSON audit.
- **Redundansi non-warna wajib:** status (`surplus`, `balanced`, `defisit` → `Surplus`, `Seimbang`, `Defisit`) **tidak pernah** mengandalkan warna semata — selalu disertai label teks, ikon arah (`ArrowUpRight`, `Minus`, `ArrowDownRight`), pola CSS di legenda peta (`solid`, `garis`, `titik`), serta simbol `[+]`, `[=]`, `[-]` dan arsiran Matplotlib (`///`, `...`, `xxx`) pada laporan cetak.
- **Integritas angka:** angka bisnis memakai `tabular-nums` dan pemformat `id-ID` (`src/lib/format.ts`).

## 2. Sistem Token Warna & Tema (`apps/web/src/styles/index.css`)

Tailwind CSS v4 dikonfigurasi dengan custom variant `@custom-variant dark (&:is(.dark *));` dan pemetaan `@theme inline`. Mode terang (`:root`) dan mode gelap (`.dark`) dikelola oleh `TemaProvider` (`src/hooks/useTema.tsx`, tersimpan di `localStorage` kunci `riceguard-tema`). Rincian nilai OKLCH lengkap ada di `redesign/01-design-tokens.md`.

| Kelompok Token | Token CSS | Kegunaan |
|---|---|---|
| Permukaan & Teks | `--background`, `--foreground`, `--card`, `--popover`, `--muted`, `--accent`, `--sidebar`, `--border`, `--ring` | Latar kanvas mineral hangat, kartu, sidebar kolapsibel, fokus `:focus-visible` |
| Primer, Limau & Bahaya | `--primary`, `--accent-lime` + `--accent-lime-foreground`, `--destructive` | Tombol utama, pil aktif/CTA terkontrol (lulus WCAG AA), badge `Admin`, alert error |
| Status Provinsi | `--status-surplus` / `-fg`, `--status-balanced` / `-fg`, `--status-defisit` / `-fg` | Poligon peta, grafik divergen, badge status kontras tinggi (`lib/status.ts`) |
| Zona HET | `--zona-1` / `-fg`, `--zona-2` / `-fg`, `--zona-3` / `-fg` | Layer peta `zona_het` dan lencana Zona HET I/II/III Kepbadan 299/2025 |
| Skala Sekuensial (5 kelas) | `--seq-1`, `--seq-2`, `--seq-3`, `--seq-4`, `--seq-5` | Layer peta `produksi` / `kebutuhan` (kuantil) dan grafik pulau |
| Overlay HUD Peta | `--hud-bg`, `--hud-border`, `--hud-shadow`, `--hud-backdrop` | Panel frosted-light melayang di atas kanvas peta `/peta` dan `/distribusi` |

> Hindari warna hex hardcode di komponen TSX; rujuk kelas semantic Tailwind (`bg-card`, `text-muted-foreground`, `bg-accent-lime text-accent-lime-foreground`) atau variabel CSS `var(--status-*)` / `var(--seq-*)` / `var(--hud-*)`.

## 3. Arsitektur Layout & Komponen

### 3.1 Dua Shell Publik (`LandingLayout.tsx` & `AppShellLayout.tsx`)

- **`LandingLayout.tsx` (`/`):** navbar pil mengambang frosted-light (`sticky top-3`), logo `RiceGuard`, tautan ringkas + dropdown `Fitur Lain` (menyembunyikan `Tren Historis` bila `< 2` tahun dan merender `Prediksi AI` hanya bila `GET /forecast` = `200`), CTA limau `Unduh Laporan`, toggle tema, `Sheet` seluler, dan `Footer.tsx`. Hero memuat peta Indonesia 3D analitik full-viewport (`RiceFlowHero.tsx`, `FlowMapScene.tsx`, `indonesiaProjection.ts`) dengan 38 provinsi terekstrusi rendah proporsional, rumpun padi berhelai low-poly pada pulau sentra surplus, awan low-poly melayang halus di perairan tepi, 10 aliran beras potensial berpartikel (6 di mobile), mikro-parallax kursor ringan tanpa OrbitControls, hover tooltip & sorot aliran, serta fallback otomatis ke peta SVG 2D datar (`StaticFlowMapSvg.tsx`) bila tanpa WebGL, `prefers-reduced-motion`, perangkat spek rendah, atau FPS `< 40`.
- **`AppShellLayout.tsx` (`/dashboard` s/d `/prediksi` & 404 publik):** sidebar kiri kolapsibel (`256px` / `72px`, tersimpan di `localStorage` kunci `riceguard-sidebar-collapsed`, otomatis menciut pada lebar `< 1100 px`) dengan menu terkelompok (`UTAMA`, `ALAT & DATA`), pil aktif limau, tombol bawah `Unduh Laporan` bergaya sekunder (`outline`) + tautan `Beranda`, utility bar atas (`DisclaimerPopover` `ⓘ`, `YearSelect`, judul konteks, toggle tema, drawer `< lg`), serta dua mode konten: `mode="standard"` (`max-w-7xl` + `Footer`) dan `mode="full-canvas"` (khusus `/peta` & `/distribusi` mengisi ruang viewport penuh).
- **`LimitationBanner.tsx`:** alert satu baris lembut (`bg-secondary/80`) tampil pada kunjungan pertama (tersimpan di `localStorage` kunci `riceguard-disclaimer-dismissed`) dengan copy `"Neraca Beras = produksi − estimasi kebutuhan konsumsi, bukan stok aktual..."` dan tautan langsung ke `/data#batasan`. Untuk kunjungan berikutnya, ringkasan tersedia lewat `DisclaimerPopover` (`ⓘ`) di topbar.
- **`Footer.tsx`:** ringkasan sumber data (BPS, Bapanas, tim WebGIS RiceGuard), tautan ke `/data` (`Metodologi`), dan tautan repositori.

### 3.2 Shell Admin (`AdminLayout.tsx`)

- Sidebar kiri persisten `256px` (`lg+`) selaras token `bg-sidebar` `AppShellLayout`, badge `Admin` limau (`bg-accent-lime text-accent-lime-foreground`), 5 menu (`Ringkasan`, `Versi Dataset`, `Upload Versi Baru`, `Konten & Sumber`, `Log Aktivitas`), kartu identitas admin (`nama` & `email`), tautan `Lihat Situs Publik`, toggle tema, dan tombol `Keluar`.
- Header sticky + `Sheet` navigasi pada `< lg`.
- State transisi sesi: `Skeleton` saat memverifikasi token, redirect ke `/admin/login` saat `401`/belum login, dan layar `Alert` destruktif `403 Forbidden` dengan tombol keluar saat akun non-admin.

### 3.3 Peta WebGIS (`apps/web/src/components/map/`)

- **`BaseMap.tsx`:** Leaflet `MapContainer` dibatasi `INDONESIA_BOUNDS` (`[-13, 92]` hingga `[10, 144]`), `minZoom={4}`, `maxZoom={10}`, basemap bawaan **`esri-dark`** (`BASEMAP_DEFAULT`) dengan opsi `auto` (ikut tema), `esri-light`, `satellite`, `osm`, dan `minimal`; pemilih tema (`BasemapSelect`) tersedia di sudut kanan atas peta; tombol reset `Seluruh Indonesia` di kanan bawah (`showReset`, mini-map Landing menonaktifkannya); layout Distribusi: peta `2/3` + konektivitas `1/3` di dalam `max-w-7xl`; mendukung `prefers-reduced-motion`.
- **`ProvinceLayer.tsx`:** memuat `public/geo/provinsi-38.min.geojson` sekali lalu di-cache React Query; batas `1px` `var(--border)`, `fillOpacity: 0.78` (`0.14` saat meredup), poligon terpilih `2.8px` `var(--ring)` + `bringToFront()`, tooltip/popup `Neraca Beras`, `Seimbang`, serta `Zona HET`, dan label centroid muncul saat `Label Nilai` aktif atau `zoom >= 6`.
- **Kartu Warga Analisis (`CitizenOverviewCard.tsx` & `HetPriceCheckerCard.tsx`):** ringkasan bahasa awam untuk 3 status provinsi dan kalkulator pembanding harga terhadap HET zonanya (non-SPHP, tanpa kata `murah/mahal`) pada `/analisis` (`?warga=`) dan `/analisis/:kode` (`#cek-harga`).
- **`FlowLines.tsx`:** kurva Bezier kuadratik 18 titik dengan offset tegak lurus deterministik, ketebalan proporsional akar (`2–10 px`), panah arah SVG sejajar tangen (`t = 0.52`), simpul halo ganda pemasok (`--status-surplus`) dan penerima (`--status-defisit`), sorotan limau/primer saat terpilih, serta tooltip `Alur alokasi` & `Jarak garis lurus`.
- **`FlowDetailSheet.tsx`:** panel detail geser bersama (`Sheet` kanan) untuk alur alokasi terpilih pada `/distribusi` dan `/rekomendasi`, menampilkan ringkasan pemasok–penerima, volume, jarak garis lurus, penjelasan algoritma, serta tautan ke halaman analisis masing-masing provinsi.
- **`MapLegend.tsx` & `ProvinceSearch.tsx`:** panel frosted-light HUD (plus mode `inline` untuk footer peta `/peta`) dengan swatch pola CSS (`solid`, `garis`, `titik`) dan combobox pencarian keyboard penuh (`ArrowUp`, `ArrowDown`, `Enter`, `Escape`, `aria-activedescendant`).

### 3.4 Grafik (`apps/web/src/components/charts/`)

- **`ChartContainer.tsx`:** membungkus grafik Recharts v3 dengan tinggi eksplisit tetap (`height` px) dan atribut aksesibilitas `<figure role="group" aria-label={label}>`.
- Grafik utama di `DashboardPage.tsx` menampilkan batang horizontal `Neraca per Provinsi` (10 surplus tertinggi + 10 defisit terbesar, dengan tombol `Lihat semua 38 provinsi`) serta tab `Produksi vs Kebutuhan`, dilengkapi animasi masuk & count-up angka KPI yang otomatis nonaktif pada `prefers-reduced-motion: reduce`.
- **`TrendLineChart.tsx`:** grafik garis multi-tahun (`metric` + hingga 5 provinsi) dengan garis putus bersih untuk nilai `null`.

### 3.5 Komponen Primitif (`apps/web/src/components/ui/`)

Memakai komponen shadcn/ui (Radix UI + Tailwind v4): `alert`, `alert-dialog`, `badge`, `button` (`size-8`/`size-9` & perluasan area sentuh `after:` pada tombol ikon seluler), `card` (mendukung prop `density`: `"default"`, `"compact"`, dan `"flush"`), `dialog`, `dropdown-menu`, `input`, `label`, `progress`, `separator`, `sheet`, `skeleton`, `slider`, `sonner`, `switch`, `table`, `tabs`, `textarea`, `tooltip`.

## 4. State UI Standar & Desain Cetak Laporan

- **Loading:** `Skeleton` berdimensi sesuai kartu, tabel, atau peta target.
- **Error:** `Alert` (`variant="destructive"`) berisi pesan `ApiError` terstruktur + tombol `"Coba lagi"`.
- **Kosong / Gating:** halaman `/tren` menampilkan pesan `"Butuh minimal 2 tahun data"` saat tahun published < 2; halaman `/prediksi` menampilkan `"Prediksi belum tersedia"` + alasan dari `details.alasan` saat `503` (tanpa angka pengganti).
- **Cetak laporan A4 (`laporan.html` & `services/pdf.py`):** ukuran `@page { size: A4 portrait; margin: 12mm 12mm 18mm 12mm; }`, toolbar `Cetak / Simpan PDF` yang disembunyikan saat `@media print`, footer teks persisten (versi dataset, tanggal cetak, batasan klaim) lewat `position: fixed`, grafik/peta PNG Matplotlib `Agg` berarsir, dan `window.print()` otomatis saat halaman dibuka. Nomor halaman `Halaman X / Y` tidak dipakai karena margin box `@page` tidak didukung browser.

## 5. Target Responsif, Performa & Aksesibilitas

- **Viewport sasaran:** `375 px` (mobile), `768 px` (tablet), `1280 px` (desktop).
- **Lazy loading:** seluruh halaman di `router.tsx` memakai `React.lazy()` + `Suspense` agar Leaflet, Recharts, dan modul admin terpisah dari bundle awal (target `< 400 KB` gzip).
- **Aksesibilitas:** `:focus-visible` `2px solid var(--ring)` pada semua kontrol interaktif, `aria-label` pada peta/grafik/tombol ikon, navigasi keyboard penuh pada `ProvinceSearch` dan `Sheet`/`Dialog`/`AlertDialog`.
