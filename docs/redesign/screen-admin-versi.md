---
scope: redesign/screen-admin-versi
canonical-for: ["cetak biru daftar versi dataset admin", "filter versi tahun dan status"]
sources: ["apps/web/src/features/admin/AdminVersionsPage.tsx", "apps/web/src/features/admin/adminData.ts", "docs/api/endpoints-admin.md", "docs/KAMUS_KOSAKATA.md"]
last-verified: 2026-11-29
---

# Cetak Biru Layar Daftar Versi Dataset (`/admin/versi`)

> Blueprint desain ulang untuk `AdminVersionsPage` (`apps/web/src/features/admin/AdminVersionsPage.tsx`). Rujukan aturan siklus versi dan API: [Peran & Alur Kerja](../ROLES_WORKFLOW.md), [Kamus Kosakata](../KAMUS_KOSAKATA.md), dan [Endpoint Admin](../api/endpoints-admin.md).

## 1. Tujuan, Pengguna & Mode

- **Pengguna sasaran:** Admin pengelola dataset RiceGuard yang meninjau riwayat seluruh versi dataset lintas tahun.
- **Tujuan layar:** Menyaring, memantau, dan menavigasi seluruh versi dataset (`Draf`, `Dipublikasikan`, `Diarsipkan`) beserta status validasi dan riwayat publikasinya, serta memulai pembuatan versi baru via `/admin/versi/baru`.
- **Mode desain (`Operate`):** Tabel padat dan terbaca seketika; seluruh metadata kunci (tahun, nomor versi, status, lulus/gagal validasi, catatan, waktu) disajikan sejajar tanpa kepadatan visual berlebih.

## 2. Bayangan Hasil Visual

Di dalam `AdminLayout`, halaman tampil bersih dalam wadah `max-w-6xl` berjarak vertikal teratur (`space-y-6`):

1. **Header Halaman:** Kiri berisi `<h1>` `"Daftar Versi Dataset"` (`Manrope`) dan subjudul penjelas aturan satu versi `Dipublikasikan` per tahun. Kanan berisi tombol aksi primer `"Upload Versi Baru"` (ikon `+`) menuju `/admin/versi/baru`.
2. **Kartu Filter Kompak:** Satu kartu putih bersih (`--card`) dengan 3 kolom pada tablet/desktop: input angka `Tahun` (`2000–2100`), pemilih `Status` (`Semua status`, `Draf`, `Dipublikasikan`, `Diarsipkan`), dan tombol `Reset Filter` yang aktif hanya saat filter terisi.
3. **Kartu Tabel Versi Tersimpan:** Header kartu menampilkan judul `"Versi Tersimpan"` dan penghitung jumlah versi yang cocok. Di bawahnya terdapat tabel berborder tipis (`rounded-lg border`) dengan 8 kolom teratur:
   - `Tahun` (`tabular-nums`, tebal), `Versi` (`v1`, `v2` dalam `JetBrains Mono`), `Status` (`Badge` berwarna + teks baku), `Validasi` (`Badge` `Lulus` / `Gagal` + ikon), `Catatan` (terpotong rapi 1 baris dengan tooltip/teks penuh di detail), `Dibuat`, `Dipublikasikan` (waktu + nama admin penerbit), dan kolom kanan `Aksi` berisi tombol `Detail` ke `/admin/versi/:id`.

## 3. Wireframe Tata Letak (Desktop & Mobile)

### Desktop (`1280px`)

```text
+--------------------+---------------------------------------------------+
| Sidebar Admin      | Daftar Versi Dataset           [+ Upload Versi]   |
| (w-64 / w-18)      | Satu tahun boleh punya banyak versi, hanya satu   |
|                    | versi berstatus Dipublikasikan di situs publik.   |
|                    |---------------------------------------------------|
|                    | +-----------------------------------------------+ |
|                    | | Filter Versi                                  | |
|                    | | Tahun               Status                    | |
|                    | | [ 2025           ]  [ Semua status      v ]   | |
|                    | |                               [Reset Filter]  | |
|                    | +-----------------------------------------------+ |
|                    |                                                   |
|                    | +-----------------------------------------------+ |
|                    | | Versi Tersimpan (4 versi ditemukan)           | |
|                    | |-----------------------------------------------| |
|                    | | Tahun|Versi|Status         |Valid|Catatan|Aksi| |
|                    | | 2025 | v3  |[Draf]          |[Lul]|Korek..|[->]| |
|                    | | 2025 | v2  |[Dipublikasikan]|[Lul]|Rilis..|[->]| |
|                    | | 2025 | v1  |[Diarsipkan]    |[Lul]|Awal ..|[->]| |
|                    | | 2024 | v1  |[Dipublikasikan]|[Lul]|BPS ...|[->]| |
|                    | +-----------------------------------------------+ |
+--------------------+---------------------------------------------------+
```

### Mobile (`375px`)

```text
+-----------------------------------+
| [=] [Sprout] Admin         [Tema] |
+-----------------------------------+
| Daftar Versi Dataset              |
| [+ Upload Versi Baru            ] |
|                                   |
| +-------------------------------+ |
| | Filter Versi                  | |
| | Tahun                         | |
| | [ Semua tahun (mis. 2025)   ] | |
| | Status                        | |
| | [ Semua status            v ] | |
| | [ Reset Filter              ] | |
| +-------------------------------+ |
|                                   |
| +-------------------------------+ |
| | Versi Tersimpan               | |
| | 4 versi ditemukan.            | |
| | (Tabel gulir horizontal /     | |
| |  ringkasan per baris + Detail)| |
| +-------------------------------+ |
+-----------------------------------+
```

## 4. Anatomi Komponen & Pemetaan Token

| Komponen | Peran & Implementasi | Pemetaan Token & Tipografi |
|---|---|---|
| Judul & keterangan | `<h1>` + paragraf keterangan | `Manrope` `600` (`24px`), `Public Sans` `14px` `--muted-foreground` |
| Input `Tahun` & `<select>` `Status` | Kontrol filter sejajar (`h-9 rounded-md`) | `--input`, `--background`, fokus `var(--ring)` |
| Badge status versi | `VERSION_STATUS_META[v.status]` | `draft` → `Draf` (`amber`), `published` → `Dipublikasikan` (`--status-surplus`), `archived` → `Diarsipkan` (`--muted`) |
| Badge validasi | `lulus_validasi` | `Lulus` (`CheckCircle2` + hijau `--status-surplus`), `Gagal` (`XCircle` + `--destructive`) |
| Kolom `Tahun` & `Versi` | Sel angka & kode | `Tahun`: `Public Sans` `tabular-nums`; `Versi` (`v{version_no}`): `JetBrains Mono` `12px` |
| Tombol `Detail` | `Button size="sm" variant="outline"` + `Eye` | Transisi hover `150ms`, menuju `/admin/versi/${v.id}` |

## 5. Kosakata & Copy Bahasa Indonesia Baku

- **Judul (`<h1>`):** `Daftar Versi Dataset`
- **Subjudul:** `Satu tahun dapat memiliki beberapa versi, tetapi hanya satu versi berstatus Dipublikasikan yang tampil di situs publik.`
- **Opsi filter `Status`:** `Semua status` (`""`), `Draf` (`draft`), `Dipublikasikan` (`published`), `Diarsipkan` (`archived`).
- **Header tabel 8 kolom:** `Tahun`, `Versi`, `Status`, `Validasi`, `Catatan`, `Dibuat`, `Dipublikasikan`, `Aksi`.
- **Label status validasi:** `Lulus` dan `Gagal` (disertai ikon `CheckCircle2` dan `XCircle` sebagai redundansi non-warna).
- **Empty state:** `Belum ada versi yang cocok` — `Ubah filter pencarian atau unggah versi dataset baru.` + tombol `Upload Versi Baru`.
- **Larangan wajib:** Tidak pernah memakai kata `aktif`/`final` untuk status `published`, dan tidak menggunakan kata `Draft`/`Published`/`Archived` pada label UI.

## 6. Interaksi, State & Aksesibilitas

1. **Loading State:** Deskripsi kartu menampilkan `"Memuat daftar versi..."`, isi tabel menampilkan 3 baris `<Skeleton className="h-12 w-full" />`.
2. **Filter Reaktif:** Mengubah `tahunFilter` (valid integer `2000..2100`) atau `statusFilter` langsung memperbarui queryKey `["admin-versions", parsedTahun, statusFilter]`. Tombol `Reset Filter` dinonaktifkan saat kedua filter kosong.
3. **Error State:** Jika `versionsQuery.error` muncul, tampilkan `Alert variant="destructive"` `"Gagal memuat daftar versi"` dengan pesan galat dari API dan tombol `"Coba Lagi"` (`versionsQuery.refetch()`).
4. **Empty State:** Jika `items.length === 0`, tampilkan ikon `Upload`, teks penjelas, dan CTA langsung ke `/admin/versi/baru`.
5. **Responsif & Keyboard:** Di `375px` dan `768px`, filter menumpuk vertikal dan tabel berada di dalam kontainer `overflow-x-auto` agar kolom `Aksi` tetap dapat diakses. Kontrol `<select>` dan `<input>` memakai `<Label htmlFor="...">` eksplisit.

## 7. Kontrak Data, API & Berkas Tersentuh

| Aspek | Kontrak Eksak |
|---|---|
| Path URL | `/admin/versi` (child di dalam `AdminLayout`) |
| Endpoint | `GET /api/v1/admin/versions?tahun=&status=` → `{ items: AdminVersionItem[] }` terurut `(tahun DESC, version_no DESC)` |
| Kode Error API | `400 INVALID_PARAMS` (status di luar `draft`/`published`/`archived`), `401 UNAUTHORIZED`, `403 FORBIDDEN` |
| Hook & Helper | `useAdminVersions()`, `VERSION_STATUS_META`, `formatTanggalWaktuId()` |
| Berkas Implementasi | `apps/web/src/features/admin/AdminVersionsPage.tsx`, `apps/web/src/features/admin/adminData.ts` |
