---
scope: redesign/screen-admin-konten
canonical-for: ["cetak biru pengelola konten dan sumber data", "editor markdown blok site_content", "editor metadata data_sources"]
sources: ["apps/web/src/features/admin/AdminContentPage.tsx", "apps/web/src/features/admin/adminData.ts", "apps/api/app/routers/admin/content.py", "docs/api/endpoints-admin.md"]
last-verified: 2026-11-29
---

# Cetak Biru Layar Kelola Konten & Sumber (`/admin/konten`)

> Blueprint desain ulang untuk `AdminContentPage` (`apps/web/src/features/admin/AdminContentPage.tsx`). Rujukan endpoint konten dan sumber data: [Endpoint Admin](../api/endpoints-admin.md) dan [Kamus Kosakata](../KAMUS_KOSAKATA.md).

## 1. Tujuan, Pengguna & Mode

- **Pengguna sasaran:** Admin pengelola narasi publik, metodologi, batasan klaim, serta metadata rujukan instansi BPS/Bapanas.
- **Tujuan layar:** Menyunting blok teks Markdown `site_content` (seperti `hero`, `about`, `sdg2`, `how_it_works`, `methodology`, `limitations`, atau key baru) serta memperbarui metadata `data_sources` yang tampil di halaman beranda `/` dan `/data`, dengan pembaruan langsung tanpa deploy ulang dan pencatatan otomatis ke audit log.
- **Mode desain (`Operate`):** Antarmuka editor dual-mode yang tenang, bebas distraksi, memiliki pratinjau Markdown langsung (`Editor`, `Pratinjau Hasil`, `Berdampingan`), dan umpan balik penyimpanan instan.

## 2. Bayangan Hasil Visual

1. **Header Halaman:** `<h1>` `"Kelola Konten & Sumber Data"` (`Manrope`) dan keterangan bahwa perubahan langsung berlaku di situs publik setelah cache dibersihkan serta tercatat di audit log.
2. **Tab Utama 2 Bagian (`Tabs`):**
   - **Tab 1 — `Blok Konten (N)`:** Tata letak dua kolom pada desktop (`lg:grid-cols-[260px_1fr]`):
     - **Panel Kiri (`Daftar Key`):** Kartu `h-fit` dengan tombol `+ Tambah` di kanan atas, daftar tombol vertikal setiap key (`font-mono text-xs` untuk `key` + `line-clamp-1` untuk `title`), penanda aktif pil hijau hutan (`border-primary bg-primary/10 text-primary`), indikator key baru bertulis `"Key baru (belum disimpan)"`, dan seksi `"Preset Belum Dibuat"` (`CONTENT_KEY_PRESETS`).
     - **Panel Kanan (`Editor Konten · {key}`):** Header menampilkan stempel `"Terakhir diperbarui ..."` dan badge `key` monospace. Form berisi input `Judul Blok` (wajib), 3 sub-tab editor (`Editor Markdown`, `Pratinjau Hasil`, `Berdampingan` 2 kolom pada `md+`) dengan `<Textarea>` monospace tinggi minimum `256px` dan komponen `MarkdownPreview`, serta tombol kanan bawah `Simpan Konten`.
   - **Tab 2 — `Sumber Data (N)`:** Grid 2 kolom (`md:grid-cols-2`) kartu metadata instansi (`BPS`, `Bapanas`, dll.). Setiap kartu menampilkan `nama`, `instansi`, `key` monospace, tombol `Edit` di kanan atas, baris `Tabel resmi`, `Tahun acuan`, `Diperbarui`, dan tautan `Buka tautan resmi`.

## 3. Wireframe Tata Letak (Desktop & Mobile)

### Desktop (`1280px`)

```text
+--------------------+---------------------------------------------------+
| Sidebar Admin      | Kelola Konten & Sumber Data                       |
|                    | Perubahan langsung berlaku di publik tanpa deploy |
|                    | ulang dan tercatat di audit log.                  |
|                    |---------------------------------------------------|
|                    | [ Blok Konten (6) ]  [ Sumber Data (2) ]          |
|                    |---------------------------------------------------|
|                    | +---------------+ +-----------------------------+ |
|                    | | Daftar Key [+]| | Editor Konten · limitations   | |
|                    | |---------------| | Terakhir diperbarui ...       | |
|                    | | > hero        | | Judul Blok                    | |
|                    | |   about       | | [ Batasan Klaim             ] | |
|                    | |   sdg2        | | [Editor][Pratinjau][Berdamp.] | |
|                    | |   how_it_work | | +------------+ +------------+ | |
|                    | |   methodology | | | # Batasan  | | Batasan    | | |
|                    | | * limitations | | | - Poin...  | | • Poin...  | | |
|                    | |               | | +------------+ +------------+ | |
|                    | | Preset: [+faq]| |              [Simpan Konten]  | |
|                    | +---------------+ +-----------------------------+ |
+--------------------+---------------------------------------------------+
```

### Mobile (`375px`)

```text
+-----------------------------------+
| [=] [Sprout] Admin         [Tema] |
+-----------------------------------+
| Kelola Konten & Sumber Data       |
| [ Blok Konten (6) ] [ Sumber (2)] |
|                                   |
| +-------------------------------+ |
| | Daftar Key          [+ Tambah]| |
| | [hero] [about] [limitations]  | |
| +-------------------------------+ |
|                                   |
| +-------------------------------+ |
| | Editor Konten · limitations   | |
| | Judul Blok                    | |
| | [ Batasan Klaim             ] | |
| | [Editor] [Pratinjau] [Berdamp]| |
| | +---------------------------+ | |
| | | Isi Markdown...           | | |
| | +---------------------------+ | |
| |              [Simpan Konten]  | |
| +-------------------------------+ |
+-----------------------------------+
```

## 4. Anatomi Komponen & Pemetaan Token

| Komponen | Peran & Perilaku | Pemetaan Token & Tipografi |
|---|---|---|
| Tab utama & sub-tab editor | `Tabs`, `TabsList`, `TabsTrigger` | Aktif mengikuti tema `--card` / aksen `--primary` dengan transisi `150ms` |
| Item daftar `key` | `<button>` full-width rata kiri | Key memakai `JetBrains Mono` `12px`; item aktif `border-primary bg-primary/10 text-primary` |
| `Textarea` Markdown & kode inline | `font-mono text-sm min-h-64` | `JetBrains Mono`, latar `--background`, border `--input` |
| `MarkdownPreview` | Parser aman `#`..`###`, list, bold/italic/code/link `https?://` | `Public Sans` `14px` `--muted-foreground`, tautan `text-primary underline` |
| `Dialog` Tambah Key | Modal input key baru | Sanitasi otomatis ke `lowercase`, `_` dan `-` (`/[^a-z0-9_-]/g`) |
| `Dialog` Edit Sumber | Modal edit 6 field `data_sources` | `nama` & `instansi` wajib; `tahun` (`1900–2100`); `diperbarui` (`YYYY-MM-DD`); `url` |

## 5. Kosakata & Copy Bahasa Indonesia Baku

- **Judul (`<h1>`):** `Kelola Konten & Sumber Data`
- **Label tab:** `Blok Konten ({n})`, `Sumber Data ({n})`.
- **Preset bawaan (`CONTENT_KEY_PRESETS`):** `hero` (`Hero Landing`), `about` (`Tentang RiceGuard`), `sdg2` (`Konteks SDG 2`), `how_it_works` (`Cara Kerja`), `methodology` (`Metodologi`), `limitations` (`Batasan Klaim`).
- **Sub-tab editor:** `Editor Markdown`, `Pratinjau Hasil`, `Berdampingan`.
- **Teks keadaan kosong Markdown:** `"Isi Markdown kosong. Blok ini akan tersimpan dengan isi kosong."`
- **Field editor sumber:** `Nama Sumber`, `Instansi`, `Tabel Resmi`, `Tahun`, `Diperbarui (YYYY-MM-DD)`, `URL Resmi`, tombol `Simpan Sumber`.
- **Toast konfirmasi:** `"Konten \"{key}\" berhasil disimpan dan langsung aktif di situs publik."` dan `"Sumber data \"{nama}\" berhasil diperbarui."`.

## 6. Interaksi, State & Aksesibilitas

1. **Pemilihan Awal Otomatis:** Saat `contentItems` pertama kali termuat dan `selectedKey` kosong, blok pertama otomatis terpilih ke dalam form (`title`, `bodyMd`).
2. **Loading & Error:**
   - Tab konten: daftar key menampilkan 3 `<Skeleton className="h-9 w-full" />`; error menampilkan `Alert variant="destructive"` `"Gagal memuat blok konten"` + tombol `Coba Lagi`.
   - Tab sumber: menampilkan 2 `<Skeleton className="h-24 w-full" />`; error menampilkan `Alert` destruktif `"Gagal memuat sumber data"`; jika kosong menampilkan `"Belum ada sumber data terdaftar."`.
3. **Validasi Formulir & Mutasi:**
   - Konten: `key` dan `title` wajib terisi (`body_md` boleh string kosong `""`). Setelah `PUT /admin/content/{key}` sukses, memanggil `invalidateContentQueries(queryClient)`.
   - Sumber: `nama` dan `instansi` wajib terisi, `tahun` opsional harus integer `1900–2100`. Setelah `PUT /admin/sources/{id}` sukses, modal tertutup dan query publik `["content"]` + `["sources"]` + `["admin-audit-log"]` diinvalidasi.
4. **Responsif & Aksesibilitas:** Pada `375px`, layout daftar key + editor menumpuk 1 kolom dan mode `Berdampingan` otomatis bertumpuk vertikal (`md:grid-cols-2`). Seluruh dialog memiliki `DialogTitle`, `DialogDescription`, serta penonaktifan tombol saat `savingContent`/`savingSource`.

## 7. Kontrak Data, API & Berkas Tersentuh

| Aspek | Kontrak Eksak |
|---|---|
| Path URL | `/admin/konten` (child di dalam `AdminLayout`) |
| Endpoint Baca | `GET /api/v1/admin/content` (`ContentItem[]`), `GET /api/v1/sources` (`SourceItem[]`) |
| Endpoint Mutasi | `PUT /api/v1/admin/content/{key}` (`{ title, body_md }` → `AuditLog("edit_konten")` + `cache.clear_all()`), `PUT /api/v1/admin/sources/{source_id}` (`SourceUpdateRequest` → `AuditLog("edit_sumber")` + `cache.clear_all()`) |
| Kode Error API | `400 INVALID_PARAMS`, `404 NOT_FOUND` (source ID tidak ada), `401 UNAUTHORIZED`, `403 FORBIDDEN` |
| Berkas Implementasi | `apps/web/src/features/admin/AdminContentPage.tsx`, `apps/web/src/features/admin/adminData.ts`, `apps/api/app/routers/admin/content.py` |
