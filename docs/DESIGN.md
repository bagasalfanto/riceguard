---
scope: design
canonical-for: ["token tema OKLCH", "komponen layout publik & admin", "komponen peta & grafik", "desain cetak PDF", "aksesibilitas & responsif"]
sources: ["apps/web/index.html", "apps/web/src/styles/index.css", "apps/web/src/components/", "apps/web/src/features/reports/", "apps/api/app/templates/reports/laporan.html"]
last-verified: 2026-11-30
---

# Spesifikasi Desain UI RiceGuard

> Berkas kanonik untuk token tema, arsitektur layout publik & admin, desain komponen peta/grafik, state UI standar, dan standar aksesibilitas. Seluruh teks antarmuka mengikuti `KAMUS_KOSAKATA.md`.

## 1. Prinsip Desain, Tipografi & Keterbacaan

- **Palet tunggal putih + hijau muda (*clean editorial agrarian*):** permukaan putih bersih (`--bg: #FFFFFF`) berselang-seling dengan hijau muda pucat (`--bg-soft: #F6FAF7`, `--bg-tint: #EEF3EF`, sorotan `--mint: #DCEFE2`), primer hijau agraris (`--primary: #1B6B45`, hover/judul hero `--primary-deep: #0F4A2E`), tanpa blok hijau tua pekat besar maupun callout kuning/amber. Mode gelap (`.dark`) dirawat sebagai tema sekunder berbasis permukaan arang/grafit netral (`--bg: #0B0C0F`, `--bg-soft: #121418`, `--bg-muted: #1A1D23`, `--sidebar: #0E1014`, `--ink: #F3F4F6`) agar tidak serba hijau pekat, sementara aksen hijau (`--primary: #34A86E`) difokuskan pada tombol utama, tautan interaktif, garis tepi kartu sorotan, dan indikator status `Surplus`.
- **Tipografi (`apps/web/index.html`):** `Public Sans` (400–800) untuk antarmuka, judul, dan angka bisnis `tabular-nums` (`--font-sans` / `--font-display`), `Source Serif 4` (500–700 & italic 500–600, `--font-serif`) untuk aksen kata kunci judul, angka besar, dan tautan italic footer, serta `JetBrains Mono` (`--font-mono`) khusus `kode_bps`, rumus ringkas, UUID, dan detail JSON audit.
- **Identitas visual & logo (`RiceGuardLogo.tsx`, `public/favicon.png`, `public/apple-touch-icon.png`):** menggunakan logo resmi huruf `R` dengan tangkai padi & wordmark (`logo-riceguard.png` & `logo-mark.png` pada tema terang; varian adaptif `logo-riceguard-dark.png` & `logo-mark-dark.png` untuk `.dark`) pada `LandingLayout`, `AppShellLayout`, `AdminLayout`, `AdminLoginPage`, `LandingFooter`, serta header cetak `laporan.html`.
- **Redundansi non-warna wajib:** status (`surplus`, `balanced`, `defisit` → `Surplus`, `Seimbang`, `Defisit`) **tidak pernah** mengandalkan warna semata — selalu disertai label teks, ikon arah (`ArrowUpRight`, `Minus`, `ArrowDownRight`), pola CSS di legenda peta (`solid`, `garis`, `titik`), serta simbol `[+]`, `[=]`, `[-]` dan arsiran Matplotlib (`///`, `...`, `xxx`) pada laporan cetak.
- **Integritas angka:** angka bisnis memakai `tabular-nums` dan pemformat `id-ID` (`src/lib/format.ts`).

## 2. Sistem Token Warna & Tema (`apps/web/src/styles/index.css`)

Tailwind CSS v4 dikonfigurasi dengan custom variant `@custom-variant dark (&:is(.dark *));` dan pemetaan `@theme inline`. Mode terang (`:root`) dan mode gelap (`.dark`) dikelola oleh `TemaProvider` (`src/hooks/useTema.tsx`, tersimpan di `localStorage` kunci `riceguard-tema`). Token semantik (`--background`, `--foreground`, `--primary`, `--status-*`, `--seq-*`) dipetakan ke palet tunggal (`--bg`, `--bg-soft`, `--bg-muted`, `--bg-tint`, `--mint`, `--line`, `--line-strong`, `--line-dashed`, `--ink`, `--text`, `--muted-ink`, `--primary-deep`, `--primary-tint`, `--surplus-*`, `--seimbang-*`, `--defisit-*`).

| Kelompok Token | Token CSS | Kegunaan |
|---|---|---|
| Permukaan & Teks | `--bg`, `--bg-soft`, `--bg-muted`, `--bg-tint`, `--mint`, `--ink`, `--text`, `--muted-ink`, `--muted-soft`, `--line`, `--line-strong`, `--line-dashed` | Latar selang-seling putih/hijau muda, kartu radius `28px`, footer `--bg-tint`, placeholder aset |
| Primer & Bahaya | `--primary` (`#1B6B45`), `--primary-deep` (`#0F4A2E`), `--primary-tint`, `--primary-tint-2`, `--destructive`, `--focus-ring` | Tombol utama teks putih, pil aktif, link, fokus keyboard `2px` + ring |
| Status Provinsi | `--surplus` (`#1E9E5A` / top `#2BB06A` / ink `#14804A`), `--seimbang` (`#E0A21A` / top `#EDB52A` / ink `#8A5F00`), `--defisit` (`#D23A3A` / top `#E04B4B` / ink `#9B2020`) | Poligon peta 2D/3D, grafik divergen, badge status kontras tinggi (`lib/status.ts`) |
| Zona HET | `--zona-1` / `-fg`, `--zona-2` / `-fg`, `--zona-3` / `-fg` | Layer peta `zona_het` dan lencana Zona HET I/II/III Kepbadan 299/2025 |
| Skala Sekuensial (5 kelas) | `--seq-1` (`#EAF5EE`), `--seq-2` (`#C9E6D3`), `--seq-3` (`#9ED1B1`), `--seq-4` (`#3F9A6B`), `--seq-5` (`#1B6B45`) | Layer peta `produksi` / `kebutuhan` (kuantil) dan grafik pulau |
| Overlay HUD Peta | `--hud-bg`, `--hud-border`, `--hud-shadow`, `--hud-backdrop` | Panel frosted-light melayang di atas kanvas peta `/peta`, `/distribusi`, dan navbar `/` |

> Hindari warna hex hardcode di komponen TSX; rujuk kelas semantic Tailwind atau variabel CSS (`--bg`, `--bg-soft`, `--primary`, `--surplus-*`, `--seimbang-*`, `--defisit-*`, `--seq-*`, `--hud-*`).

## 3. Arsitektur Layout & Komponen

### 3.1 Dua Shell Publik (`LandingLayout.tsx` & `AppShellLayout.tsx`)

- **`LandingLayout.tsx` (`/`):** navbar pil mengambang putih transparan (`sticky top-3`, bingkai `--line`, `max-w-4xl`) berisi 5 tautan anchor bagian beranda (`Tentang`, `Masalah`, `Peta`, `Cara Kerja`, `Data`) dengan scroll-spy aktif (`--primary-tint`/`--primary-deep`), tombol tema, CTA `Unduh Laporan` (`--primary` teks putih), `skip-to-content`, dan `Sheet` seluler. Halaman `LandingPage.tsx` tersusun menjadi **6 bagian + footer terang editorial (`LandingFooter.tsx`)** dengan engine sticky section-stacking, one-shot reveal, dan smooth mouse-wheel scroll ringan (`useLandingParallax.ts`: section utama berdimensi `lg:min-h-[100svh]` dengan `#tentang` tetap proporsional mengikuti teksnya serta latar luar penuh edge-to-edge agar tepi tidak menggantung, overlap dihitung presisi dari `currRect.bottom - nextRect.top`, hanya `[data-stack-inner]` yang mundur lembut, serta smoothing guliran mouse bertahap yang membiarkan trackpad presisi tetap native; nonaktif saat `prefers-reduced-motion`) serta animasi angka gulung cepat `<CountUp />` (`components/ui/CountUp.tsx`, berbasis `motion`, format `id-ID` durasi `0,85–1,15s`): (1) Hero peta Indonesia 3D analitik full-viewport (`RiceFlowHero.tsx`, `FlowMapScene.tsx`, `StaticFlowMapSvg.tsx`) dengan 38 provinsi terekstrusi rendah, rumpun padi berhelai low-poly sentra surplus, awan mengambang, 10 alur beras potensial berpartikel (6 di mobile), mikro-parallax kursor tanpa OrbitControls, penguncian 30 FPS saat `< 40 FPS`, dan fallback otomatis ke SVG 2D saat `< 15 FPS` atau perangkat tanpa WebGL; (2) Tentang (`#tentang`, paragraf ringkas dengan pil foto inline `/images/hero-terasering.webp` dan animasi warna bertahap mengikuti scroll); (3) Masalah (`#masalah`, foto sawah terasering `/images/landing-terasering.webp` + 2 widget mengambang + 4 ubin angka serif `CountUp`); (4) Peta Bento (`#peta`, pratinjau peta choropleth 38 provinsi interaktif dengan 3 pil lapisan `Status Neraca`/`Produksi Beras`/`Kebutuhan Beras`, kartu provinsi melayang, serta 3 kartu bertingkat kanan termasuk kartu `--mint`); (5) Cara Kerja (`#cara-kerja`, 4 langkah ringkas berikon dengan sorotan siklus aktif & contoh nyata pasangan alokasi berjalur animasi); (6) Data & Batasan editorial (`#data`, tabel sumber resmi + pernyataan serif + daftar bernomor batasan klaim tanpa callout kuning); dan (7) Footer terang `rounded-[36px]` (`--bg-tint`) dengan 4 foto pertanian Indonesia bertingkat (*staggered*), wordmark raksasa `RICEGUARD`, 3 tautan serif italic, dan tombol kembali ke atas.
- **`AppShellLayout.tsx` (`/dashboard` s/d `/prediksi` & 404 publik):** sidebar kiri kolapsibel (`256px` / `72px`, tersimpan di `localStorage` kunci `riceguard-sidebar-collapsed`, otomatis menciut pada lebar `< 1100 px`) dengan menu terkelompok (`UTAMA`, `ALAT & DATA`), pil aktif `--accent-lime` (`40×40px` terpusat sempurna beserta `Tooltip` dan `aria-label` saat terlipat; pada `.dark` tampil sebagai pil grafit `#222730` berikon `--primary`), tombol bawah `Unduh Laporan` bergaya sekunder (`outline`, netral di `.dark`) + tautan `Beranda`, utility bar atas (`DisclaimerPopover` `ⓘ`, `YearSelect`, judul konteks, toggle tema, drawer `< lg`), serta dua mode konten: `mode="standard"` (`max-w-7xl` + `Footer`) dan `mode="full-canvas"` (khusus `/peta` & `/distribusi` mengisi ruang viewport penuh).
- **`LimitationBanner.tsx`:** alert satu baris lembut (`bg-(--primary-tint)` di tema terang; `bg-card/90` netral di tema gelap, tanpa kuning/amber) tampil pada kunjungan pertama (tersimpan di `localStorage` kunci `riceguard-disclaimer-dismissed`) dengan copy `"Neraca Beras = produksi − estimasi kebutuhan konsumsi, bukan stok aktual..."` dan tautan langsung ke `/data#batasan`. Untuk kunjungan berikutnya, ringkasan tetap tersedia lewat `DisclaimerPopover` (`ⓘ`) di topbar dan tautan batasan lengkap.
- **`Footer.tsx`:** ringkasan sumber data (BPS, Bapanas, tim WebGIS RiceGuard), tautan ke `/data` (`Metodologi`), dan tautan repositori.

### 3.2 Shell Admin (`AdminLayout.tsx`)

- Sidebar kiri persisten `256px` (`lg+`) selaras token `bg-sidebar` `AppShellLayout`, badge `Admin` limau (`bg-accent-lime text-accent-lime-foreground`), 5 menu (`Ringkasan`, `Versi Dataset`, `Upload Versi Baru`, `Konten & Sumber`, `Log Aktivitas`), kartu identitas admin (`nama` & `email`), tautan `Lihat Situs Publik`, toggle tema, dan tombol `Keluar`.
- Header sticky + `Sheet` navigasi pada `< lg`.
- State transisi sesi: `Skeleton` saat memverifikasi token, redirect ke `/admin/login` saat `401`/belum login, dan layar `Alert` destruktif `403 Forbidden` dengan tombol keluar saat akun non-admin.

### 3.3 Peta WebGIS (`apps/web/src/components/map/`)

- **`BaseMap.tsx`:** Leaflet `MapContainer` dibatasi `INDONESIA_BOUNDS` (`[-13, 92]` hingga `[10, 144]`), `minZoom={4}`, `maxZoom={10}`, basemap bawaan **`esri-dark`** (`BASEMAP_DEFAULT`) dengan opsi `auto` (ikut tema), `esri-light`, `satellite`, `osm`, dan `minimal`; pemilih tema (`BasemapSelect`) tersedia di sudut kanan atas peta; tombol reset `Seluruh Indonesia` di kanan bawah (`showReset`, mini-map Landing menonaktifkannya); layout Distribusi: peta `2/3` + konektivitas `1/3` di dalam `max-w-7xl`; mendukung `prefers-reduced-motion`.
- **`ProvinceLayer.tsx`:** memuat `public/geo/provinsi-38.min.geojson` sekali lalu di-cache React Query; batas `1px` `var(--border)`, `fillOpacity: 0.78` (`0.14` saat meredup), poligon terpilih `2.8px` `var(--ring)` + `bringToFront()`, tooltip/popup `Neraca Beras`, `Seimbang`, serta `Zona HET`, dan label centroid muncul saat `Label Nilai` aktif atau `zoom >= 6`.
- **Kartu Warga Analisis (`CitizenOverviewCard.tsx` & `HetPriceCheckerCard.tsx`):** ringkasan bahasa awam untuk 3 status provinsi dan kalkulator pembanding harga terhadap HET zonanya (non-SPHP, tanpa kata `murah/mahal`) pada `/analisis` (`?warga=`) dan `/analisis/:kode` (`#cek-harga`).
- **`FlowLines.tsx`:** kurva Bezier kuadratik 18 titik dengan offset tegak lurus deterministik, ketebalan proporsional akar (`2–10 px`), panah arah SVG sejajar tangen (`t = 0.52`), simpul halo ganda pemasok (`--status-surplus`) dan penerima (`--status-defisit`), sorotan `--surplus-top` berhalo `--primary-foreground` saat terpilih, serta tooltip `Alur alokasi` & `Jarak garis lurus`.
- **`FlowDetailSheet.tsx`:** panel detail geser bersama (`Sheet` kanan) untuk alur alokasi terpilih pada `/distribusi` dan `/rekomendasi`, menampilkan ringkasan pemasok–penerima, volume, jarak garis lurus, penjelasan algoritma, serta tautan ke halaman analisis masing-masing provinsi.
- **`MapLegend.tsx` & `ProvinceSearch.tsx`:** panel frosted-light HUD (plus mode `inline` untuk footer peta `/peta`) dengan swatch pola CSS (`solid`, `garis`, `titik`) dan combobox pencarian keyboard penuh (`ArrowUp`, `ArrowDown`, `Enter`, `Escape`, `aria-activedescendant`).

### 3.4 Grafik (`apps/web/src/components/charts/`)

- **`ChartContainer.tsx`:** membungkus grafik Recharts v3 dengan tinggi eksplisit tetap (`height` px) dan atribut aksesibilitas `<figure role="group" aria-label={label}>`.
- Grafik utama di `DashboardPage.tsx` menampilkan batang horizontal `Neraca per Provinsi` (10 surplus tertinggi + 10 defisit terbesar, dengan toggle `Lihat semua 38 provinsi` / `Tampilkan 20 teratas`, skala sumbu X, legenda status, serta tab `Produksi vs Kebutuhan`), grid KPI responsif `1/2/4` dengan ringkasan rasio `Sebaran Status`, daftar terstruktur `Kontribusi Produksi per Pulau` berpalet sekuensial hijau, dan animasi masuk/count-up yang otomatis nonaktif pada `prefers-reduced-motion: reduce`.
- **`TrendLineChart.tsx`:** grafik garis multi-tahun (`metric` + hingga 5 provinsi) dengan garis putus bersih untuk nilai `null`.

### 3.5 Komponen Primitif (`apps/web/src/components/ui/`)

Memakai komponen shadcn/ui (Radix UI + Tailwind v4): `alert`, `alert-dialog`, `badge`, `button` (`size-8`/`size-9` & perluasan area sentuh `after:` pada tombol ikon seluler), `card` (mendukung prop `density`: `"default"`, `"compact"`, dan `"flush"`), `dialog`, `dropdown-menu`, `input`, `label`, `progress`, `RiceGuardLogo`, `separator`, `sheet`, `skeleton`, `slider`, `sonner`, `switch`, `table`, `tabs`, `textarea`, `tooltip`.

## 4. State UI Standar & Desain Cetak Laporan

- **Loading:** `Skeleton` berdimensi sesuai kartu, tabel, atau peta target.
- **Error:** `Alert` (`variant="destructive"`) berisi pesan `ApiError` terstruktur + tombol `"Coba lagi"`.
- **Kosong / Gating:** halaman `/tren` menampilkan pesan `"Butuh minimal 2 tahun data"` saat tahun published < 2; halaman `/prediksi` menampilkan `"Prediksi belum tersedia"` + alasan dari `details.alasan` saat `503` (tanpa angka pengganti).
- **Cetak laporan A4 (`laporan.html` & `services/pdf.py`):** ukuran `@page { size: A4 portrait; margin: 12mm 12mm 18mm 12mm; }`, header bermerek logo mark `RiceGuard`, toolbar `Cetak / Simpan PDF` yang disembunyikan saat `@media print`, footer teks persisten (versi dataset, tanggal cetak, batasan klaim) lewat `position: fixed`, grafik/peta PNG Matplotlib `Agg` berarsir, dan `window.print()` otomatis saat halaman dibuka. Nomor halaman `Halaman X / Y` tidak dipakai karena margin box `@page` tidak didukung browser.

## 5. Target Responsif, Performa & Aksesibilitas

- **Viewport sasaran:** `375 px` (mobile), `768 px` (tablet), `1280 px` (desktop).
- **Lazy loading:** seluruh halaman di `router.tsx` memakai `React.lazy()` + `Suspense` agar Leaflet, Recharts, dan modul admin terpisah dari bundle awal (target `< 400 KB` gzip).
- **Aksesibilitas:** `:focus-visible` `2px solid var(--ring)` pada semua kontrol interaktif, `aria-label` pada peta/grafik/tombol ikon, navigasi keyboard penuh pada `ProvinceSearch` dan `Sheet`/`Dialog`/`AlertDialog`.
