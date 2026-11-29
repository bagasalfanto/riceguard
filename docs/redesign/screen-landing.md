---
scope: redesign/screen-landing
canonical-for: ["blueprint halaman beranda /", "LandingLayout & navbar mengambang", "hero terasering & strip KPI nasional"]
sources: ["apps/web/src/features/landing/LandingPage.tsx", "apps/web/src/components/layout/Header.tsx", "docs/api/endpoints-public.md", "docs/KAMUS_KOSAKATA.md"]
last-verified: 2026-11-30
---

# Blueprint Layar: Beranda (`/`)

> Spesifikasi desain ulang untuk `LandingPage` pada path publik `/`. Merujuk pada [token desain](./01-design-tokens.md), [panduan kosakata](./02-bahasa-kosakata.md), dan [arsitektur shell](./03-shell-navigasi-peta.md).

## 1. Tujuan, Pengguna & Mode

- **Pengguna sasaran:** masyarakat umum, peneliti pangan, analis kebijakan, jurnalis data, serta pengambil keputusan daerah yang baru mengenal RiceGuard.
- **Mode interaksi:** **Editorial-Explore** — membangun kepercayaan melalui fotografi lanskap agraria Indonesia, penjelasan metodologi singkat dari CMS resmi, dan pratinjau langsung angka nasional 38 provinsi sebelum pengguna masuk ke ruang kerja analitik (`Dasbor` atau `Peta Beras`).
- **Tujuan utama:**
  1. Menjelaskan misi RiceGuard dan keterkaitannya dengan ketahanan pangan (`SDG 2`) menggunakan 100% teks resmi dari `GET /api/v1/content` dan `GET /api/v1/sources`.
  2. Menampilkan ringkasan angka nasional tahun `published` terbaru (`GET /api/v1/summary`) beserta pratinjau peta interaktif mini yang mengundang klik.
  3. Mengarahkan pengguna ke halaman kerja utama (`Dasbor` di `/dashboard` dan `Peta Beras` di `/peta`) serta menonjolkan batasan klaim sejak kunjungan pertama.

## 2. Bayangan Hasil Visual

Saat membuka `/`, pengguna disambut oleh palet tunggal putih bersih (`#FFFFFF` / `--bg`) berselang-seling hijau muda (`#F6FAF7` / `--bg-soft`) tanpa blok hijau tua pekat maupun callout kuning/amber. Mengambang di atas hero (`top-3`) terdapat navbar pil minimalis putih transparan (`LandingLayout`, `max-w-4xl`, bingkai `--line`) dengan 5 tautan anchor section beranda (`Tentang`, `Masalah`, `Peta`, `Cara Kerja`, `Data` ber-scroll-spy aktif), tombol tema, CTA utama `--primary` teks putih `Unduh Laporan`, serta tautan aksesibilitas `Lewati ke konten utama`.

Halaman beranda tersusun dalam **6 bagian + footer terang editorial (`LandingFooter.tsx`)**:

1. **Hero Peta Indonesia 3D (`RiceFlowHero.tsx` & `FlowMapScene.tsx`):** struktur full-viewport (`100svh`) dipertahankan penuh, warna diselaraskan ke palet tunggal (latar `#E3F3E8 → #F8FCF9`, judul `--primary-deep`, tombol utama `--primary`, warna provinsi `--surplus-top`/`--seimbang-top`/`--defisit-top`, busur aliran `--primary-deep`, rumpun padi berhelai low-poly, awan tepi, fallback 2D SVG).
2. **Tentang (`#tentang`, `--bg-soft`):** paragraf editorial ringkas dengan foto sawah inline (`/images/hero-terasering.webp`) dan animasi warna bertahap mengikuti scroll (`ScrollRevealAboutSection`, otomatis statis pada `prefers-reduced-motion`).
3. **Masalah (`#masalah`, `--bg`):** judul dua baris (`Public Sans` + `Source Serif 4` italic `--primary`), foto editorial sawah terasering Indonesia (`/images/landing-terasering.webp`) dengan dua kartu putih mengambang (provinsi defisit utama & neraca nasional + bar proporsional status), diikuti 4 ubin angka serif (`Produksi beras`, `Estimasi kebutuhan`, `Provinsi surplus`, `Provinsi defisit`).
4. **Peta Bento (`#peta`, `--bg-soft`):** kiri (`2/3`) pratinjau choropleth 38 provinsi interaktif (`BentoChoroplethPreview`) dengan 3 pil lapisan (`Status Neraca`, `Produksi Beras`, `Kebutuhan Beras`) yang mengganti warna peta secara langsung, kartu provinsi putih melayang menjorok ke kiri (diperbarui saat provinsi diklik), dan chip `Klik provinsi untuk detail`; kanan (`1/3`) 3 kartu bertingkat: kartu `--mint` cakupan 38 provinsi, kartu putih 3 provinsi defisit terbesar, dan kartu putih berbingkai `Buka Peta Beras Lengkap` berpanah bulat hijau.
5. **Cara Kerja (`#cara-kerja`, `--bg`):** 4 langkah ringkas berikon (`Database`, `Calculator`, `Scale`, `ArrowRightLeft`) dengan sorotan siklus aktif & chip rumus monospace, diikuti panel contoh nyata pasangan alokasi terbesar aktual dari API lengkap dengan jalur titik mengalir dari pemasok surplus ke penerima defisit.
6. **Data & Batasan (`#data`, `--bg-soft`):** tata letak editorial tanpa kartu — tabel sumber data resmi (`GET /api/v1/sources`), diikuti 2 kolom: pernyataan besar serif `Neraca = produksi − estimasi konsumsi. Bukan stok beras aktual.` + tautan `Baca metodologi lengkap →` di kiri, serta daftar bernomor `01..0N` batasan klaim dari CMS di kanan.
7. **Footer Terang (`LandingFooter.tsx`):** kartu besar `rounded-[36px]` berlatar `--bg-tint` berisi headline `{N} provinsi defisit.` + CTA + 2 kolom tautan (`Halaman` & `Aplikasi`), 4 foto editorial pertanian Indonesia bertingkat (*staggered*: `hero-terasering.webp`, `landing-panen.webp`, `landing-gabah.webp`, `landing-sawah-udara.webp`) menumpuk tipis ke wordmark raksasa `RICEGUARD`, 3 tautan serif italic (`Repositori GitHub`, `Metodologi`, `Batasan klaim`), catatan hak cipta/data, dan tombol `Kembali ke atas ↑`.

## 3. Wireframe Tata Letak (Desktop & Mobile)

### Desktop (`1280px`)

```text
+----------------------------------------------------------------------------------+
|   [ (Sprout) RiceGuard | Beranda  Dasbor  Peta  Analisis  Data | 2025 | [Dasbor] ]  <- Pill Navbar
+----------------------------------------------------------------------------------+
|  +----------------------------------------------------------------------------+  |
|  |  [Foto Udara Terasering Indonesia: /images/hero-terasering.webp + scrim]   |  |
|  |  [Sprout: content.sdg2.title]                                              |  |
|  |  H1 (Manrope): content.hero.title                                          |  |
|  |  content.hero.body_md (maks 2-3 baris)                                     |  |
|  |  [ Buka Dasbor (Lime) ]   [ Lihat Peta Beras (Glass) ]    Kredit Foto (BR) |  |
|  +----------------------------------------------------------------------------+  |
|                                                                                  |
|  +-----------------------+  +-----------------------+  +-----------------------+ |
|  | Produksi Beras        |  | Estimasi Kebutuhan    |  | Neraca Beras          | |
|  | 34.690.959 ton        |  | 24.819.269 ton        |  | +9.871.690 ton        | |
|  | Total 38 prov · 2025  |  | Penduduk x konsumsi   |  | Surplus nasional      | |
|  +-----------------------+  +-----------------------+  +-----------------------+ |
|  Sebaran status: [↗ Surplus 17] [— Seimbang 1] [↘ Defisit 20] · Rasio 1,3977     |
|                                                                                  |
|  +--------------------------------------+  +-----------------------------------+ |
|  | Tentang RiceGuard (content.about)    |  | Pratinjau Mini Peta 38 Provinsi   | |
|  |--------------------------------------|  | [Leaflet esri-light mini]         | |
|  | Cara Kerja (content.how_it_works)    |  | Klik provinsi -> /peta?prov=..    | |
|  | (1) ...   (2) ...   (3) ...  (4) ... |  | [Buka Peta Beras Lengkap ->]      | |
|  +--------------------------------------+  +-----------------------------------+ |
|                                                                                  |
|  Sumber Data Resmi (GET /sources)                                                |
|  +------------------------------------+  +-------------------------------------+ |
|  | BPS · Produksi Padi & Beras (2025) |  | Bapanas · Konsumsi per Kapita       | |
|  +------------------------------------+  +-------------------------------------+ |
|  [!] Batasan Klaim (content.limitations) — Baca batasan lengkap (/data#batasan)  |
+----------------------------------------------------------------------------------+
```

### Mobile (`375px`)

```text
+---------------------------------------+
| [ RiceGuard | 2025 | (Menu) (Tema) ]  |  <- Floating pill compact
+---------------------------------------+
| +-----------------------------------+ |
| | [hero-terasering.webp + scrim]    | |
| | [SDG 2]                           | |
| | H1: content.hero.title            | |
| | body_md ringkas                   | |
| | [Buka Dasbor] [Lihat Peta Beras]  | |
| +-----------------------------------+ |
| +-----------------------------------+ |
| | Produksi Beras: 34.690.959 ton    | |
| +-----------------------------------+ |
| | Estimasi Kebutuhan: 24.819.269 t  | |
| +-----------------------------------+ |
| | Neraca Beras: +9.871.690 ton      | |
| +-----------------------------------+ |
| [↗ Surplus 17] [— Seimbang 1] [↘ D 20]|
| +-----------------------------------+ |
| | Pratinjau Mini Peta               | |
| +-----------------------------------+ |
| | Tentang & Cara Kerja (1..4)       | |
| +-----------------------------------+ |
| | Sumber Data (stack 1 kolom)       | |
| +-----------------------------------+ |
| | [!] Batasan Klaim -> /data#batasan| |
| +-----------------------------------+ |
+---------------------------------------+
```

## 4. Anatomi Komponen & Pemetaan Token

| Komponen / Area | Deskripsi Implementasi | Token & Tipografi |
|---|---|---|
| `LandingLayout` + Floating Pill Navbar | Sticky mengambang (`top-4`, `max-w-7xl`), sudut `rounded-full`, tinggi `56px` | `--hud-bg`, `--hud-border`, `backdrop-blur-md`, link aktif `--accent-lime` / `--accent-lime-foreground` |
| Hero Peta Indonesia 3D | `src/components/hero/RiceFlowHero.tsx`, `FlowMapScene.tsx`, `StaticFlowMapSvg.tsx`, `indonesiaProjection.ts` (full-viewport `100svh`, 38 provinsi terekstrusi rendah 2-lapis + rumpun padi surplus, aliran berpartikel top 10, mikro-parallax kursor ringan, hover tooltip & klik, fallback 2D SVG) | `Public Sans 800`, `--primary`, `--accent-lime`, `--status-*`, `--seq-*`, `--hud-*`; latar laut-kabut kartografi + kontur khatulistiwa halus |
| CTA Utama Hero | `<Link to="/dashboard">Buka Dasbor</Link>` + `<Link to="/peta">Lihat Peta Beras</Link>` | Utama: `bg-[var(--accent-lime)] text-[var(--accent-lime-foreground)]`; sekunder: kaca putih transparan |
| Strip 3 KPI Nasional | 3 kartu (`Produksi Beras`, `Estimasi Kebutuhan Beras`, `Neraca Beras`) + lencana status | `--card`, `--border`; angka `Public Sans` `tabular-nums`; status `--status-surplus` / `--status-balanced` / `--status-defisit` |
| Pratinjau Mini Peta | `BaseMap` (`basemap="esri-light"`, `minimal` interaksi, `height: 280px`) + `ProvinceLayer` | Kanvas peta terang; poligon mengikuti `status`; klik memicu navigasi ke `/peta?prov={kode_bps}` |
| Blok Editorial (`about`, `how_it_works`) | Teks dari `GET /content`; langkah bernomor `1..N` dari pemecahan baris `body_md` | Badge nomor `bg-primary/10 text-primary`; teks `text-muted-foreground leading-relaxed` |
| Kartu `Sumber Data Resmi` & `Batasan Klaim` | Grid `sm:grid-cols-2` kartu `SourceItem` + `Alert` `content.limitations` | `--card`, `--muted/40`; tautan `/data#batasan` dengan garis bawah eksplisit |

## 5. Kosakata & Copy Bahasa Indonesia Baku

| Elemen UI | Salinan Baku | Sumber / Catatan |
|---|---|---|
| Navigasi Pill | `Beranda`, `Dasbor`, `Peta Beras`, `Analisis Wilayah`, `Distribusi`, `Data & Metodologi`, dropdown `Fitur Lain`, CTA `Unduh Laporan` | Menambah `Prediksi AI` hanya bila `GET /forecast` = `200`; `Tren Historis` bila `>= 2` tahun |
| Hero & Editorial | 100% dari `GET /api/v1/content` kunci `sdg2`, `hero`, `about`, `how_it_works`, `limitations` | Tanpa teks statis hardcode untuk narasi |
| Alt & Kredit Foto Hero | `alt="Hamparan sawah terasering hijau di Indonesia pada pagi hari"`, kredit kecil di pojok foto | Sesuai berkas lokal `apps/web/public/images/hero-terasering.webp` |
| Label 3 KPI Nasional | `Produksi Beras`, `Estimasi Kebutuhan Beras`, `Neraca Beras` | **Dilarang** memakai `stok` atau istilah berbahasa Inggris |
| Keterangan KPI | `Total 38 provinsi, data {tahun}`, `Penduduk × konsumsi per kapita`, `Surplus nasional` / `Defisit nasional` | `rice_balance_ton >= 0` |
| Sebaran Status | `Sebaran status:`, `Surplus {n}`, `Seimbang {n}`, `Defisit {n}`, `Rasio swasembada {nilai}` | Wajib `Seimbang` untuk status `balanced` |
| Bagian Sumber & Batasan | `Sumber Data Resmi`, `Tahun {tahun} · diperbarui {diperbarui}`, `Baca batasan lengkap` | Wajib mematuhi kamus istilah baku tanpa kata terlarang |

## 6. Interaksi, State & Aksesibilitas

- **Loading Skeleton:** menampilkan placeholder persegi membulat setinggi hero (`h-[420px]`), 3 blok KPI sejajar (`h-24`), dan 2 blok konten (`h-64`) agar mencegah pergeseran tata letak (CLS).
- **Empty / Partial Content:** bila salah satu key `content` (`about` atau `how_it_works`) kosong dari CMS, blok tersebut disembunyikan bersih tanpa kartu kosong; bila `sources` kosong, seksi sumber tidak dirender.
- **Error State:** jika `summary`, `content`, atau `sources` gagal, tampilkan `Alert` `variant="destructive"` berjudul `Gagal memuat halaman` dengan tombol `Coba lagi` yang memanggil ulang ketiganya (`refetch()`).
- **Responsif (`375px` / `768px` / `1280px`):** `375px` menumpuk KPI 1 kolom dan menyederhanakan pill navbar ke `Sheet` drawer; `768px` menata KPI 3 kolom dan pratinjau peta di bawah editorial; `1280px` menampilkan grid editorial + pratinjau peta berdampingan (`12` kolom: `7` + `5`).
- **Keyboard & Redundansi Non-Warna:** tombol pill navbar, kartu pratinjau peta, dan CTA memiliki `focus-visible` ring `2px solid var(--ring)`. Lencana status selalu memasangkan warna + ikon (`ArrowUpRight`, `Minus`, `ArrowDownRight`) + label (`Surplus`, `Seimbang`, `Defisit`).

## 7. Kontrak Data, API & Berkas Tersentuh

| Sumber / Berkas | Kontrak / Perubahan |
|---|---|
| `GET /api/v1/summary?tahun=` | `tahun`, `produksi_beras_ton`, `kebutuhan_beras_ton`, `rice_balance_ton`, `rasio_swasembada`, `jumlah_status` (`surplus`, `balanced`, `defisit`) |
| `GET /api/v1/content` | Daftar `ContentItem` (`key`, `title`, `body_md`): `sdg2`, `hero`, `about`, `how_it_works`, `limitations` |
| `GET /api/v1/sources` | Daftar `SourceItem` (`id`, `key`, `nama`, `instansi`, `tabel_resmi`, `tahun`, `diperbarui`, `url`) |
| `GET /api/v1/provinces?tahun=&limit=100` & `public/geo/provinsi-38.min.geojson` | Data pratinjau mini peta interaktif 38 provinsi |
| `apps/web/public/images/hero-terasering.webp` | Aset foto hero terasering berlisensi lokal (baru) |
| `apps/web/src/components/layout/LandingLayout.tsx` | Shell khusus landing dengan floating pill navbar (baru) |
| `apps/web/src/features/landing/LandingPage.tsx` | Refaktor visual editorial hero, KPI `Neraca Beras`, pratinjau peta mini |
