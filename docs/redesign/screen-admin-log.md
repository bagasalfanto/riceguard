---
scope: redesign/screen-admin-log
canonical-for: ["cetak biru log aktivitas admin", "filter 9 aksi audit kanonik", "inspeksi rincian json audit"]
sources: ["apps/web/src/features/admin/AdminAuditLogPage.tsx", "apps/web/src/features/admin/adminData.ts", "apps/api/app/routers/admin/audit.py", "docs/api/endpoints-admin.md", "docs/KAMUS_KOSAKATA.md"]
last-verified: 2026-11-29
---

# Cetak Biru Layar Log Aktivitas Admin (`/admin/log`)

> Blueprint desain ulang untuk `AdminAuditLogPage` (`apps/web/src/features/admin/AdminAuditLogPage.tsx`). Rujukan daftar aksi audit dan spesifikasi API: [Kamus Kosakata](../KAMUS_KOSAKATA.md), [Peran & Alur Kerja](../ROLES_WORKFLOW.md), dan [Endpoint Admin](../api/endpoints-admin.md).

## 1. Tujuan, Pengguna & Mode

- **Pengguna sasaran:** Admin pengelola sistem dan peninjau tata kelola data RiceGuard.
- **Tujuan layar:** Menyediakan penelusuran jejak audit *insert-only* (tidak dapat diubah maupun dihapus) atas seluruh mutasi dataset, konten narasi, dan sumber data, dengan penyaringan menurut 9 aksi kanonik, identitas aktor/admin, paginasi `25` baris per halaman, serta ekspansi rincian JSON `before`/`after`.
- **Mode desain (`Operate`):** Tabel log berdensitas informasi tinggi, pemindaian baris cepat lewat badge aksi berwarna konsisten, serta blok JSON monospace yang hanya terbuka saat diminta agar tabel utama tetap ringkas.

## 2. Bayangan Hasil Visual

1. **Header Halaman:** `<h1>` `"Log Aktivitas Admin"` (`Manrope`) dengan subjudul yang menegaskan sifat catatan audit *insert-only* (tanpa tombol sunting atau hapus di mana pun).
2. **Kartu Filter 3 Kolom (`Filter Log`):**
   - Kolom 1: `<select>` `Jenis Aksi` berisi `"Semua aksi"` diikuti tepat 9 aksi kanonik (`AUDIT_ACTIONS`).
   - Kolom 2: Input pencarian `Filter Admin / Aktor` (`placeholder="UUID atau nama admin"`) berpasangan dengan tombol `Terapkan` (mendukung tekan `Enter`).
   - Kolom 3: Tombol `Reset Filter` yang aktif hanya saat salah satu filter terisi.
3. **Kartu Tabel `Riwayat Aksi`:**
   - Header kartu menampilkan judul `"Riwayat Aksi"` dan ringkasan hitungan `"Menampilkan {items.length} dari total {total} entri."`.
   - Tabel berborder 5 kolom: `Waktu` (format tanggal-waktu `id-ID`), `Admin` (nama tebal + UUID aktor di baris kedua dalam `JetBrains Mono`), `Aksi` (`Badge` unik per jenis aksi), `Entitas` (`entity · entity_id` dalam `JetBrains Mono`), dan `Detail` (tombol toggle `JSON ⌄` / `Tutup ⌃` dengan `aria-expanded`).
   - Saat baris diekspansi, tepat di bawahnya muncul baris berspan penuh (`colSpan={5}`, latar `--muted/30`) berisi `<pre>` JSON terformat (`JSON.stringify(detail, null, 2)`).
4. **Baris Paginasi Bawah:** Kiri `"Halaman {page} dari {totalPages}"`; kanan tombol `‹ Sebelumnya` dan `Berikutnya ›`.

## 3. Wireframe Tata Letak (Desktop & Mobile)

### Desktop (`1280px`)

```text
+--------------------+---------------------------------------------------+
| Sidebar Admin      | Log Aktivitas Admin                               |
|                    | Catatan audit bersifat insert-only (tidak dapat   |
|                    | diubah atau dihapus) untuk seluruh aksi admin.    |
|                    |---------------------------------------------------|
|                    | +-----------------------------------------------+ |
|                    | | Filter Log                                    | |
|                    | | Jenis Aksi              Filter Admin / Aktor    | |
|                    | | [ Semua aksi       v ]  [ UUID/nama ] [Terapkan]| |
|                    | |                                 [Reset Filter]  | |
|                    | +-----------------------------------------------+ |
|                    |                                                   |
|                    | +-----------------------------------------------+ |
|                    | | Riwayat Aksi (Menampilkan 25 dari 142 entri)    | |
|                    | |-----------------------------------------------| |
|                    | | Waktu   | Admin     | Aksi        |Entitas|Det| |
|                    | | 28 Nov  | Budi S.   | [Publish]   |datas..|[v]| |
|                    | |   > { "tahun": 2025, "before": ..., "after": }  | |
|                    | | 28 Nov  | Budi S.   | [Edit Prov] |provi..|[v]| |
|                    | |-----------------------------------------------| |
|                    | | Halaman 1 dari 6      [< Sebelumnya] [Berikut >]| |
|                    | +-----------------------------------------------+ |
+--------------------+---------------------------------------------------+
```

### Mobile (`375px`)

```text
+-----------------------------------+
| [=] [Sprout] Admin         [Tema] |
+-----------------------------------+
| Log Aktivitas Admin               |
| Catatan audit insert-only...      |
|                                   |
| +-------------------------------+ |
| | Filter Log                    | |
| | Jenis Aksi                    | |
| | [ Semua aksi              v ] | |
| | Filter Admin / Aktor          | |
| | [ UUID atau nama ] [Terapkan] | |
| | [ Reset Filter              ] | |
| +-------------------------------+ |
|                                   |
| +-------------------------------+ |
| | Riwayat Aksi (25 / 142 entri) | |
| | (Tabel gulir horizontal +     | |
| |  panel JSON ekspansibel)      | |
| | Halaman 1 dari 6              | |
| | [< Sebelumnya]  [Berikutnya >]| |
| +-------------------------------+ |
+-----------------------------------+
```

## 4. Anatomi Komponen & Pemetaan Token

| Komponen | Peran & Variasi | Pemetaan Token & Tipografi |
|---|---|---|
| Judul & keterangan | `<h1>` `24px` + teks pengantar `14px` | `Manrope` `600`, `Public Sans`, `--foreground` / `--muted-foreground` |
| Kontrol filter | `<select>` + `<Input>` + `Button variant="outline"` | Tinggi seragam `h-9`, `--input`, cincin fokus `var(--ring)` |
| Kolom `Waktu` & `Admin` | Teks ringkas + sub-UUID | Nama admin `Public Sans` `500`; UUID `actor` memakai `JetBrains Mono` `11px` |
| Badge 9 aksi (`AUDIT_ACTION_META`) | `Badge variant="outline"` per aksi | Warna tersemat lembut per kategori (`upload`, `edit_provinsi`, `recompute`, `publish`, `rollback`, `duplicate`, `hapus_draft`, `edit_konten`, `edit_sumber`) + teks selalu eksplisit |
| Kolom `Entitas` & panel `<pre>` | Identitas entitas + JSON expandable | `JetBrains Mono` `12px`, panel ekspansi `bg-muted/30` membungkus `<pre bg-background border max-h-72>` |

## 5. Kosakata & Copy Bahasa Indonesia Baku

- **Judul (`<h1>`):** `Log Aktivitas Admin`
- **Label 9 aksi kanonik di dropdown & badge:**
  1. `upload` → `Upload`
  2. `edit_provinsi` → `Edit Provinsi`
  3. `recompute` → `Hitung Ulang`
  4. `publish` → `Publish`
  5. `rollback` → `Rollback`
  6. `duplicate` → `Duplikat`
  7. `hapus_draft` → `Hapus Draf` (baku menggantikan `"Hapus Draft"`)
  8. `edit_konten` → `Edit Konten`
  9. `edit_sumber` → `Edit Sumber`
- **Label kontrol:** `Jenis Aksi`, `Filter Admin / Aktor`, tombol `Terapkan`, `Reset Filter`, tombol baris `JSON` / `Tutup`, paginasi `Halaman {page} dari {totalPages}`, `Sebelumnya`, `Berikutnya`.
- **Empty & JSON kosong:** `"Tidak ada log yang cocok dengan filter saat ini."` dan `"Tidak ada rincian JSON."`.

## 6. Interaksi, State & Aksesibilitas

1. **Loading State:** Deskripsi kartu menampilkan `"Memuat catatan log..."`, isi tabel diganti 3 baris `<Skeleton className="h-10 w-full" />`, dan tombol paginasi dinonaktifkan selama fetch berjalan.
2. **Error State:** Menampilkan `Alert variant="destructive"` `"Gagal memuat audit log"` dengan pesan error API serta tombol `"Coba Lagi"` (`auditQuery.refetch()`).
3. **Empty State:** Menampilkan pesan `"Tidak ada log yang cocok dengan filter saat ini."` ketika `items.length === 0`.
4. **Filter & Paginasi:** Mengubah `actionFilter`, menekan `Enter` / mengklik `Terapkan` pada filter aktor, atau menekan `Reset Filter` otomatis menyetel ulang `page` ke `1`. Ekspansi baris JSON dikelola per `String(item.id)` sehingga beberapa baris bisa dibuka bersamaan untuk perbandingan.
5. **Responsif & Keyboard:** Pada `375px` dan `768px`, kartu filter menumpuk vertikal dan tabel berada di kontainer gulir horizontal agar kolom `Detail` tetap terjangkau. Tombol ekspansi memiliki `aria-expanded={isExpanded}` dan ikon chevron memiliki `aria-hidden="true"`.

## 7. Kontrak Data, API & Berkas Tersentuh

| Aspek | Kontrak Eksak |
|---|---|
| Path URL | `/admin/log` (child di dalam `AdminLayout`) |
| Endpoint | `GET /api/v1/admin/audit-log?action=&actor=&page=1&limit=25` → `{ items: AuditLogItem[], total, page, limit }` (backend mendukung `limit` `1..200`, UI memakai `PAGE_LIMIT = 25`; `actor` menerima UUID maupun pencarian nama admin `ilike`) |
| Sifat Keamanan | Insert-only: tidak ada endpoint `POST`/`PUT`/`PATCH`/`DELETE` publik maupun admin untuk mengubah atau menghapus audit log |
| Berkas Implementasi | `apps/web/src/features/admin/AdminAuditLogPage.tsx`, `apps/web/src/features/admin/adminData.ts`, `apps/api/app/routers/admin/audit.py` |
