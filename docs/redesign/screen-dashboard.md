---
scope: redesign/screen-dashboard
canonical-for: ["blueprint halaman dasbor /dashboard", "strip KPI nasional", "grafik perbandingan & kontribusi pulau"]
sources: ["apps/web/src/features/dashboard/DashboardPage.tsx", "apps/web/src/features/dashboard/dashboardData.ts", "docs/api/endpoints-public.md", "docs/KAMUS_KOSAKATA.md"]
last-verified: 2026-11-29
---

# Blueprint Layar: Dasbor Utama (`/dashboard`)

> Spesifikasi desain ulang untuk `DashboardPage` pada path publik `/dashboard`. Mengikuti [token desain](./01-design-tokens.md), [kosakata baku](./02-bahasa-kosakata.md), dan [shell analitik](./03-shell-navigasi-peta.md).

## 1. Tujuan, Pengguna & Mode

- **Pengguna sasaran:** analis ketahanan pangan, pembuat kebijakan kementerian/pemda, dan peneliti yang membutuhkan gambaran agregat nasional serta anomali antarprovinsi dalam satu layar.
- **Mode interaksi:** **Editorial-Explore** di dalam `AppShellLayout` — memadukan ketegasan angka makro (`4` KPI + `delta_tahun_sebelumnya`) dengan visualisasi 38 provinsi yang langsung menautkan pengguna ke halaman detail provinsi.
- **Tujuan utama:**
  1. Menyajikan total produksi, estimasi kebutuhan, `Neraca Beras`, rasio swasembada, dan distribusi status (`Surplus`, `Seimbang`, `Defisit`) untuk tahun terpilih (`?tahun=`).
  2. Memvisualisasikan kesenjangan produksi vs kebutuhan dan peringkat `Neraca Beras` di seluruh 38 provinsi tanpa kehilangan keterbacaan di layar sempit.
  3. Menunjukkan porsi produksi per klaster pulau dan daftar 5 teratas untuk 4 indikator utama sebagai pintasan ke `/analisis/:kode`.

## 2. Bayangan Hasil Visual

`DashboardPage` dibuka dalam `AppShellLayout`: bilah samping kiri berwarna mineral hangat (`256px` terbuka / `72px` ringkas) menyorot menu `Dasbor` dengan pil hijau limau (`--accent-lime`), sementara bilah utilitas tipis di atas kanvas menampilkan pemilih tahun (`YearSelect`), lencana versi (`v1`), dan sakelar tema. Tepat di bawah bilah utilitas membentang `LimitationBanner` satu baris dengan latar hangat halus dan tautan tegas `Baca batasan lengkap`.

Di kanvas utama (`max-w-7xl`), tajuk `Dasbor Ketahanan Beras Nasional` (`Manrope`, `24px–30px`) duduk di atas empat kartu KPI sejajar dengan batas tipis `1px` dan ruang bernapas lega. Kartu keempat (`Sebaran Status Provinsi`) menonjolkan rasio `17 / 1 / 20` beserta tiga lencana tautan berikon arah (`↗ Surplus 17`, `— Seimbang 1`, `↘ Defisit 20`) yang bisa diklik untuk langsung memfilter `/analisis`. Jika data tahun sebelumnya tersedia (`delta_tahun_sebelumnya !== null`), panah delta kecil muncul di samping angka utama.

Di bagian tengah, kartu lebar penuh menampilkan grafik batang ganda `Produksi vs Kebutuhan per Provinsi` (38 provinsi urut produksi menurun) dengan palet hijau hutan (`--status-surplus`) vs terakota (`--status-defisit`) di atas kanvas bersih dan pengguliran horizontal mulus di mobile. Di bawahnya berjajar dua kartu sejajar: sebelah kiri grafik batang divergen `Neraca Beras per Provinsi` (warna batang mengikuti `status`, bukan tanda angka, sehingga Kalimantan Barat tampil kuning-amber `Seimbang`), sebelah kanan grafik batang bertumpuk 100% `Kontribusi Produksi per Pulau` bergradasi 5 langkah hijau (`--seq-1..5`) lengkap dengan daftar 7 pulau dan 3 provinsi penyumbang terbesarnya.

Di baris bawah, 4 kartu daftar `Peringkat Teratas` (`Produksi Tertinggi`, `Kebutuhan Terbesar`, `Surplus Tertinggi`, `Defisit Terbesar`) merangkum 5 besar tiap kategori dengan angka kanan `tabular-nums` dan hover lembut menuju `/analisis/:kode`.

## 3. Wireframe Tata Letak (Desktop & Mobile)

### Desktop (`1280px`)

```text
+---------------+-------------------------------------------------------------------+
| [AppShell]    | [YearSelect: Data 2025]  [Versi v1]                       [Tema]  |
|  RiceGuard    +-------------------------------------------------------------------+
|  -----------  | [!] Neraca = produksi - estimasi konsumsi, bukan stok aktual. ... |
| > Dasbor      +-------------------------------------------------------------------+
|   Peta Beras  |  Dasbor Ketahanan Beras Nasional                                  |
|   Analisis    |  Gambaran nasional produksi dan kebutuhan beras 38 prov, 2025.    |
|   Distribusi  |                                                                   |
|   Rekomendasi |  +--------------+ +--------------+ +--------------+ +-----------+ |
|   Tren*       |  | Produksi     | | Kebutuhan    | | Neraca Beras | | Status    | |
|   Data        |  | 34.690.959 t | | 24.819.269 t | | +9.871.690 t | | 17/1/20   | |
|   Prediksi*   |  | [delta %]    | | [delta %]    | | Rasio 1,3977 | | [S][S][D] | |
|  -----------  |  +--------------+ +--------------+ +--------------+ +-----------+ |
|  [Unduh Lap.] |                                                                   |
|               |  +--------------------------------------------------------------+ |
|               |  | Produksi vs Kebutuhan per Provinsi (38 prov, scroll X min680)| |
|               |  | [BarChart: Produksi (--status-surplus) & Kebutuhan]        | |
|               |  +--------------------------------------------------------------+ |
|               |  +------------------------------+ +-----------------------------+ |
|               |  | Neraca Beras per Provinsi    | | Kontribusi per Pulau (100%) | |
|               |  | [Diverging BarChart status]  | | [Stacked 100% + 7 pulau]    | |
|               |  +------------------------------+ +-----------------------------+ |
|               |  +------------+ +-------------+ +-------------+ +---------------+ |
|               |  | Top 5 Prod | | Top 5 Keb   | | Top 5 Surp  | | Top 5 Defisit | |
|               |  +------------+ +-------------+ +-------------+ +---------------+ |
|               |  Catatan rekonsiliasi: Jumlah 38 baris = ... (selisih ... ton)    |
+---------------+-------------------------------------------------------------------+
```

### Mobile (`375px`)

```text
+---------------------------------------+
| [=] RiceGuard    [2025] [Lap.] [Tema] |
+---------------------------------------+
| [!] Neraca = produksi - konsumsi...   |
+---------------------------------------+
| Dasbor Ketahanan Beras Nasional         |
| Gambaran nasional 38 provinsi, 2025.  |
| +-----------------------------------+ |
| | Produksi Beras Nasional           | |
| +-----------------------------------+ |
| | Estimasi Kebutuhan Nasional       | |
| +-----------------------------------+ |
| | Neraca Beras Nasional             | |
| +-----------------------------------+ |
| | Sebaran Status: [S 17][Sb 1][D 20]| |
| +-----------------------------------+ |
| +-----------------------------------+ |
| | Produksi vs Kebutuhan (scroll ->) | |
| +-----------------------------------+ |
| | Neraca Beras per Provinsi         | |
| +-----------------------------------+ |
| | Kontribusi per Pulau (stack + ul) | |
| +-----------------------------------+ |
| | Peringkat (stack 4 kartu)         | |
| +-----------------------------------+ |
+---------------------------------------+
```

## 4. Anatomi Komponen & Pemetaan Token

| Komponen | Perilaku & Struktur | Pemetaan Token |
|---|---|---|
| `LimitationBanner` | Wajib di bagian teratas kanvas utama; menaut ke `/data#batasan` | `--muted/60`, ikon `AlertTriangle`, teks `12px–14px` |
| `KartuKpi` (4 kartu) | Grid `sm:grid-cols-2 lg:grid-cols-4`; menampilkan delta `ArrowUpRight` / `ArrowDownRight` jika `delta_tahun_sebelumnya !== null` | `--card`, `--border`; nilai `Manrope`/`Public Sans` `tabular-nums`; delta `--status-surplus` / `--status-defisit` |
| Kartu Sebaran Status | Angka `surplus / balanced / defisit` + 3 `<Link>` badge ke `/analisis?status={st}&tahun={t}` | `tampilanStatus(st).kelas` (`Surplus`, `Seimbang`, `Defisit`) + ikon |
| `GrafikProduksiKebutuhan` | Recharts `BarChart` (`height: 340`, `min-width: max(680px, N * 28px)` dalam `overflow-x-auto`) | Batang Produksi `--status-surplus`, Kebutuhan `--status-defisit`, axis `juta ton` |
| `GrafikBalance` | Recharts `BarChart` (`height: 340`) urut `rice_balance_ton` menurun; `<Cell>` memakai `status`, bukan tanda angka | `--status-surplus`, `--status-balanced`, `--status-defisit` |
| `GrafikPulau` | 100% stacked bar (`height: 110`) + daftar `sm:grid-cols-2` 7 pulau (`porsi_produksi`, `jumlah_provinsi`, top 3 provinsi) | `--seq-1` s.d. `--seq-5` (dipetakan per indeks pulau) |
| `DaftarPeringkat` (×4) | 4 panggilan `useRankings(by, tahun, 5)` untuk `produksi`, `kebutuhan`, `surplus`, `defisit` | Hover `--accent`; angka `tabular-nums`; tiap baris menaut ke `/analisis/{kode_bps}` |

## 5. Kosakata & Copy Bahasa Indonesia Baku

| Elemen | Salinan Baku | Catatan / Larangan |
|---|---|---|
| Judul Halaman (`<h1>`) | `Dasbor Ketahanan Beras Nasional` | Menggantikan judul berbahasa Inggris lama |
| Subjudul | `Gambaran nasional produksi dan kebutuhan beras {jumlah} provinsi, data {tahun}.` | Konsisten dengan `summary.tahun` |
| 4 Judul KPI | `Produksi Beras Nasional`, `Estimasi Kebutuhan Nasional`, `Neraca Beras Nasional`, `Provinsi Surplus / Seimbang / Defisit` | **Dilarang** `stok`; **wajib** `Seimbang` dan `Neraca Beras` |
| Judul Grafik | `Produksi vs Kebutuhan per Provinsi`, `Neraca Beras per Provinsi`, `Kontribusi Produksi per Pulau` | Deskripsi grafik balance: `Warna mengikuti status provinsi, bukan tanda neraca.` |
| Judul 4 Peringkat | `Produksi Tertinggi`, `Kebutuhan Terbesar`, `Surplus Tertinggi`, `Defisit Terbesar` | Tanpa istilah terlarang (lihat [kosakata baku](./02-bahasa-kosakata.md)) |
| Catatan Rekonsiliasi | `Jumlah {jumlah} baris provinsi = {totalProduksi} produksi (selisih {selisih} dari ringkasan) dan {totalKebutuhan} kebutuhan.` | Transparansi pembulatan `summary` vs 38 baris |

## 6. Interaksi, State & Aksesibilitas

- **Loading Skeleton:** menampilkan `LimitationBanner`, skeleton judul (`h-8 w-56`), 4 skeleton KPI (`h-24`), dan skeleton area grafik (`h-80`). Tiap kartu `DaftarPeringkat` memiliki skeleton mandiri (`h-32`).
- **Empty / Partial State:** bila `delta_tahun_sebelumnya` bernilai `null` (misalnya hanya 1 tahun `published`), komponen `Delta` tidak dirender tanpa ruang kosong canggung. Nilai kosong menampilkan `"—"`.
- **Error State:** kegagalan `summary` atau `provinces` menampilkan `Alert` destruktif `Gagal memuat dasbor` + tombol `Coba lagi` yang me-refetch kedua query.
- **Responsif (`375px` / `768px` / `1280px`):** grafik 38 provinsi membungkus `BarChart` dalam kontainer `overflow-x-auto` agar label miring `-45deg` tidak bertumpuk di `375px`; `768px` memakai 2 kolom KPI & peringkat; `1280px` membuka 4 kolom penuh di dalam main pane `AppShellLayout`.
- **Keyboard & Redundansi Non-Warna:** `ChartContainer` membungkus tiap grafik dengan `<figure role="group" aria-label={...}>` dan `accessibilityLayer` Recharts aktif. Lencana status menyertakan ikon arah + teks `Surplus`/`Seimbang`/`Defisit`.

## 7. Kontrak Data, API & Berkas Tersentuh

| Sumber / Berkas | Kontrak / Perubahan |
|---|---|
| `GET /api/v1/summary?tahun=` | `produksi_beras_ton`, `kebutuhan_beras_ton`, `rice_balance_ton`, `rasio_swasembada`, `jumlah_status`, `delta_tahun_sebelumnya`, `pulau_breakdown` |
| `GET /api/v1/provinces?tahun=&limit=100` | Array 38 `ProvinceItem` untuk 2 grafik provinsi & daftar 3 provinsi teratas per pulau |
| `GET /api/v1/rankings?by={by}&tahun=&limit=5` | `by` dalam `produksi`, `kebutuhan`, `surplus`, `defisit`; mengembalikan `{ peringkat, kode_bps, provinsi, nilai }` |
| `apps/web/src/features/dashboard/DashboardPage.tsx` | Pembaruan H1 `Dasbor Ketahanan Beras Nasional`, label `Neraca Beras` & `Seimbang`, adopsi kartu/spacing `AppShellLayout` |
| `apps/web/src/features/dashboard/dashboardData.ts` | Tetap memakai `useSummary`, `useProvinces`, `useRankings` tanpa rumus di frontend |
