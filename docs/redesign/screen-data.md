---
scope: redesign/screen-data
canonical-for: ["blueprint layar /data", "transparansi data validasi unduhan metodologi dan batasan"]
sources: ["apps/web/src/features/data/DataPage.tsx", "apps/web/src/features/data/dataTransparencyData.ts", "docs/api/endpoints-public.md", "docs/KAMUS_KOSAKATA.md"]
last-verified: 2026-11-29
---

# Blueprint Layar: Data & Metodologi (`/data`)

> Spesifikasi desain ulang halaman **Data & Metodologi** (`DataPage`) pada `AppShellLayout`. Rujukan kontrak API: [endpoints-public.md](../api/endpoints-public.md); rujukan kosakata: [KAMUS_KOSAKATA.md](../KAMUS_KOSAKATA.md).

## 1. Tujuan, Pengguna & Mode

- **Pengguna utama:** auditor data, peneliti akademis, pengembang eksternal, serta pembaca umum yang memeriksa asal sumber resmi, status validasi mutu, rumus perhitungan, dan batasan klaim sebelum mengutip angka RiceGuard.
- **Pertanyaan yang dijawab:** Versi dataset mana yang sedang `Dipublikasikan`, apakah 5 aturan validasi otomatis lulus, di mana mengunduh data terproses (CSV/Excel) atau berkas sumber mentah, apa sumber instansi resminya, bagaimana rumus serta algoritma *greedy v1* bekerja, dan apa batasan klaimnya?
- **Mode interaksi:** **Inspect + Export** — halaman dokumen analitik panjang yang tertata rapi dengan 6 jangkar hash persisten (`#versi`, `#validasi`, `#unduhan`, `#sumber`, `#metodologi`, `#batasan`) sehingga tautan dari `LimitationBanner` (`/data#batasan`) menggulir tepat ke sasaran.
- **Batasan wajib:** mempertahankan keutuhan 6 anchor hash, pesan jujur `503 STORAGE_UNAVAILABLE` ketika bucket penyimpanan mentah belum aktif, serta konsistensi header ekspor CSV/XLSX.

## 2. Bayangan Hasil Visual

1. **Shell & Tajuk Transparansi:** Dalam `AppShellLayout` (`sidebar` kiri dengan menu `Data & Metodologi` bersorotan `--accent-lime` + `AppUtilityBar`), tajuk `Manrope` **Data & Metodologi** tampil bersama lencana konteks (`Transparansi Data`, `Tahun {tahun}`, `Versi v{version_no}`) dan kotak pemilih tahun aktif di sisi kanan. Di bawah tajuk terdapat bilah navigasi jangkar 6 pil (`Info Versi`, `Validasi Data`, `Pusat Unduhan`, `Sumber Data`, `Metodologi`, `Batasan Klaim`) dengan posisi lengket ringan atau jarak gulir `scroll-mt-20` agar kepala seksi tidak tertutup utility bar.
2. **Seksi `#versi` & `#validasi`:** `#versi` menampilkan kartu identitas dataset `Dipublikasikan` dengan 4 kotak metadata berlatar hangat (`Versi Dipublikasikan`, `Tanggal Publish`, `Dipublikasikan Oleh`, `Catatan Perubahan`). `#validasi` menampilkan lencana status keseluruhan (`Lulus Validasi` / `Perlu Perhatian` / `Gagal`) dan daftar 5 kartu aturan validasi (`jumlah_provinsi`, `total_produksi`, `total_penduduk`, `nilai_positif`, `perubahan_besar`) lengkap dengan kode aturan dalam `JetBrains Mono`, ringkasan manusiawi bebas `[object Object]`, serta tabel kecil `dl` berisi nilai pembanding `tabular-nums`.
3. **Seksi `#unduhan` & `#sumber`:** `#unduhan` menata 3 kartu sejajar (`lg:grid-cols-3`): **Dataset Provinsi** (tombol `Unduh CSV` primer & `Unduh Excel (.xlsx)` outline), **Rekomendasi Distribusi** (`Unduh CSV` & `Unduh Excel (.xlsx)`), dan **File Sumber Mentah** berisi daftar berkas allowlisted berikon unduh per item, ditambah tombol `Laporan PDF Siap Cetak` → `/laporan`. `#sumber` menyajikan tabel bersih daftar sumber (`Kunci` dalam `JetBrains Mono`, `Nama Sumber`, `Instansi`, `Tabel Resmi`, `Tahun`, `Diperbarui`, `Tautan` eksternal aman `http/https`).
4. **Seksi `#metodologi` & `#batasan`:** `#metodologi` memadukan narasi dinamis dari `GET /content` (`key=methodology`), 3 kartu rumus blok `JetBrains Mono` (`Kebutuhan Beras`, `Neraca Beras`, `Rasio Swasembada`), serta 2 kartu sejajar: klasifikasi ambang FAO 1999 (`Surplus`, `Seimbang`, `Defisit`) dan 4 langkah bernomor **Algoritma Pencocokan Distribusi (Greedy v1)**. Penutup `#batasan` memakai kartu berbingkai ambar hangat (`--status-balanced`) dengan ikon `AlertTriangle` agar terlihat menonjol saat pengguna melompat dari `LimitationBanner`.

## 3. Wireframe Tata Letak (Desktop & Mobile)

### Desktop (`1280px`)

```text
+----------------+----------------------------------------------------------------------+
| Sidebar 256px  | [AppUtilityBar: YearSelect | Tahun 2025 v1 | Tema | Unduh Laporan] |
| ...            +----------------------------------------------------------------------+
| - Tren Hist.   | [Transparansi Data] [Tahun 2025] [Versi v1]        Tahun aktif: [2025] |
| > Data & Met.* | Data & Metodologi                                                    |
| - Prediksi AI  | [Info Versi] [Validasi] [Unduhan] [Sumber] [Metodologi] [Batasan]    |
|                +----------------------------------------------------------------------+
|                | #versi: Informasi Pembaruan Data                        [Dipublikas.]|
|                | [Versi v1] | [Tgl Publish] | [Dipublikasikan Oleh] | [Catatan]       |
|                +----------------------------------------------------------------------+
|                | #validasi: Validasi Data Otomatis                    [Lulus Validasi]|
|                | [5/5 aturan lulus: jumlah_provinsi .. perubahan_besar + detail dl]    |
|                +----------------------------------------------------------------------+
|                | #unduhan: Pusat Unduhan Data           [Laporan PDF Siap Cetak ->]   |
|                | [Dataset Provinsi: CSV/XLSX] | [Rekomendasi: CSV/XLSX] | [File Mentah]|
|                +----------------------------------------------------------------------+
|                | #sumber: Tabel Sumber Data Resmi (Kunci, Nama, Instansi, Tabel, URL) |
|                +----------------------------------------------------------------------+
|                | #metodologi: [Narasi /content] + [3 Kartu Rumus] + [FAO & Greedy v1] |
|                +----------------------------------------------------------------------+
|                | #batasan: [!] Batasan Klaim (Highlight Ambar)                        |
+----------------+----------------------------------------------------------------------+
```

### Mobile (`375px`)

```text
+-----------------------------------+
| [=] RiceGuard  [2025 v]  [Unduh]  |
+-----------------------------------+
| Data & Metodologi                 |
| [Pil Anchor wrap 2 baris]         |
+-----------------------------------+
| #versi (4 kotak stack 1 kolom)    |
+-----------------------------------+
| #validasi (5 kartu aturan stack)  |
+-----------------------------------+
| #unduhan (3 kartu ekspor stack)   |
+-----------------------------------+
| #sumber (tabel gulir horizontal)  |
+-----------------------------------+
| #metodologi (rumus + FAO stack)   |
+-----------------------------------+
| #batasan (kartu ambar penuh)      |
+-----------------------------------+
```

## 4. Anatomi Komponen & Pemetaan Token

| Seksi / Komponen | Peran | Token Utama |
|---|---|---|
| Bilah Anchor 6 Pil (`nav`) | Lompat halus ke `#versi`..`#batasan` | `--card`, `--border`, `--accent-lime` (pil terpilih/aktif) |
| Kartu `#versi` | Metadata publikasi (`version_no`, `published_at`, `published_by_nama`, `notes`) | `--card`, `--muted`, `--status-surplus-fg` |
| Panel `#validasi` | 5 aturan + `VALIDATION_STYLE` (`Lulus`/`Peringatan`/`Gagal`) | `--status-surplus-fg`, `--status-balanced-fg`, `--destructive` |
| `ExportDatasetCard` (×2) + Kartu Mentah | Tombol unduhan CSV/XLSX & raw storage | `--card`, `--primary`, `--border` |
| Tabel `#sumber` | Daftar `SourceItem` dari `/sources` | `--card`, `--muted`, `--primary` (tautan eksternal) |
| Kartu `#metodologi` & `#batasan` | Rumus `JetBrains Mono`, FAO 1999, Greedy v1, alert batasan | `--card`, `--muted`, `--status-balanced` (`/4` latar `#batasan`) |

## 5. Kosakata & Copy Bahasa Indonesia Baku

- **Judul halaman (`<h1>`):** `Data & Metodologi` (menggantikan `Data & Methodology`).
- **Label 6 navigasi jangkar:** `Info Versi`, `Validasi Data`, `Pusat Unduhan`, `Sumber Data`, `Metodologi`, `Batasan Klaim`.
- **Status versi & validasi:** `Dipublikasikan` (menggantikan `Published` pada badge UI), `Versi Dipublikasikan` (bukan `Versi Aktif`), `Lulus`, `Peringatan`, `Gagal`, `Lulus Validasi`, `Perlu Perhatian`.
- **Metrik & status wilayah:** **Neraca Beras** (menggantikan `Rice Balance`; identifier teknis `rice_balance_ton` tetap dipakai di contoh rumus & nama kolom CSV), `Surplus`, `Seimbang` (menggantikan `Balanced`), `Defisit`.
- **Penjelasan algoritma & batasan:** tetap konsisten menyebut **jarak garis lurus** (Haversine) dan **alur alokasi** tanpa kata terlarang penunjuk jalur logistik maupun kata `stok` untuk menyebut `rice_balance_ton`.

## 6. Interaksi, State & Aksesibilitas

1. **Deep-link Hash Scroll:** `useEffect` memantau `location.hash` dan loading ketiga query utama, lalu memanggil `scrollIntoView({ behavior: "smooth", block: "start" })` pada `#versi`, `#validasi`, `#unduhan`, `#sumber`, `#metodologi`, atau `#batasan`.
2. **Alur Unduhan & Kunci Ganda:** `downloadingKey` mencegah unduhan paralel bersamaan; tombol aktif menampilkan `Loader2` + `aria-busy="true"`; sukses memicu toast Sonner; gagal `503 STORAGE_UNAVAILABLE` menampilkan `Alert` informatif (bukan merah fatal) yang menyarankan unduhan CSV/Excel tetap bisa dipakai.
3. **Loading Skeleton:** `#versi` (4 `Skeleton` `h-20`), `#validasi` (5 `Skeleton` `h-24`), `#unduhan` file mentah (4 `Skeleton` `h-10`), `#sumber` (`Skeleton` `h-56`), `#metodologi` (`Skeleton` `h-44` + 3 `h-32`), `#batasan` (`Skeleton` `h-36`).
4. **Empty & Error State:** Setiap seksi memakai `SectionRetryAlert` terisolasi dengan tombol `Coba lagi` agar kegagalan satu endpoint (mis. `/sources`) tidak melumpuhkan unduhan atau metodologi.
5. **Responsif & Aksesibilitas:** Breakpoint `375px` (1 kolom), `768px` (2 kolom untuk kartu versi & rumus), `1280px` (3 kolom pusat unduhan & 4 kolom metadata versi). Seluruh aturan validasi memakai kombinasi ikon (`CheckCircle2`, `AlertTriangle`, `XCircle`), badge teks, dan warna.

## 7. Kontrak Data, API & Berkas Tersentuh

- **Endpoint utama:**
  - `GET /api/v1/meta/years` → daftar tahun `Dipublikasikan`.
  - `GET /api/v1/validation?tahun=` → `ValidationResponse` (metadata versi, `lulus`, `diperiksa_pada`, 5 `aturan[]`, `source_files[]`).
  - `GET /api/v1/sources` → `SourceItem[]`.
  - `GET /api/v1/content?keys=methodology,limitations` → `ContentItem[]`.
  - `GET /api/v1/exports/{provinces,recommendations}.{csv,xlsx}?tahun=` + `GET /api/v1/exports/raw/{nama_file}?tahun=`.
- **Berkas implementasi target (tahap kode nanti):**
  - `apps/web/src/features/data/DataPage.tsx`
  - `apps/web/src/features/data/dataTransparencyData.ts`
