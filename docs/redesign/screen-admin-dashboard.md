---
scope: redesign/screen-admin-dashboard
canonical-for: ["cetak biru ringkasan panel admin", "shell admin layout", "status auth 403 dan 401 admin"]
sources: ["apps/web/src/features/admin/AdminDashboardPage.tsx", "apps/web/src/components/layout/AdminLayout.tsx", "apps/web/src/features/admin/adminData.ts", "docs/api/endpoints-admin.md", "docs/DESIGN.md"]
last-verified: 2026-11-29
---

# Cetak Biru Layar Ringkasan Panel Admin (`/admin`)

> Blueprint desain ulang untuk `AdminDashboardPage` (`apps/web/src/features/admin/AdminDashboardPage.tsx`) dan kerangka `AdminLayout` (`apps/web/src/components/layout/AdminLayout.tsx`). Rujukan aturan desain dan API: [Desain UI](../DESIGN.md), [Kamus Kosakata](../KAMUS_KOSAKATA.md), dan [Endpoint Admin](../api/endpoints-admin.md).

## 1. Tujuan, Pengguna & Mode

- **Pengguna sasaran:** Admin pengelola dataset dan konten RiceGuard setelah melewati gerbang login `/admin/login`.
- **Tujuan layar:** Memberi ikhtisar operasional cepat dalam satu pandangan: berapa tahun dataset yang berstatus `Dipublikasikan`, berapa versi `Draf` yang menunggu tinjauan, total seluruh versi, pintasan menuju tiga alur kerja utama, serta 5 jejak audit terbaru.
- **Mode desain (`Operate`):** Tata letak produktivitas padat-teratur dengan hierarki visual datar tanpa dekorasi berlebihan, transisi status cepat `150–250ms`, dan keterbacaan angka `tabular-nums`.

## 2. Bayangan Hasil Visual

`AdminLayout` mengadopsi struktur shell yang selaras dengan `AppShellLayout`: bilah samping kiri persisten selebar `256px` (bisa diciutkan ke `72px` pada desktop `lg+` dengan tetap menjaga akses 5 menu) di atas latar permukaan mineral sekunder (`bg-card/40`, `border-r`), serta area kerja utama berlatar hangat `--background` (`max-w-6xl`).

1. **Sidebar Kiri (`AdminLayout`):**
   - Header `h-14` berisi ikon `Sprout`, wordmark `RiceGuard`, badge `Admin`, tombol ciutkan sidebar, dan toggle tema `.dark`.
   - Daftar navigasi 5 menu: `Ringkasan` (`/admin`, dengan penanda aktif pil hijau hutan/aksen lime terkontrol), `Versi Dataset` (`/admin/versi`), `Upload Versi Baru` (`/admin/versi/baru`), `Konten & Sumber` (`/admin/konten`), `Log Aktivitas` (`/admin/log`).
   - Footer sidebar menampilkan kartu identitas admin (`admin.nama` + `admin.email`), tombol `Lihat Situs Publik` (`/`), dan tombol destruktif lembut `Keluar`.
2. **Header Halaman (`/admin`):** `<h1>` `"Ringkasan Panel Admin"` (`Manrope`), sapaan ringkas dengan nama admin, dan satu tombol primer `"Upload Versi Baru"` di sisi kanan.
3. **Strip 3 Metrik Operasional:** Grid 3 kolom simetris (`Tahun Dipublikasikan`, `Draf Menunggu Review`, `Total Versi Dataset`) dengan angka `tabular-nums` besar (`30px`) dan deskripsi 1 baris.
4. **Strip 3 Pintasan Alur Kerja:** Grid 3 kolom terstruktur (`Upload Versi Baru`, `Kelola Konten & Sumber`, `Log Aktivitas`) masing-masing dengan tombol outline dan panah kanan.
5. **Panel Draf Menunggu Tinjauan (Kondisional):** Muncul otomatis jika `draftVersions.length > 0`; daftar maksimal 5 versi `Draf` terbaru lengkap dengan badge status `Draf`, badge validasi `Valid` / `Perlu Cek Validasi`, catatan, waktu buat, dan tombol `Buka Detail`.
6. **Panel 5 Aktivitas Terbaru:** Tabel ringkas 4 kolom (`Waktu`, `Admin`, `Aksi`, `Entitas`) dengan badge 9 aksi audit kanonik dan tautan `Lihat Semua` ke `/admin/log`.

## 3. Wireframe Tata Letak (Desktop & Mobile)

### Desktop (`1280px`)

```text
+--------------------+---------------------------------------------------+
| [Sprout] RiceGuard | Ringkasan Panel Admin           [+ Upload Versi]  |
| [Admin]     [Tema] | Selamat datang, <Nama>. Kelola versi dataset...   |
|--------------------|---------------------------------------------------|
| > Ringkasan        | +---------------+ +---------------+ +-------------+ |
|   Versi Dataset    | | Tahun         | | Draf Belum    | | Total Versi | |
|   Upload Versi     | | Dipublikasikan| | Dipublikasikan| | Dataset     | |
|   Konten & Sumber  | |       2       | |       1       | |      6      | |
|   Log Aktivitas    | +---------------+ +---------------+ +-------------+ |
|                    |                                                   |
|                    | +---------------+ +---------------+ +-------------+ |
|                    | | Upload Versi  | | Kelola Konten | | Log         | |
|                    | | [Mulai Wizard]| | [Buka Editor] | | [Lihat Log] | |
|                    | +---------------+ +---------------+ +-------------+ |
|                    |                                                   |
|                    | +-----------------------------------------------+ |
|                    | | Draf Menunggu Tinjauan          [Semua Versi] | |
|                    | | Tahun 2025 · v3 [Draf] [Valid]  [Buka Detail] | |
|                    | +-----------------------------------------------+ |
|                    |                                                   |
|                    | +-----------------------------------------------+ |
|                    | | 5 Aktivitas Terbaru             [Lihat Semua] | |
|                    | | Waktu       | Admin | Aksi        | Entitas   | |
|                    | | 28 Nov ...  | Budi  | [Publish]   | dataset.. | |
|                    | +-----------------------------------------------+ |
|--------------------|                                                   |
| [User] Nama Admin  |                                                   |
| email@riceguard.id |                                                   |
| [<- Situs Publik]  |                                                   |
| [Keluar]           |                                                   |
+--------------------+---------------------------------------------------+
```

### Mobile (`375px`)

```text
+-----------------------------------+
| [=] [Sprout] Admin         [Tema] |
+-----------------------------------+
| Ringkasan Panel Admin             |
| Selamat datang, <Nama>.           |
| [ Upload Versi Baru             ] |
|                                   |
| +-------------------------------+ |
| | Tahun Dipublikasikan: 2       | |
| +-------------------------------+ |
| | Draf Belum Dipublikasikan: 1  | |
| +-------------------------------+ |
| | Total Versi Dataset: 6        | |
| +-------------------------------+ |
|                                   |
| +-------------------------------+ |
| | Upload Versi Baru ->          | |
| | Kelola Konten & Sumber ->     | |
| | Log Aktivitas ->              | |
| +-------------------------------+ |
|                                   |
| +-------------------------------+ |
| | Draf Menunggu Tinjauan        | |
| | 2025 · v3 [Draf] [Buka Detail]| |
| +-------------------------------+ |
|                                   |
| +-------------------------------+ |
| | 5 Aktivitas Terbaru (scroll-x)| |
| +-------------------------------+ |
+-----------------------------------+
```

## 4. Anatomi Komponen & Pemetaan Token

| Komponen | Peran & Variasi | Pemetaan Token & Kelas |
|---|---|---|
| Sidebar & `Sheet` navigasi | `AdminLayout` (`w-64` / `w-18` ciut desktop, `Sheet side="left"` `< lg`) | `bg-card/40`, `border-border`, item aktif `bg-primary/10 text-primary` (atau aksen lime terkontrol dengan teks gelap WCAG AA) |
| Judul & subjudul halaman | `<h1>` `24px` + deskripsi `14px` | `Manrope` `600`, `Public Sans`, `--foreground`, `--muted-foreground` |
| Kartu metrik KPI (3 kartu) | `Card` dengan angka `30px` | `tabular-nums`, `Public Sans`, `formatAngka()` |
| Kartu pintasan aksi (3 kartu) | `Card` + ikon `16px` (`Upload`, `FileText`, `History`) | Ikon `text-primary`, `Button variant="outline"` |
| Daftar draf & badge status | `Badge variant="outline"` | Status `Draf` amber (`--status-balanced`), `Valid` hijau (`--status-surplus`), `Perlu Cek Validasi` destruktif (`--destructive`) |
| Tabel 5 aktivitas terbaru | `Table` dalam `Card` | Kolom `Entitas` memakai `JetBrains Mono` `12px`; badge aksi memakai `AUDIT_ACTION_META` |

## 5. Kosakata & Copy Bahasa Indonesia Baku

- **Judul (`<h1>`):** `Ringkasan Panel Admin`
- **Label 3 kartu KPI:**
  1. `Tahun Dipublikasikan` — keterangan: `Tahun data yang berstatus Dipublikasikan di halaman publik.`
  2. `Draf Belum Dipublikasikan` — keterangan: `Versi berstatus Draf yang masih dapat diedit sebelum dipublikasikan.`
  3. `Total Versi Dataset` — keterangan: `Mencakup versi Draf, Dipublikasikan, dan Diarsipkan.`
- **Judul panel draf:** `Draf Menunggu Tinjauan` — keterangan: `Versi Draf berikut belum dipublikasikan ke halaman publik.`
- **Judul panel log:** `5 Aktivitas Terbaru` — keterangan: `Catatan audit terbaru di sistem admin.`
- **Larangan wajib:** Tidak memakai kata `aktif` atau `final` untuk status `published` (selalu `Dipublikasikan`), tidak memakai kata `Draft` berbahasa Inggris (selalu `Draf`), tidak menyebut `neraca beras` sebagai persediaan fisik, dan nol kemunculan kata terlarang untuk alur distribusi.

## 6. Interaksi, State & Aksesibilitas

1. **Penjaga Sesi `AdminLayout`:**
   - `loading` / `checking`: Menampilkan skeleton terstruktur 3 kartu tanpa kilatan konten rahasia.
   - `unauthenticated` / `unconfigured`: Redirect `<Navigate replace to="/admin/login" state={{ from: location.pathname, reason: authError }} />`.
   - `forbidden` (`403`): Menampilkan layar penuh `Alert` destruktif `"Akses Ditolak (403 Forbidden)"`, menampilkan `session.user.email`, tombol `Keluar Akun`, dan `Kembali ke Situs Publik`.
   - `error`: `Alert` destruktif `"Gagal Memverifikasi Sesi Admin"` dengan tombol `Coba Lagi` (`retryVerify()`) dan `Keluar`.
2. **Loading Query:** Angka pada 3 kartu KPI diganti `<Skeleton className="h-9 w-16" />`; tabel aktivitas menampilkan 3 baris `<Skeleton className="h-10 w-full" />`.
3. **Error Query:** Jika `versionsQuery.error` gagal, tampil `Alert variant="destructive"` `"Gagal memuat ringkasan versi"` + tombol `Coba Lagi` (`versionsQuery.refetch()`). Jika `auditQuery.error` gagal, tampil `Alert` destruktif di dalam kartu log + tombol `Coba Lagi`.
4. **Empty State:** Panel `Draf Menunggu Tinjauan` tidak dirender bila nol draf; panel log menampilkan `"Belum ada aktivitas yang tercatat."`.
5. **Responsif & Keyboard:** `375px` menumpuk KPI dan pintasan 1 kolom serta membungkus tabel log agar bisa digulir horizontal; fokus keyboard lengkap pada sidebar/drawer dan seluruh tautan `Link`.

## 7. Kontrak Data, API & Berkas Tersentuh

| Aspek | Kontrak Eksak |
|---|---|
| Path URL | `/admin` (index child di dalam `AdminLayout`) |
| Endpoint | `GET /api/v1/admin/me` (dari `AdminLayout`), `GET /api/v1/admin/versions` (`useAdminVersions()`), `GET /api/v1/admin/audit-log?page=1&limit=5` (`useAdminAuditLog({ page: 1, limit: 5 })`) |
| Status Versi & Aksi Audit | `draft` (`Draf`), `published` (`Dipublikasikan`), `archived` (`Diarsipkan`); 9 aksi `AUDIT_ACTIONS` |
| Berkas Implementasi | `apps/web/src/components/layout/AdminLayout.tsx`, `apps/web/src/features/admin/AdminDashboardPage.tsx`, `apps/web/src/features/admin/adminData.ts` |
