---
scope: redesign/screen-laporan
canonical-for: ["blueprint layar /laporan", "paritas cetak browser laporan.html"]
sources: ["apps/web/src/features/reports/LaporanPage.tsx", "apps/web/src/features/reports/reportsData.ts", "apps/api/app/templates/reports/laporan.html", "apps/api/app/services/pdf.py", "docs/adr/0003-laporan-pdf-dicetak-browser.md", "docs/api/endpoints-public.md", "docs/KAMUS_KOSAKATA.md"]
last-verified: 2026-11-29
---

# Blueprint Layar: Laporan & Ekspor (`/laporan` + `laporan.html`)

> Spesifikasi desain ulang halaman **Laporan & Ekspor** (`LaporanPage`) pada `AppShellLayout` serta paritas visual dokumen cetak A4 [laporan.html](../../apps/api/app/templates/reports/laporan.html) sesuai [ADR 0003](../adr/0003-laporan-pdf-dicetak-browser.md). Rujukan kontrak API: [endpoints-public.md](../api/endpoints-public.md).

## 1. Tujuan, Pengguna & Mode

- **Pengguna utama:** pejabat dinas pangan, perencana Bapanas, penyusun laporan rapat, dan peneliti yang membutuhkan berkas siap-cetak (PDF via dialog cetak browser) atau data mentah terstruktur (CSV/Excel) lengkap dengan stempel versi dan sumber data.
- **Pertanyaan yang dijawab:** Jenis laporan apa saja yang tersedia, format apa yang didukung per jenis, apakah versi dataset sudah terkonfirmasi sebelum mencetak, dan seperti apa struktur isi serta footer A4 yang tercetak?
- **Mode interaksi:** **Configure + Export + Print Parity** — langkah bernomor berurutan di kolom kiri (`1. Pilih Jenis Laporan`, `2. Pilih Provinsi` kondisional, `Konfirmasi Versi Dataset`, `Unduh Laporan`) berdampingan dengan kolom kanan lengket `KartuPreviewLaporan` (`380px`).
- **Batasan wajib:** mematuhi [ADR 0003](../adr/0003-laporan-pdf-dicetak-browser.md) — tidak ada rendering PDF di server; tombol `Cetak / Simpan PDF` membuka `GET /api/v1/reports/{jenis}.html` di tab baru yang memicu `window.print()`, tanpa nomor halaman `Halaman X / Y`, dan menjaga paritas penuh simbol `[+]`/`[=]`/`[-]` serta arsiran Matplotlib `///`/`...`/`xxx`.

## 2. Bayangan Hasil Visual

1. **Shell & Tajuk `/laporan`:** Dalam `AppShellLayout` (`AppUtilityBar` + tombol CTA `Unduh Laporan` tersorot `--accent-lime` di sidebar/header), tajuk `Manrope` **Laporan & Ekspor** tampil dengan lencana `Tahun {tahun}` dan `v{version_no}` serta `TahunSelector` sinkron `useTahun`.
2. **Kolom Kiri (Konfigurator 2×2 & Aksi):**
   - *Langkah 1:* Grid 2×2 empat kartu pilih interaktif (`aria-pressed`), kartu aktif berbingkai `--primary` + tanda centang `CheckCircle2` + lencana format tersedia (`PDF`, `CSV`, `Excel`) dan lencana `Wajib pilih provinsi` khusus laporan wilayah: (1) **Laporan Ketahanan Beras Nasional** (`nasional`, `PDF`), (2) **Laporan Analisis Wilayah** (`provinsi`, `PDF`), (3) **Laporan Surplus–Defisit** (`surplus-defisit`, `PDF`, `CSV`, `Excel`), (4) **Laporan Rekomendasi Distribusi** (`rekomendasi`, `PDF`, `CSV`, `Excel`).
   - *Langkah 2 (Kondisional `jenis === "provinsi"`):* Combobox pencari `PencariProvinsi` dengan pencarian instan nama/`kode_bps` dan lencana status (`Surplus`, `Seimbang`, `Defisit`) per opsi.
   - *Langkah 3 & 4:* Kartu konfirmasi versi (`BannerVersiDataset`) menampilkan status `Dipublikasikan`, waktu terbit, penerbit, dan catatan sumber; di bawahnya berderet tombol primer `Cetak / Simpan PDF` (`--primary`), serta `Unduh CSV` dan `Unduh Excel` (saat didukung).
3. **Kolom Kanan (`KartuPreviewLaporan`, `380px`):** Kartu kertas mini pratinjau menampilkan daftar seksi tercetak (`CheckCircle2`), kotak `Metadata Footer Laporan` (`Versi Dataset`, `Tanggal Cetak`, `Sumber Data`, `Batasan Klaim`), dan catatan panduan cetak grayscale A4.
4. **Paritas Cetak HTML (`laporan.html` & `pdf.py`):** Saat tab baru terbuka, bilah atas `.cetak-bar` (`display: none` di `@media print`) menawarkan tombol cadangan `Cetak / Simpan PDF`. Dokumen berlatar putih bersih `@page { size: A4 portrait; margin: 12mm 12mm 18mm 12mm; }` menampilkan header identitas RiceGuard + pil versi, grid 4 kartu KPI, peta & grafik PNG Matplotlib `Agg` berarsir (`///` hijau `[+] Surplus`, `...` kuning `[=] Seimbang`, `xxx` merah `[-] Defisit`), tabel angka `tabular-nums`, footer metadata sumber/batasan, dan `.footer-cetak` persisten di tiap halaman cetak via `position: fixed`.

## 3. Wireframe Tata Letak (Desktop & Mobile)

### Desktop (`1280px` — Halaman `/laporan` & Tab Cetak `laporan.html`)

```text
+----------------+----------------------------------------+-------------------------+
| Sidebar 256px  | Laporan & Ekspor   [Tahun 2025] [v1]   | Tahun aktif: [2025 v]   |
| ...            +----------------------------------------+-------------------------+
| [Unduh Lap.*]  | 1. Pilih Jenis Laporan                 | Pratinjau Isi & Footer  |
|                | +------------------+-----------------+ | Seksi yang disertakan:  |
|                | | Ketahanan Nas.*  | Analisis Wilayah| | [v] KPI Nasional ...    |
|                | | [PDF]            | [PDF] [WajibPrv]| | [v] Peta Surplus-Defisit|
|                | +------------------+-----------------+ | [v] Top-5 & Pulau       |
|                | | Surplus-Defisit  | Rekomendasi     | | ----------------------- |
|                | | [PDF][CSV][Excel]| [PDF][CSV][Excl]| | Metadata Footer:        |
|                | +------------------+-----------------+ | Versi: v1 (2025)        |
|                | 2. Pilih Provinsi (jika Wilayah)       | Sumber: BPS & Bapanas   |
|                | [Cari provinsi / kode BPS...        v] | Batasan: ...            |
|                | 3. Konfirmasi Versi Dataset [v1][2025] | [Printer] A4 grayscale  |
|                | 4. [Cetak / Simpan PDF] [CSV] [Excel]  |                         |
+----------------+----------------------------------------+-------------------------+

Tab Cetak A4 (laporan.html):
[cetak-bar (screen only): (Cetak / Simpan PDF) · Pilih Save as PDF]
--------------------------------------------------------------------
RiceGuard · Ketahanan Beras Indonesia    | Dataset v1 · 2025
H1 Judul Laporan · Tahun 2025            | Cetak: 29-11-2026
[KPI 1] [KPI 2] [KPI 3] [KPI 4: [+] S / [=] Seimb / [-] D]
[Peta PNG Agg: hatch /// ... xxx]  [Grafik Bar PNG Agg]
[Tabel Data tabular-nums]          [Footer Metadata + .footer-cetak]
```

### Mobile (`375px`)

```text
+-----------------------------------+
| [=] RiceGuard  [2025 v]  [Unduh*] |
+-----------------------------------+
| Laporan & Ekspor   Tahun aktif    |
+-----------------------------------+
| 1. Pilih Jenis Laporan (stack 1x) |
|    [Ketahanan Beras Nasional*]    |
|    [Analisis Wilayah]             |
|    [Surplus-Defisit]              |
|    [Rekomendasi Distribusi]       |
| 2. Pilih Provinsi (bila Wilayah)  |
| 3. Konfirmasi Versi Dataset       |
| 4. [Cetak / Simpan PDF]           |
|    [Unduh CSV]  [Unduh Excel]     |
+-----------------------------------+
| Pratinjau Isi & Footer Laporan    |
+-----------------------------------+
```

## 4. Anatomi Komponen & Pemetaan Token

| Komponen | Peran | Token / Gaya Utama |
|---|---|---|
| `KartuPilihLaporan` (×4) | Pilihan 4 `JenisLaporan` + badge format | Terpilih `--primary` (`border-primary bg-primary/5`) atau `--accent-lime`; nonaktif `--card` |
| `PencariProvinsi` | Combobox dropdown pencari `kode_bps` / nama | `--background`, `--popover`, `--accent`, `--ring` |
| `BannerVersiDataset` | Konfirmasi versi sebelum tombol unduh aktif | `--card`, `--status-surplus-fg`, `--destructive` (bila error) |
| `PanelUnduhan` | Tombol `Cetak / Simpan PDF`, `Unduh CSV`, `Unduh Excel` | `--primary` (PDF utama), `--border` (`outline` CSV/Excel) |
| `KartuPreviewLaporan` | Pratinjau daftar seksi & footer metadata | `--card`, `--muted` (`/40`), `--status-surplus-fg` |
| `laporan.html` + `pdf.py` | Halaman cetak A4 netral tinggi kontras (ramah B&W) | Latar `#ffffff`, tinta `#0f172a`, badge `[+]`/`[=]`/`[-]`, hatch `///`/`...`/`xxx` |

## 5. Kosakata & Copy Bahasa Indonesia Baku

- **Judul halaman (`<h1>`):** `Laporan & Ekspor` (menggantikan `Report & Export`).
- **Judul 4 jenis laporan (UI & `laporan.html`):**
  1. `Laporan Ketahanan Beras Nasional` (`jenis: "nasional"`, menggantikan `National Rice Security Report`).
  2. `Laporan Analisis Wilayah` (`jenis: "provinsi"`, menggantikan `Regional Analysis Report`).
  3. `Laporan Surplus–Defisit` (`jenis: "surplus-defisit"`, menggantikan `Surplus-Deficit Report`).
  4. `Laporan Rekomendasi Distribusi` (`jenis: "rekomendasi"`, menggantikan `Distribution Recommendation Report`).
- **Status & metrik (UI & cetak):** `Surplus`, `Seimbang` (menggantikan `Balanced` di UI dan `status_label` pada `pdf.py`!), `Defisit`, dan **Neraca Beras** (menggantikan `Rice Balance` pada label KPI/sumbu cetak; field API `rice_balance_ton` tetap).
- **Keterangan cetak & alokasi:** `Cetak / Simpan PDF`, `Unduh CSV`, `Unduh Excel`, **alur alokasi**, **jarak garis lurus** (tanpa kata terlarang penunjuk jalur logistik maupun `stok`).

## 6. Interaksi, State & Aksesibilitas

1. **Penjaga Pra-Unduh:** Semua tombol unduh dinonaktifkan (`baseDisabled`) selama `validasiQuery` memuat, gagal, atau saat `jenis === "provinsi"` namun `kodeBps` belum dipilih (menampilkan `Alert` `"Pemilihan provinsi diperlukan"`).
2. **Alur Cetak Tab Baru:** `bukaLaporanCetak` membuka `/api/v1/reports/{jenis}.html` tanpa fitur `noopener` agar bisa mendeteksi blokir popup, lalu me-null-kan `jendela.opener` demi keamanan; nama berkas PDF disuplai oleh `<title>` `riceguard-laporan-{jenis}-{tahun}-v{version_no}`.
3. **Loading, Empty & Error State:** `BannerVersiDataset` memakai 2 `Skeleton` saat loading dan `Alert` destruktif + `Coba lagi` bila metadata versi gagal; `PencariProvinsi` menampilkan `Skeleton` `h-9` saat memuat atau `Alert` + `Coba lagi` jika gagal; pencarian combobox kosong menampilkan `"Tidak ada provinsi yang cocok."`.
4. **Aksesibilitas & Redundansi Cetak:** `KartuPilihLaporan` memakai `aria-pressed`; `PencariProvinsi` mendukung `Escape`, klik luar, `aria-expanded`, `aria-haspopup="listbox"`, dan `role="option"`. Pada hasil cetak `laporan.html`, warna tidak pernah berdiri sendiri karena didampingi simbol `[+]`/`[=]`/`[-]`, border berbeda (`solid`/`dashed`/`double`), serta arsiran Matplotlib (`///`, `...`, `xxx`).

## 7. Kontrak Data, API & Berkas Tersentuh

- **Endpoint utama:**
  - `GET /api/v1/reports/{jenis}.html?tahun=&kode_bps=&version_id=` (`jenis` ∈ `nasional | provinsi | surplus-defisit | rekomendasi`; `provinsi` wajib `kode_bps`).
  - `GET /api/v1/exports/provinces.csv` & `.xlsx` (untuk `surplus-defisit`).
  - `GET /api/v1/exports/recommendations.csv` & `.xlsx` (untuk `rekomendasi`).
  - `GET /api/v1/meta/years`, `GET /api/v1/validation?tahun=`, `GET /api/v1/provinces?tahun=`, `GET /api/v1/sources`, `GET /api/v1/content?keys=methodology,limitations`.
- **Berkas implementasi target (tahap kode nanti):**
  - `apps/web/src/features/reports/LaporanPage.tsx`
  - `apps/web/src/features/reports/reportsData.ts`
  - `apps/api/app/templates/reports/laporan.html` & `apps/api/app/services/pdf.py` (penyelarasan label `Seimbang` & `Neraca Beras` bila disetujui di siklus implementasi)
