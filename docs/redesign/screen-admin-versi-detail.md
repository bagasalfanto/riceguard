---
scope: redesign/screen-admin-versi-detail
canonical-for: ["cetak biru detail versi dataset admin", "editor provinsi draf", "aksi siklus hidup versi"]
sources: ["apps/web/src/features/admin/AdminVersionDetailPage.tsx", "apps/web/src/features/admin/adminData.ts", "docs/ROLES_WORKFLOW.md", "docs/api/endpoints-admin.md"]
last-verified: 2026-11-29
---

# Cetak Biru Layar Detail Versi Dataset (`/admin/versi/:id`)

> Blueprint desain ulang untuk `AdminVersionDetailPage` (`apps/web/src/features/admin/AdminVersionDetailPage.tsx`). Rujukan siklus hidup versi dan kontrak endpoint: [Peran & Alur Kerja](../ROLES_WORKFLOW.md), [Endpoint Admin](../api/endpoints-admin.md), dan [Kamus Kosakata](../KAMUS_KOSAKATA.md).

## 1. Tujuan, Pengguna & Mode

- **Pengguna sasaran:** Admin pengelola dataset yang meninjau detail versi tertentu, mengoreksi angka provinsi pada versi `Draf`, memvalidasi dampak perhitungan ulang global, serta menjalankan aksi siklus hidup (`Publish`, `Rollback`, `Duplikat`, `Hapus Draf`, `Hitung Ulang`).
- **Tujuan layar:** Menjadi pusat kendali satu versi dataset (`draft`, `published`, atau `archived`) dengan inspeksi 38 provinsi, rekomendasi alokasi distribusi, 5 aturan validasi + file mentah, dan riwayat edit manual (`province_stat_edits`).
- **Mode desain (`Operate`):** Kepadatan data tinggi yang tetap tertib, pembedaan tegas antara versi `Draf` yang dapat disunting dan versi `Dipublikasikan`/`Diarsipkan` yang terkunci, serta dialog konfirmasi eksplisit untuk aksi berisiko tinggi.

## 2. Bayangan Hasil Visual

1. **Header & Identitas Versi:** Tautan `← Kembali ke Daftar Versi`, diikuti `<h1>` `"Tahun {tahun} · v{version_no}"` (`Manrope`), badge status (`Draf` / `Dipublikasikan` / `Diarsipkan`), badge validasi (`Validasi Lulus` / `Validasi Gagal`), catatan versi, serta metadata waktu dibuat dan waktu dipublikasikan.
2. **Bilah Aksi Siklus Versi (`Card`):** Menampilkan deskripsi status dan tombol aksi sesuai status versi:
   - Jika **`Draf`**: `Hitung Ulang` (`outline`), `Preview Publik` (`outline`, membuka `/dashboard?version_id={id}&tahun={tahun}` di tab baru), `Publish` (`primary`, aktif hanya jika `validasi.lulus`), dan `Hapus Draf` (`destructive`).
   - Jika **`Diarsipkan`**: `Rollback ke Versi Ini` (`primary`), `Duplikat jadi Draf` (`outline`), dan `Unduh CSV` (`outline`).
   - Jika **`Dipublikasikan`**: `Duplikat jadi Draf` (`outline`) dan `Unduh CSV` (`outline`).
3. **Strip 4 KPI Nasional:** Grid 4 kolom (`Produksi Beras`, `Kebutuhan Beras`, `Neraca Beras`, `Rasio Swasembada`) dengan angka `tabular-nums`.
4. **Area Inspeksi 4 Tab (`Tabs`):**
   - **Tab `Data Provinsi (38)`:** Banner peringatan bila versi terkunci (`Dipublikasikan`/`Diarsipkan`); baris filter pencarian (`kode_bps`, nama provinsi, pulau) + `<select>` status (`Semua status`, `Surplus`, `Seimbang`, `Defisit`); tabel padat 10–11 kolom (kolom `Aksi` dengan tombol `Edit` hanya muncul untuk `Draf`; baris yang pernah diedit menampilkan badge `Diedit`).
   - **Tab `Rekomendasi (N)`:** Tabel alokasi (`#`, `Dari (Surplus)`, `Ke (Defisit)`, `Alokasi`, `Jarak`, `Tutup Defisit`, `Penjelasan` naratif dari `explain.py`).
   - **Tab `Validasi (5)`:** Daftar 5 kartu aturan validasi + kartu daftar `File Sumber Tersimpan` (`RAW_SOURCE_LABELS` + nama berkas monospace).
   - **Tab `Riwayat Edit (N)`:** Tabel riwayat `province_stat_edits` (`Waktu`, `Provinsi`, `Kolom`, `Nilai Lama`, `Nilai Baru`, `Alasan`, `Admin`).

## 3. Wireframe Tata Letak (Desktop & Mobile)

### Desktop (`1280px`)

```text
+--------------------+---------------------------------------------------+
| Sidebar Admin      | [<- Kembali ke Daftar Versi]                      |
|                    | Tahun 2025 · v3  [Draf]  [Validasi Lulus]         |
|                    | Catatan: Koreksi rilis tetap BPS · Dibuat: ...    |
|                    |---------------------------------------------------|
|                    | +-----------------------------------------------+ |
|                    | | Aksi Versi (Draf)                             | |
|                    | | [Hitung Ulang] [Preview Publik] [Publish] [Hps]| |
|                    | +-----------------------------------------------+ |
|                    | [Produksi] [Kebutuhan] [Neraca Beras] [Rasio]     |
|                    |---------------------------------------------------|
|                    | [Data Provinsi (38)] [Rekomendasi] [Validasi] [Edit]|
|                    | [Cari provinsi/kode/pulau...] [Semua status v]    |
|                    | +-----------------------------------------------+ |
|                    | |Kode|Provinsi |Penduduk|Beras|Neraca|Status|Aksi | |
|                    | |31  |DKI Jkt  |10,6 jt |...  |-1,0jt|[Def] |[Edt]| |
|                    | |35  |Jawa Tmr |41,4 jt |...  |+3,1jt|[Sur] |[Edt]| |
|                    | +-----------------------------------------------+ |
+--------------------+---------------------------------------------------+
```

### Mobile (`375px`)

```text
+-----------------------------------+
| [=] [Sprout] Admin         [Tema] |
+-----------------------------------+
| [<- Daftar Versi]                 |
| Tahun 2025 · v3                   |
| [Draf] [Validasi Lulus]           |
| +-------------------------------+ |
| | Aksi Versi (Draf)             | |
| | [Hitung Ulang] [Preview]      | |
| | [Publish]      [Hapus Draf]   | |
| +-------------------------------+ |
| [Produksi] [Kebutuhan]            |
| [Neraca Beras] [Rasio Swasembada] |
| [Provinsi] [Rekom] [Valid] [Edit] |
| [Cari provinsi...] [Status    v]  |
| +-------------------------------+ |
| | Tabel Provinsi (scroll-x)     | |
| +-------------------------------+ |
+-----------------------------------+
```

## 4. Anatomi Komponen & Pemetaan Token

| Komponen | Peran & Perilaku | Pemetaan Token & Tipografi |
|---|---|---|
| Badge status & `Diedit` | `VERSION_STATUS_META`, flag `is_edited` | `Draf` amber (`--status-balanced`), `Dipublikasikan` (`--status-surplus`), `Diarsipkan` (`--muted`), `Diedit` amber |
| Badge status provinsi | `tampilanStatus(row.status)` | `Surplus` (`--status-surplus`), `Seimbang` (`--status-balanced`), `Defisit` (`--status-defisit`) |
| Tabel 38 provinsi & rekomendasi | `Table` dalam kontainer `border` | `kode_bps`, kolom edit `field`, `old_value`, `new_value`: `JetBrains Mono`; angka ton/jiwa/km: `tabular-nums` |
| Modal Edit Provinsi | `Dialog` (`sm:max-w-xl`) | 4 input numerik (`penduduk_jiwa`, `konsumsi_kg_kapita_tahun`, `produksi_padi_ton_gkg`, `produksi_beras_ton`), kotak read-only kolom turunan (`--muted/30`), wajib `reason` |
| Modal Duplikat & Konfirmasi | `Dialog` + 3 `AlertDialog` | `AlertDialog` untuk `Publish`, `Rollback`, dan `Hapus Draf` (tombol konfirmasi hapus memakai `buttonVariants({ variant: "destructive" })`) |

## 5. Kosakata & Copy Bahasa Indonesia Baku

- **Status versi:** `Draf` (`draft`), `Dipublikasikan` (`published`), `Diarsipkan` (`archived`). Tidak memakai kata `aktif`, `final`, atau `Draft`/`Published`/`Archived` di label UI.
- **Label aksi versi:** `Hitung Ulang`, `Preview Publik`, `Publish`, `Hapus Draf`, `Rollback ke Versi Ini`, `Duplikat jadi Draf`, `Unduh CSV`.
- **Metrik & status provinsi:** `Neraca Beras` (bukan `Rice Balance` atau `Balance`), `Surplus`, `Seimbang`, `Defisit`.
- **Teks modal konfirmasi:**
  - `Konfirmasi Publish Versi`: `"Anda akan mengganti versi Dipublikasikan Tahun {tahun}: v{old} (Dipublikasikan saat ini → Diarsipkan) menjadi v{new} (Draf ini → Dipublikasikan)."`
  - `Konfirmasi Rollback Versi`: `"Anda akan melakukan rollback Tahun {tahun}: v{old} (Dipublikasikan saat ini → Diarsipkan) kembali ke v{new} (Diarsipkan ini → Dipublikasikan)."`
  - `Hapus Draf Versi?`: `"Draf Tahun {tahun} v{version_no} beserta seluruh baris provinsi dan rekomendasinya akan dihapus permanen."`
- **Larangan wajib:** Nol kemunculan kata terlarang untuk jalur alokasi, tidak pernah menyebut `Neraca Beras` sebagai persediaan fisik, dan penjelasan rekomendasi mempertahankan kalimat domain dari backend.

## 6. Interaksi, State & Aksesibilitas

1. **Loading & Error Halaman:** Saat `detailQuery.isLoading`, render 3 `<Skeleton>`. Saat gagal (`404 NOT_FOUND` UUID invalid atau error API), tampilkan `Alert variant="destructive"` `"Gagal memuat detail versi"` + tombol `Coba Lagi` serta tombol kembali ke `/admin/versi`. Loading & error per-tab (`provincesQuery`, `recommendationsQuery`) ditangani terpisah di masing-masing tab.
2. **Edit Provinsi (`PATCH`):** Validasi klien memastikan `reason` tidak kosong, penduduk & konsumsi `> 0`, produksi `>= 0`, serta minimal 1 nilai berubah sebelum mengirim payload parsial. Server menghitung ulang seluruh 38 provinsi dan rekomendasi; frontend menginvalidasi seluruh query detail versi.
3. **Konfirmasi `AlertDialog` & `Dialog`:** `Publish`, `Rollback`, dan `Hapus Draf` wajib melewati `AlertDialog` terkunci saat mutasi berjalan (`disabled={publishing | rollingBack | deleting}`). `Duplikat jadi Draf` membuka `Dialog` dengan input wajib `Catatan Draf Baru (Wajib)` lalu bernavigasi ke versi baru.
4. **Unduh CSV:** Untuk versi `Dipublikasikan` mengirim `{ tahun }`, sedangkan untuk `Draf`/`Diarsipkan` mengirim `{ version_id: id }` ke `/exports/provinces.csv`.
5. **Responsif & Keyboard:** Kontrol aksi membungkus rapi (`flex-wrap`) pada `375px`; seluruh `Dialog` dan `AlertDialog` mendukung trap fokus, tombol `Escape`, dan label `aria-label` pada pencarian serta filter status.

## 7. Kontrak Data, API & Berkas Tersentuh

| Aspek | Kontrak Eksak |
|---|---|
| Path URL | `/admin/versi/:id` (child di dalam `AdminLayout`) |
| Endpoint Baca | `GET /api/v1/admin/versions/{id}`, `GET /api/v1/admin/versions/{id}/provinces`, `GET /api/v1/admin/versions/{id}/recommendations`, `GET /api/v1/admin/versions?tahun=`, `GET /api/v1/exports/provinces.csv` |
| Endpoint Mutasi | `PATCH /api/v1/admin/versions/{id}/provinces/{kode_bps}` (`409 VERSION_NOT_EDITABLE`, `400 INVALID_PARAMS`), `POST /recompute`, `POST /publish` (`422 VALIDATION_FAILED`), `POST /rollback`, `POST /duplicate` (`201`), `DELETE /api/v1/admin/versions/{id}` |
| Berkas Implementasi | `apps/web/src/features/admin/AdminVersionDetailPage.tsx`, `apps/web/src/features/admin/adminData.ts`, `apps/api/app/routers/admin/versions.py` |
