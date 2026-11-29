---
scope: redesign/screen-analisis-daftar
canonical-for: ["blueprint halaman daftar wilayah /analisis", "tabel 38 provinsi TanStack Table", "tab peringkat wilayah"]
sources: ["apps/web/src/features/analysis/AnalisisListView.tsx", "apps/web/src/features/analysis/CitizenOverviewCard.tsx", "apps/web/src/features/analysis/HetPriceCheckerCard.tsx", "apps/web/src/features/analysis/analysisData.ts", "docs/api/endpoints-public.md", "docs/KAMUS_KOSAKATA.md"]
last-verified: 2026-11-29
---

# Blueprint Layar: Analisis Wilayah — Daftar & Peringkat (`/analisis`)

> Spesifikasi desain ulang untuk `AnalisisListView` pada path `/analisis`. Merujuk pada [token desain](./01-design-tokens.md), [kosakata baku](./02-bahasa-kosakata.md), dan [shell analitik](./03-shell-navigasi-peta.md).

## 1. Tujuan, Pengguna & Mode

- **Pengguna sasaran:** analis data, staf dinas ketahanan pangan provinsi, dan peneliti yang perlu memfilter, mengurutkan, serta membandingkan angka mentah 38 provinsi secara presisi.
- **Mode interaksi:** **Operate-Tabular** di dalam `AppShellLayout` — kepadatan tabel tinggi yang tetap lapang dan mudah dipindai dengan perataan kanan `tabular-nums`, kontrol sortir server-side, dan pencarian instan.
- **Tujuan utama:**
  1. Menyediakan bilah **Panduan Warga & Cek Harga Wajar** (`?warga=`) di atas tabel untuk memilih provinsi dan langsung melihat `CitizenOverviewCard` (bahasa awam) serta `HetPriceCheckerCard` (perbandingan harga vs HET Kepbadan No. 299/2025).
  2. Menyediakan tabel lengkap 38 provinsi dengan filter nama/`kode_bps` (`?q=`), status (`?status=`), dan pulau (`?pulau=`), serta sortir 7 kolom melalui API.
  3. Menyediakan tampilan peringkat visual (`?tab=ranking&by=...`) untuk membandingkan selisih besaran antar seluruh 38 provinsi pada indikator `produksi`, `kebutuhan`, atau `balance`.
  4. Mengantar pengguna menuju detail rumus terisi tiap provinsi di `/analisis/:kode`.

## 2. Bayangan Hasil Visual

Di dalam `AppShellLayout` (dengan menu `Analisis Wilayah` tersorot limau pada bilah samping), kanvas terbuka oleh header editorial ringkas: judul `Analisis Wilayah 38 Provinsi` berhuruf `Manrope`, subjudul penjelas bahwa pengguna bisa mengklik baris untuk melihat rincian rumus, serta lencana kanan `38 provinsi · v1`. Halaman ini tidak dibebani `LimitationBanner` permanen di atas agar tabel 10 kolom mendapat ruang vertikal maksimal.

Tepat di bawah judul terdapat dua tab berpils halus (`Tabel 38 Provinsi` dan `Peringkat Wilayah`). Saat tab `Tabel 38 Provinsi` aktif, bilah kontrol filter tampil sebagai satu strip kartu datar bersih: kolom pencarian berkaca pembesar (`Cari nama atau kode BPS (mis: 31)...`), pemilih `Status` (`Semua status`, `Surplus`, `Seimbang`, `Defisit`), pemilih `Pulau`, dan tombol `Reset filter` yang hanya muncul saat filter aktif.

Di bawah bilah filter berdiri kartu tabel utama bertepi `1px` dengan latar kepala baris lembut (`--muted/50`). Setiap baris terasa terstruktur: kolom `Provinsi` memasangkan nama tegas dan subteks `BPS {kode_bps}` berhuruf `JetBrains Mono`; kolom angka (`Penduduk`, `Konsumsi/kapita`, `Produksi`, `Kebutuhan`, `Neraca Beras`, `Rasio`) rata kanan dengan `tabular-nums`; kolom `Neraca Beras` memberi tanda `+`/`−` dan warna semantik hijau/terakota; kolom `Status` menampilkan pil berikon (`↗ Surplus`, `— Seimbang`, `↘ Defisit`). Hover baris memberi sorotan hangat halus dan kursor penunjuk.

Saat tab `Peringkat Wilayah` (`?tab=ranking`) dipilih, kartu tunggal menampilkan 3 tombol pemilih indikator di kanan atas (`Produksi Tertinggi`, `Kebutuhan Terbesar`, `Neraca Beras Tertinggi` dengan tombol aktif beraksen `--accent-lime`), diikuti 38 baris peringkat berurutan. Tiap baris berisi lingkaran nomor peringkat, nama provinsi, batang kemajuan horizontal proporsional terhadap nilai absolut maksimum (`--status-surplus` untuk positif, `--status-defisit` untuk negatif), dan nilai berton di ujung kanan.

## 3. Wireframe Tata Letak (Desktop & Mobile)

### Desktop (`1280px`)

```text
+---------------+-------------------------------------------------------------------+
| [AppShell]    | [YearSelect: Data 2025]                                   [Tema]  |
|  RiceGuard    +-------------------------------------------------------------------+
|               |  Analisis Wilayah 38 Provinsi                 [38 provinsi · v1]  |
| > Analisis    |  Perbandingan produksi, konsumsi, kebutuhan & neraca 38 provinsi. |
|   Wilayah     |                                                                   |
|               |  [ (Tabel 38 Provinsi) | Peringkat Wilayah ]                      |
|               |                                                                   |
|               |  +-[Bilah Filter]-----------------------------------------------+ |
|               |  | [🔍 Cari nama / kode BPS...] [Status v] [Pulau v] [Reset]    | |
|               |  +--------------------------------------------------------------+ |
|               |                                                                   |
|               |  +-[Tabel 38 Provinsi (TanStack Table)]-------------------------+ |
|               |  | # | Provinsi^ | Pulau | Penduduk^ | Konsumsi | Prod^ | Keb^  | |
|               |  |   |           |       |           |          | Neraca^|Rasio^| |
|               |  |---+-----------+-------+-----------+----------+-------+-------| |
|               |  | 1 | Jawa Timur| Jawa  | 41.919.900| 77,2 kg  | 6.082 | ...   | |
|               |  |   | BPS 35    |       |           |          | +2,8jt| ↗ Surp| |
|               |  +--------------------------------------------------------------+ |
|                                                                                   |
|  Tab ?tab=ranking:                                                                |
|  +-[Peringkat 38 Provinsi]----[(Produksi Tertinggi)(Kebutuhan)(Neraca Beras)]---+ |
|  | (1) Jawa Timur     [========================================] +6.082.xxx ton | |
|  | (2) Jawa Tengah    [===================================     ] +5.341.xxx ton | |
|  +------------------------------------------------------------------------------+ |
+---------------+-------------------------------------------------------------------+
```

### Mobile (`375px`)

```text
+---------------------------------------+
| [=] RiceGuard    [2025] [Lap.] [Tema] |
+---------------------------------------+
| Analisis Wilayah 38 Provinsi [38 v1]  |
| [ (Tabel 38 Prov) | Peringkat ]       |
| +-----------------------------------+ |
| | [🔍 Cari nama atau kode BPS...]   | |
| | [Status v] [Pulau v]              | |
| +-----------------------------------+ |
| +-----------------------------------+ |
| | Kartu / Tabel Scroll-X 38 Prov:   | |
| | 1. Jawa Timur (BPS 35) [↗ Surplus]| |
| |    Prod: ... · Keb: ...           | |
| |    Neraca: +... ton · Rasio: ...% | |
| +-----------------------------------+ |
+---------------------------------------+
```

## 4. Anatomi Komponen & Pemetaan Token

| Komponen | Perilaku & Struktur | Pemetaan Token |
|---|---|---|
| `Tabs` (`tabel` / `ranking`) | Menyimpan tab aktif di `?tab=ranking` (default `tabel` menghapus parameter) | Trigger aktif memakai `--accent-lime` & `--accent-lime-foreground` |
| Bilah Pencarian & Filter | Input pencarian (`debounce 300ms` -> `?q=`), tombol hapus `X`, select `?status=`, select `?pulau=`, tombol `Reset filter` | Input `--background` / `--border`, fokus `--ring` |
| `SortButton` (7 kolom) | Mengubah `?sort=` (`provinsi`, `penduduk`, `produksi`, `kebutuhan`, `balance`, `rasio`, `peringkat`) & `?order=` (`asc`/`desc`) | Ikon aktif `--primary`; label aktif `--foreground` |
| TanStack `Table` (10 kolom) | `#`, `Provinsi` + `BPS {kode_bps}`, `Pulau`, `Penduduk`, `Konsumsi/kapita`, `Produksi`, `Kebutuhan`, `Neraca Beras`, `Rasio`, `Status` | `kode_bps` memakai `JetBrains Mono`; angka kanan `Public Sans tabular-nums`; status `tampilanStatus()` |
| Daftar `Peringkat Wilayah` | Tombol `?by=produksi\|kebutuhan\|balance`; batang proporsional terhadap `maxAbsRanking` | Batang positif `--status-surplus`, negatif `--status-defisit`; hover baris `--muted/40` |

## 5. Kosakata & Copy Bahasa Indonesia Baku

| Elemen | Salinan Baku | Catatan / Larangan |
|---|---|---|
| Judul Halaman (`<h1>`) | `Analisis Wilayah 38 Provinsi` | Menggantikan judul lama berbahasa Inggris |
| Tab & Indikator | `Tabel 38 Provinsi`, `Peringkat Wilayah`; `Produksi Tertinggi`, `Kebutuhan Terbesar`, `Neraca Beras Tertinggi` | Menggantikan `Regional Ranking` & `Rice Balance tertinggi` |
| Header Kolom Tabel | `#`, `Provinsi`, `Pulau`, `Penduduk`, `Konsumsi/kapita`, `Produksi`, `Kebutuhan`, `Neraca Beras`, `Rasio`, `Status` | **Dilarang** `Rice Balance` atau `stok` |
| Status | `Surplus`, `Seimbang`, `Defisit` | `balanced` wajib tampil `Seimbang` |
| Kosong Filter | `Tidak ada provinsi yang cocok` — `Ubah kata kunci pencarian atau reset filter untuk melihat seluruh 38 provinsi.` + tombol `Tampilkan semua provinsi` | — |

## 6. Interaksi, State & Aksesibilitas

- **Loading Skeleton:** tab tabel menampilkan `Skeleton` header (`h-10`) + tubuh tabel (`h-72`); tab peringkat menampilkan 3+ baris `Skeleton h-8`.
- **Empty State:** jika pencarian/filter menghasilkan `0` baris, kartu kosong menawarkan satu klik `Tampilkan semua provinsi` untuk mereset `q`, `status`, dan `pulau`.
- **Error State:** error `/provinces` menampilkan `Alert` destruktif `Gagal memuat data provinsi` + `Coba lagi`; error `/rankings` menampilkan `Gagal memuat peringkat` + `Coba lagi`.
- **Responsif (`375px` / `768px` / `1280px`):** pada `375px`, tabel dibungkus horizontal scroll atau dirender sebagai daftar kartu ringkas per provinsi dengan kolom penting (`Provinsi`, `Neraca Beras`, `Rasio`, `Status`) agar tidak memotong angka; `768px` memakai `overflow-x-auto` dengan kolom `Provinsi` lengket di kiri (`sticky left-0`); `1280px` menampilkan seluruh 10 kolom tanpa scroll horizontal.
- **Keyboard & Redundansi Non-Warna:** tombol sortir dapat difokuskan via keyboard (`<button type="button">`); status selalu memakai ikon (`ArrowUpRight`, `Minus`, `ArrowDownRight`) + teks; nilai `Neraca Beras` menyertakan tanda eksplisit `+` / `−` selain warna.

## 7. Kontrak Data, API & Berkas Tersentuh

| Sumber / Berkas | Kontrak / Perubahan |
|---|---|
| `GET /api/v1/provinces` | Query: `tahun?`, `status?`, `pulau?`, `q?`, `sort?` (`provinsi\|penduduk\|produksi\|kebutuhan\|balance\|rasio\|peringkat`), `order?` (`asc\|desc`), `limit=100` |
| `GET /api/v1/rankings` | Query: `by` (`produksi\|kebutuhan\|balance`), `tahun?`, `limit=38`; mengembalikan `items[{ peringkat, kode_bps, provinsi, nilai }]` |
| Parameter URL | `?tahun=`, `?tab=ranking`, `?q=`, `?status=`, `?pulau=`, `?sort=`, `?order=`, `?by=` |
| `apps/web/src/features/analysis/AnalisisListView.tsx` | Pembaruan H1 `Analisis Wilayah 38 Provinsi`, tab `Peringkat Wilayah`, label `Neraca Beras` & `Seimbang`, tampilan mobile |
| `apps/web/src/features/analysis/analysisData.ts` | Tetap menggunakan `useAnalysisProvinces`, `usePulauOptions`, `useAnalysisRankings` |
