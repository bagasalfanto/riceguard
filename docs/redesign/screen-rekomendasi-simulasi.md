---
scope: redesign/screen-rekomendasi-simulasi
canonical-for: ["blueprint layar /rekomendasi/simulasi", "tab simulasi skenario"]
sources: ["apps/web/src/features/recommendations/RekomendasiPage.tsx", "apps/web/src/features/recommendations/SimulationTab.tsx", "apps/web/src/features/recommendations/AllocationExplorer.tsx", "apps/web/src/features/recommendations/recommendationsData.ts", "docs/api/endpoints-public.md", "docs/KAMUS_KOSAKATA.md"]
last-verified: 2026-11-29
---

# Blueprint Layar: Simulasi Skenario (`/rekomendasi/simulasi`)

> Spesifikasi desain ulang tab **Simulasi Skenario** (`SimulationTab`) di dalam `RekomendasiPage` pada `AppShellLayout`. Rujukan kontrak API: [endpoints-public.md](../api/endpoints-public.md); rujukan kosakata: [KAMUS_KOSAKATA.md](../KAMUS_KOSAKATA.md).

## 1. Tujuan, Pengguna & Mode

- **Pengguna utama:** analis kebijakan ketahanan pangan, pengambil keputusan daerah, dan peneliti yang menguji sensitivitas alokasi beras terhadap perubahan parameter sebelum menyusun rekomendasi kajian.
- **Pertanyaan yang dijawab:** Bagaimana perubahan ambang swasembada, batas pelepasan surplus, batas jarak garis lurus maksimum, pengecualian pemasok/penerima, atau guncangan produksi/konsumsi memengaruhi status provinsi, total ton dialokasikan, beban ton·km, dan sisa defisit yang belum tertutup?
- **Mode interaksi:** **Simulate + Compare** — panel kontrol 8 parameter terstruktur dengan umpan balik angka presisi dan tautan skenario dapat-dibagikan (`?ambang=`, `?surplus=`, `?jarak=`, `?x_pemasok=`, `?x_penerima=`, `?prod=`, `?konsumsi=`), diikuti perbandingan eksplisit terhadap versi resmi.
- **Batasan wajib:** `LimitationBanner` tetap menempel di puncak layar; simulasi dihitung *on-the-fly* di memori server (`POST /api/v1/recommendations/simulate`) tanpa menulis database maupun cache, dan tombol `Optimal` tetap dinonaktifkan (`Belum diimplementasikan`).

## 2. Bayangan Hasil Visual

1. **Shell & Konteks Tab:** Berada di dalam `AppShellLayout` (`sidebar` kiri dengan menu `Rekomendasi` aktif bersorotan `--accent-lime`) + `AppUtilityBar` + `LimitationBanner`. Di bawah tajuk **Rekomendasi Distribusi & Simulasi**, pil tab **Simulasi Skenario** tampil aktif dengan aksen `--accent-lime` dan teks `--accent-lime-foreground`.
2. **Panel Parameter Simulasi (Blok Kontrol Atas):** Kartu utama (`--card`) berheader ikon `SlidersHorizontal` bertajuk **Parameter Simulasi Skenario** serta lencana `Tahun {tahun}`. Di dalamnya tersusun tiga lapis kontrol yang rapi:
   - *Baris 1 (4 Slider Grid `xl:grid-cols-4`):* **Ambang swasembada** (`0,80–1,00`, default `0,90`), **Persentase surplus dilepas** (`10%–100%`, default `100%`), **Jarak maksimum** (dilengkapi `Switch` aktif/nonaktif `Tanpa batas` vs `100–4.000 km`, langkah `50 km`, default aktif `500 km`), dan **Perubahan konsumsi nasional** (`−20%` hingga `+20%`, default `0%`). Track aktif slider memakai warna `--primary` / `--accent-lime` dengan lencana nilai `tabular-nums` di sudut kanan atas tiap kartu kecil.
   - *Baris 2 (2 Daftar Pengecualian `lg:grid-cols-2`):* **Kecualikan pemasok (provinsi surplus)** dan **Kecualikan penerima (provinsi defisit)**, masing-masing berupa daftar gulir `max-h-48` dengan tombol `Bersihkan`, penghitung `{terpilih}/{total}`, kotak centang aksesibel, dan nilai absolut neraca beras (`--status-surplus` / `--status-defisit`).
   - *Baris 3 (Penyesuaian Produksi & Mode Algoritma `lg:grid-cols-12`):* Kolom kiri (`lg:col-span-8`) berisi **Perubahan produksi per provinsi** (`−50%` hingga `+50%`) dengan tombol `+ Tambah provinsi`, baris dropdown + slider + lencana bertanda (`+` hijau / `−` merah) + tombol hapus; kolom kanan (`lg:col-span-4`) berisi **Mode algoritma** (`Greedy v1` aktif dengan `aria-pressed="true"` dan tombol `Optimal` ter-disable dengan tooltip `"Belum diimplementasikan"`).
   - *Bilah Aksi Bawah:* `Jalankan simulasi` (tombol primer forest green `--primary`), `Reset ke default`, dan `Salin link skenario` (toast Sonner).
3. **Kartu Perbandingan Resmi & `AllocationExplorer`:** Sebelum simulasi dijalankan, tampil kartu ajakan tenang berpanduan jelas. Setelah `POST /recommendations/simulate` sukses, di bawah `Alert` pengingat non-logistik tampil **Perbandingan dengan Rekomendasi Resmi** berisi 4 kartu delta (`Selisih Volume (Delta Ton)`, `Selisih Ton·Km`, `Provinsi Berubah Status`, `Defisit Belum Tertutup`), daftar pil transisi status (`Surplus`/`Seimbang`/`Defisit`), tabel **Defisit Tidak Tertutup**, lalu komponen `AllocationExplorer` lengkap (4 KPI, peta `esri-light` + `FlowLines`, tabel, dan `Sheet` detail).

## 3. Wireframe Tata Letak (Desktop & Mobile)

### Desktop (`1280px`)

```text
+----------------+----------------------------------------------------------------------+
| Sidebar 256px  | [AppUtilityBar: YearSelect | Tahun 2025 v1 | Tema | Unduh Laporan] |
| ...            +----------------------------------------------------------------------+
| > Rekomendasi* | [!] Neraca Beras = produksi - konsumsi, bukan stok. Baca batasan ->  |
|                +----------------------------------------------------------------------+
|                | Rekomendasi Distribusi & Simulasi        [Tahun 2025 · v1] [Non-log] |
|                | [ Rekomendasi Resmi | (Simulasi Skenario*) ]                         |
|                +----------------------------------------------------------------------+
|                | Parameter Simulasi Skenario                             [Tahun 2025] |
|                | [Ambang 0,90] [Surplus 100%] [Jarak: Off/km] [Konsumsi 0%]           |
|                | [Kecualikan Pemasok (0/n)]       | [Kecualikan Penerima (0/m)]       |
|                | [Perubahan Produksi Provinsi (+Tambah)] | [Mode: Greedy v1* | Optimal] |
|                | [> Jalankan simulasi]  [Reset ke default]  [Salin link skenario]     |
|                +----------------------------------------------------------------------+
|                | Perbandingan dengan Rekomendasi Resmi       [Identik / Delta KPI x4] |
|                | [Perubahan Status Provinsi]      | [Tabel Defisit Tidak Tertutup]    |
|                +----------------------------------------------------------------------+
|                | [AllocationExplorer: 4 KPI + Peta Hasil Simulasi + Tabel + Sheet]    |
+----------------+----------------------------------------------------------------------+
```

### Mobile (`375px`)

```text
+-----------------------------------+
| [=] RiceGuard  [2025 v]  [Unduh]  |
+-----------------------------------+
| [!] Neraca bukan stok. Batasan -> |
+-----------------------------------+
| [Rekomendasi Resmi | Simulasi*]   |
+-----------------------------------+
| Parameter Simulasi Skenario       |
| [Slider Ambang Swasembada]        |
| [Slider Surplus Dilepas]          |
| [Switch + Slider Jarak Maksimum]  |
| [Slider Perubahan Konsumsi]       |
| [List Kecualikan Pemasok]         |
| [List Kecualikan Penerima]        |
| [Perubahan Produksi Per Provinsi] |
| [Mode: Greedy v1* | Optimal]      |
| [Jalankan simulasi] (full width)  |
| [Reset ke default] [Salin link]   |
+-----------------------------------+
| Perbandingan Resmi (KPI 1 kolom)  |
| Peta Hasil Simulasi + Tabel       |
+-----------------------------------+
```

## 4. Anatomi Komponen & Pemetaan Token

| Komponen | Peran | Token Utama |
|---|---|---|
| Kartu Parameter (`Card`) | Wadah 8 parameter skenario & tombol eksekusi | `--card`, `--muted` (`/20` kotak parameter), `--border` |
| `Slider` & `Switch` | Kontrol `ambang_swasembada`, `persen_surplus_dilepas`, `jarak_maks_km`, `perubahan_konsumsi_persen`, `perubahan_produksi` | `--primary`, `--accent-lime` (indikator fokus/aktif), `--ring` |
| `ProvinceCheckboxList` (×2) | Pengecualian pemasok & penerima | `--background`, `--primary` (`/10` baris terpilih), `--status-surplus-fg`, `--status-defisit-fg` |
| Pemilih `Mode algoritma` | `Greedy v1` aktif & `Optimal` nonaktif + `Tooltip` | `--primary`, `--muted-foreground` |
| `SimulationComparisonCard` | 4 kartu delta, pil transisi status, tabel defisit sisa | `--card`, `--status-surplus-fg`, `--status-defisit-fg`, `--status-balanced-fg` |
| `AllocationExplorer` | 4 KPI simulasi, peta `esri-light` + `FlowLines`, tabel, `Sheet` | Sama dengan [screen-rekomendasi.md](./screen-rekomendasi.md) |

## 5. Kosakata & Copy Bahasa Indonesia Baku

- **Tajuk kartu & tombol:** `Parameter Simulasi Skenario`, `Jalankan simulasi`, `Menjalankan simulasi...`, `Reset ke default`, `Salin link skenario`, `Tambah provinsi`.
- **Label 8 parameter:** `Ambang swasembada`, `Persentase surplus dilepas`, `Jarak maksimum` (`Tanpa batas`), `Perubahan konsumsi nasional`, `Kecualikan pemasok (provinsi surplus)`, `Kecualikan penerima (provinsi defisit)`, `Perubahan produksi per provinsi`, `Mode algoritma` (`Greedy v1`, `Optimal` dengan tooltip `Belum diimplementasikan`).
- **Label hasil perbandingan:** `Perbandingan dengan Rekomendasi Resmi`, `Identik dengan resmi`, `Selisih Volume (Delta Ton)`, `Selisih Ton·Km`, `Provinsi Berubah Status`, `Defisit Belum Tertutup`, `Perubahan Status Provinsi`, `Defisit Tidak Tertutup`, `Peta Hasil Simulasi ({tahun})`, `Daftar Rekomendasi Simulasi`.
- **Status & metrik:** `Surplus`, `Seimbang` (bukan `Balanced`), `Defisit`, **Neraca Beras** (bukan `stok`), **alur alokasi**, dan **jarak garis lurus** (tanpa kata terlarang penunjuk jalur logistik).
- **Toast Sonner:** `"Link skenario berhasil disalin ke papan klip"` / fallback `"URL skenario telah diperbarui pada bilah alamat"`.

## 6. Interaksi, State & Aksesibilitas

1. **Deep-link Query Params:** `parseSimulationSearchParams` membaca `?ambang=`, `?surplus=`, `?jarak=`, `?x_pemasok=`, `?x_penerima=`, `?prod=` (`kode:persen`), dan `?konsumsi=`; nilai di luar batas diklem otomatis ke `SIMULATION_LIMITS`. `writeSimulationSearchParams` hanya menulis parameter non-default agar URL tetap ringkas.
2. **State Awal (Belum Dijalankan):** Menampilkan kartu informasi `"Belum ada hasil simulasi yang ditampilkan"` dengan petunjuk menjalankan skenario.
3. **Loading Skeleton:** Saat `provincesQuery.isLoading`, kedua `ProvinceCheckboxList` menampilkan 4 baris `Skeleton` `h-6`. Saat `simulationMutation.isPending`, tombol menampilkan `Loader2` berputar dan area hasil menampilkan `Skeleton` kartu perbandingan (`h-48`), 4 `Skeleton` KPI (`h-24`), peta (`h-[460px]`), dan tabel (`h-72`).
4. **Empty & Error State:** Bila skenario menghasilkan 0 pasangan, `AllocationExplorer` menampilkan `"Tidak ada pasangan alur alokasi yang terbentuk dengan kombinasi parameter simulasi ini."`. Bila API gagal (termasuk `400 INVALID_PARAMS`), tampil `Alert` destruktif dengan `extractApiErrorMessage` (termasuk `details.alasan`) dan tombol `Coba lagi`.
5. **Responsif & Aksesibilitas:** Semua `Slider` memakai `aria-label` deskriptif dan kontrol keyboard panah bawaan Radix; tombol ikon hapus baris produksi punya `aria-label`; penanda perubahan nilai memakai awalan tanda (`+` / `−`) dan ikon panah `ArrowUpRight` / `ArrowDownRight` selain warna.

## 7. Kontrak Data, API & Berkas Tersentuh

- **Endpoint utama:**
  - `POST /api/v1/recommendations/simulate?version_id=` dengan body JSON `SimulationRequest` (`tahun?`, `ambang_swasembada` `0.80..1.00`, `persen_surplus_dilepas` `10..100`, `jarak_maks_km` `null | 100..4000`, `kecualikan_pemasok[]`, `kecualikan_penerima[]`, `perubahan_produksi{}`, `perubahan_konsumsi_persen` `-20..20`, `mode: "greedy_v1"`) → `SimulationResponse` (`rekomendasi[]`, `provinsi[]`, `ringkasan`, `banding_resmi`).
  - `GET /api/v1/provinces?tahun=` → daftar 38 provinsi awal untuk opsi pengecualian & penyesuaian produksi.
- **Berkas implementasi target (tahap kode nanti):**
  - `apps/web/src/features/recommendations/RekomendasiPage.tsx`
  - `apps/web/src/features/recommendations/SimulationTab.tsx`
  - `apps/web/src/features/recommendations/AllocationExplorer.tsx`
  - `apps/web/src/features/recommendations/recommendationsData.ts`
