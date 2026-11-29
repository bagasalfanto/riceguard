---
scope: redesign/screen-admin-upload
canonical-for: ["cetak biru wizard upload versi baru admin", "validasi dry-run 5 aturan", "simpan draf versi dataset"]
sources: ["apps/web/src/features/admin/AdminUploadWizardPage.tsx", "apps/api/app/services/ingest.py", "apps/web/src/features/data/dataTransparencyData.ts", "docs/ROLES_WORKFLOW.md", "docs/api/endpoints-admin.md"]
last-verified: 2026-11-29
---

# Cetak Biru Layar Wizard Upload Versi Baru (`/admin/versi/baru`)

> Blueprint desain ulang untuk `AdminUploadWizardPage` (`apps/web/src/features/admin/AdminUploadWizardPage.tsx`). Rujukan pipeline ingest dan validasi: [Peran & Alur Kerja](../ROLES_WORKFLOW.md), [Endpoint Admin](../api/endpoints-admin.md), dan [Kamus Kosakata](../KAMUS_KOSAKATA.md).

## 1. Tujuan, Pengguna & Mode

- **Pengguna sasaran:** Admin pengelola dataset yang mengunggah bundel berkas mentah tahunan dari BPS dan Bapanas.
- **Tujuan layar:** Memandu admin melewati 4 langkah terstruktur (`Tahun & Catatan` → `Upload File` → `Validasi` → `Pratinjau & Simpan`) dengan validasi *dry-run* di server sebelum menulis ke Supabase Storage maupun database, sehingga versi baru tersimpan aman berstatus `Draf`.
- **Mode desain (`Operate`):** Alur bertahap deterministik dengan umpan balik validasi per-aturan dan pratinjau tabel padat sebelum komitmen penyimpanan.

## 2. Bayangan Hasil Visual

1. **Kepala Navigasi & Stepper:** Tautan `← Kembali ke Daftar Versi` ke `/admin/versi`, `<h1>` `"Upload Versi Dataset Baru"`, deskripsi singkat, lalu **Stepper Horizontal 4 Langkah** (`grid sm:grid-cols-4`). Langkah aktif memakai aksen border `--primary` + nomor lingkaran hijau hutan; langkah selesai memakai centang `Check` hijau `--status-surplus`; langkah mendatang tampil netral muted.
2. **Langkah 1 — Tahun & Catatan:** Satu kartu bersih berisi input angka `Tahun Dataset` (`2000–2100`, default `"2025"`), `Textarea` `Catatan Perubahan (Wajib)`, dan tombol kanan bawah `Lanjut ke Upload File →`.
3. **Langkah 2 — Upload File Mentah:** Grid 2x2 slot file berborder (`rounded-lg border p-4`) dengan badge `Wajib` (3 slot: `produksi`, `penduduk`, `konsumsi`) dan `Opsional` (1 slot: `referensi`). Setiap slot menerima `.csv` atau `.txt` (maksimal `2 MB` per berkas), menampilkan nama berkas + ukuran file jika valid, atau pesan galat merah inline bila format/ukuran ditolak.
4. **Langkah 3 — Hasil Validasi (Dry-Run):** Saat berjalan, tampil kartu pemrosesan berputar (`Loader2`). Setelah selesai, tampil banner ringkasan `Alert` (`Seluruh Aturan Wajib Validasi Lulus` atau `422 Validasi Data Gagal` / `413 Ukuran File Melebihi Batas`) diikuti 5 kartu aturan validasi (`jumlah_provinsi`, `nilai_positif`, `total_produksi`, `total_penduduk`, `perubahan_besar`) lengkap dengan badge `Lulus` / `Peringatan` / `Gagal` dan tabel key-value `formatValidationDetail()`.
5. **Langkah 4 — Pratinjau & Simpan Draf:**
   - Baris 4 KPI nasional (`Produksi Beras Nasional`, `Kebutuhan Beras Nasional`, `Neraca Beras`, `Rasio & Status Provinsi` menampilkan hitungan `Surplus`, `Seimbang`, `Defisit`).
   - Dua tab pratinjau bertinggi maksimal `440px` (`overflow-auto`): tab `Pratinjau Provinsi (38)` dan tab `Rekomendasi Distribusi (N)` (kolom `Dari (Surplus)`, `Ke (Defisit)`, `Alokasi`, `Jarak`, `Tutup Defisit`).
   - Footer aksi: `← Kembali ke Validasi` dan tombol primer `Simpan sebagai Draf`.

## 3. Wireframe Tata Letak (Desktop & Mobile)

### Desktop (`1280px` — Langkah 3/4)

```text
+--------------------+---------------------------------------------------+
| Sidebar Admin      | [<- Kembali ke Daftar Versi]                      |
|                    | Upload Versi Dataset Baru                         |
|                    |---------------------------------------------------|
|                    | (1) Tahun & Catatan | (2) Upload | [3] Validasi |4|
|                    |---------------------------------------------------|
|                    | Langkah 3: Hasil Validasi Data (Dry-Run)          |
|                    | +-----------------------------------------------+ |
|                    | | [OK] Seluruh Aturan Wajib Validasi Lulus      | |
|                    | | Ditemukan 38 provinsi dan N rekomendasi.      | |
|                    | +-----------------------------------------------+ |
|                    | | Jumlah Provinsi (jumlah_provinsi)     [Lulus] | |
|                    | | Nilai Positif (nilai_positif)         [Lulus] | |
|                    | | Total Produksi (total_produksi)       [Lulus] | |
|                    | | Total Penduduk (total_penduduk)       [Lulus] | |
|                    | | Perubahan Besar (perubahan_besar) [Peringatan]| |
|                    | +-----------------------------------------------+ |
|                    | [<- Ganti File] [Ulangi Validasi]   [Pratinjau ->]|
+--------------------+---------------------------------------------------+
```

### Mobile (`375px` — Langkah 2 & 4)

```text
+-----------------------------------+
| [=] [Sprout] Admin         [Tema] |
+-----------------------------------+
| [<- Daftar Versi]                 |
| Upload Versi Dataset Baru         |
| [1] Tahun  [2] File  [3] Val [4]  |
|-----------------------------------|
| Langkah 2: Upload File Mentah     |
| +-------------------------------+ |
| | Data Produksi Padi    [Wajib] | |
| | [Pilih File (.csv/.txt)]      | |
| +-------------------------------+ |
| | Data Penduduk (SUPAS) [Wajib] | |
| | [Pilih File (.csv/.txt)]      | |
| +-------------------------------+ |
| | Data Konsumsi Beras   [Wajib] | |
| | [Pilih File (.csv/.txt)]      | |
| +-------------------------------+ |
| | Referensi Provinsi [Opsional] | |
| | [Pilih File (.csv/.txt)]      | |
| +-------------------------------+ |
| [<- Kembali]    [Validasi Data ->]|
+-----------------------------------+
```

## 4. Anatomi Komponen & Pemetaan Token

| Komponen | Fungsi | Token & Tipografi |
|---|---|---|
| Stepper 4 langkah | `<ol aria-label="Tahapan upload">` | Aktif: `border-primary bg-primary/5`; selesai: `border-status-surplus/40 bg-status-surplus/5`; angka step `Public Sans` `600` |
| Kartu slot file (4 slot) | `<Input type="file" accept=".csv,.txt">` | Border `--border`, invalid `aria-invalid` `--destructive`, sukses `text-status-surplus` |
| Badge aturan validasi | `RuleStatusBadge` | `Lulus` (`--status-surplus`), `Peringatan` (`--status-balanced`), `Gagal` (`--destructive`) + ikon wajib |
| Kartu KPI pratinjau | 4 kolom ringkasan nasional | Angka `tabular-nums`, label `Neraca Beras`, status `Surplus`/`Seimbang`/`Defisit` |
| Tabel pratinjau | `Tabs` + `Table` (`max-h-[440px]`) | `kode_bps` & `urutan`: `JetBrains Mono`; angka ton/jiwa/km/persen: `tabular-nums` |

## 5. Kosakata & Copy Bahasa Indonesia Baku

- **Judul (`<h1>`):** `Upload Versi Dataset Baru`
- **4 Langkah Stepper:** `Tahun & Catatan`, `Upload File`, `Validasi`, `Pratinjau & Simpan`.
- **Slot file & batas:** Hanya `.csv` dan `.txt` (maksimal `2 MB` per berkas sesuai `MAX_UPLOAD_MB`; berkas `.xlsx` hanya tersedia pada fitur unduhan publik, bukan input ingest).
- **Aturan validasi & status:** `Lulus`, `Peringatan`, `Gagal`.
- **Metrik & status provinsi di Langkah 4:** `Produksi Beras Nasional`, `Kebutuhan Beras Nasional`, `Neraca Beras`, `Rasio & Status Provinsi` (`Surplus`, `Seimbang`, `Defisit`), kolom jarak `Jarak` (jarak garis lurus `km`).
- **Tombol simpan akhir:** `Simpan sebagai Draf` (saat proses: `Menyimpan Draf...`), toast sukses: `"Draf Tahun {tahun} v{version_no} berhasil disimpan."`.
- **Larangan wajib:** Nol kata terlarang untuk jalur pengiriman, tidak pernah menyebut `Neraca Beras` sebagai persediaan fisik, dan tidak memakai kata `Draft`, `Balanced`, atau `Rice balance` di label UI.

## 6. Interaksi, State & Aksesibilitas

1. **Validasi Klien Sebelum Request:**
   - Langkah 1: Tombol lanjut nonaktif bila tahun di luar `2000–2100` atau `notes.trim()` kosong.
   - Langkah 2: Memeriksa ekstensi `.csv`/`.txt` dan ukuran `<= 2 MB` seketika saat file dipilih; mengganti file otomatis mereset `validateResult`, `validateError`, dan `saveError`.
2. **State Validasi (`POST /versions/validate`):**
   - **Loading:** Panel berputar `"Memvalidasi dan menghitung pratinjau..."`.
   - **Error 422 (`VALIDATION_FAILED`):** `Alert` destruktif `"Validasi Data Gagal (422)"` + merender kartu per-aturan yang gagal dari `details.validasi.aturan`.
   - **Error 413 (`FILE_TOO_LARGE`) / 400 (`INVALID_PARAMS`):** `Alert` destruktif + rincian teknis dalam `<pre>` monospace bila tidak berbentuk array aturan.
   - **Aksi pemulihan:** Tombol `Ganti File` (kembali ke Langkah 2) dan `Ulangi Validasi`. Tombol `Lanjut ke Pratinjau` hanya aktif bila `validateResult.validasi.lulus === true`.
3. **Simpan Draf (`POST /versions`):** Jika gagal (mis. `503 STORAGE_UNAVAILABLE`), tampilkan `Alert` `"Gagal Menyimpan Draf"` + toast error tanpa menghilangkan pratinjau. Jika sukses, memanggil `invalidateDatasetQueries(queryClient, parsedTahun)` lalu mengarahkan ke `/admin/versi/${res.version.id}`.
4. **Responsif & Keyboard:** Stepper berubah dari 1 kolom (`375px`) ke 4 kolom (`sm+`); tabel pratinjau menggunakan scroll internal horizontal + vertikal dengan `aria-label` pada seluruh input dan tombol.

## 7. Kontrak Data, API & Berkas Tersentuh

| Aspek | Kontrak Eksak |
|---|---|
| Path URL | `/admin/versi/baru` (child di dalam `AdminLayout`) |
| Endpoint Dry-Run | `POST /api/v1/admin/versions/validate` (multipart: `tahun`, `produksi`, `penduduk`, `konsumsi`, `referensi?`) → `200 AdminValidateResponse` atau `422 VALIDATION_FAILED` / `413 FILE_TOO_LARGE` / `400 INVALID_PARAMS` |
| Endpoint Simpan Draf | `POST /api/v1/admin/versions` (multipart + `notes` wajib) → `201 AdminCreateVersionResponse` (unggah Storage `raw-uploads/<tahun>/<version_id>/<nama_file>`, tulis `DatasetVersion(draft)` + 38 `ProvinceStat` + `DistributionRecommendation` + `AuditLog("upload")`) |
| Error Tambahan | `503 STORAGE_UNAVAILABLE` bila `SUPABASE_SERVICE_ROLE_KEY` belum terkonfigurasi |
| Berkas Implementasi | `apps/web/src/features/admin/AdminUploadWizardPage.tsx`, `apps/api/app/routers/admin/versions.py`, `apps/api/app/services/ingest.py` |
