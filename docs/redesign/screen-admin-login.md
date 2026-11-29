---
scope: redesign/screen-admin-login
canonical-for: ["cetak biru layar login admin", "autentikasi supabase admin", "penanganan 403 forbidden login"]
sources: ["apps/web/src/features/admin/AdminLoginPage.tsx", "apps/web/src/hooks/useAdminSession.tsx", "apps/web/src/lib/supabase.ts", "docs/ROLES_WORKFLOW.md", "docs/api/endpoints-admin.md"]
last-verified: 2026-11-29
---

# Cetak Biru Layar Login Admin (`/admin/login`)

> Blueprint desain ulang untuk `AdminLoginPage` (`apps/web/src/features/admin/AdminLoginPage.tsx`), pintu masuk terautentikasi menuju panel pengelola dataset dan konten RiceGuard. Rujukan kosakata dan otorisasi: [Kamus Kosakata](../KAMUS_KOSAKATA.md), [Peran & Alur Kerja](../ROLES_WORKFLOW.md), dan [Endpoint Admin](../api/endpoints-admin.md).

## 1. Tujuan, Pengguna & Mode

- **Pengguna sasaran:** Pengelola data resmi RiceGuard yang akun Supabase Auth-nya telah didaftarkan di tabel `admins` (tanpa pendaftaran mandiri dan tanpa sub-peran bertingkat).
- **Tujuan layar:** Memverifikasi identitas pengelola lewat email dan kata sandi Supabase Auth, menukar token sesi menjadi identitas terverifikasi via `GET /api/v1/admin/me`, serta mengarahkan ke halaman admin tujuan (`state.from` bila berawalan `/admin`, bawaan `/admin`).
- **Mode desain (`Operate`):** Fokus tunggal, tenang, dan presisi. Menghindari ornamen atau ilustrasi dekoratif; menonjolkan kejelasan formulir, pesan galat terstruktur, serta penegasan bahwa situs publik tetap terpisah dari gerbang admin.

## 2. Bayangan Hasil Visual

Dari atas ke bawah, layar berlatar kanvas mineral hangat (`--background`) dengan semburat netral lembut di belakang kartu terpusat vertikal-horizontal (`max-w-md` = `448px`). Di pojok kanan atas tersedia tombol ganti tema terang/gelap (`ToggleTemaButton`) yang sejajar rapi tanpa mengganggu fokus formulir.

1. **Kepala Identitas (Terpusat):** Ikon `Sprout` hijau hutan (`--primary`) + wordmark `RiceGuard` dalam `Manrope` `600` (`18px`), diikuti subjudul ringkas `"Panel Admin Pengelolaan Dataset & Konten"` dalam `Public Sans` `14px` muted.
2. **Zona Peringatan Kontekstual (Kondisional):**
   - Jika variabel Supabase belum terpasang (`!isConfigured`), tampil kartu `Alert` destruktif `"Supabase Belum Dikonfigurasi"` di atas kartu login sambil menjelaskan bahwa halaman publik tetap berjalan normal.
   - Jika pengguna sudah login di Supabase tetapi `GET /api/v1/admin/me` membalas `403 FORBIDDEN` (`status === "forbidden"`), tampil kartu `Alert` destruktif `"Akses Admin Ditolak (403)"` berisi email aktif serta tombol `"Keluar dan Ganti Akun"`.
3. **Kartu Formulir Utama:** Kartu elevated bersudut `12px` (`--card`, `1px solid --border`, bayangan lembut terukur) dengan header ikon gembok `Lock` + judul `<h1>` `"Masuk Panel Admin"` (`Manrope`) dan keterangan `"Gunakan akun admin terdaftar. Pendaftaran mandiri dinonaktifkan."`. Di dalamnya terdapat banner galat inline (jika autentikasi gagal atau sesi `401` berakhir), input `Email`, input `Kata Sandi`, dan tombol penuh selebar kartu `"Masuk"` berwarna hijau hutan (`--primary`).
4. **Tautan Keluar Aman:** Tepat di bawah kartu, tombol ghost ringkas `"← Kembali ke Halaman Publik"` menuju `/`.

## 3. Wireframe Tata Letak (Desktop & Mobile)

### Desktop (`1280px`)

```text
+------------------------------------------------------------------------+
|                                                           [Tema: Terang]|
|                                                                        |
|                        [Sprout] RiceGuard                              |
|             Panel Admin Pengelolaan Dataset & Konten                   |
|                                                                        |
|             +--------------------------------------------+             |
|             | [!] (Kondisional: Alert 403 / !Supabase)   |             |
|             +--------------------------------------------+             |
|                                                                        |
|             +--------------------------------------------+             |
|             | [Lock] Masuk Panel Admin                   |             |
|             | Gunakan akun admin terdaftar. Pendaftaran  |             |
|             | mandiri dinonaktifkan.                     |             |
|             |--------------------------------------------|             |
|             | (Opsional Alert: Autentikasi Gagal)        |             |
|             |                                            |             |
|             | Email                                      |             |
|             | [ admin@riceguard.id                     ] |             |
|             |                                            |             |
|             | Kata Sandi                                 |             |
|             | [ ••••••••••••                           ] |             |
|             |                                            |             |
|             | [                 Masuk                  ] |             |
|             +--------------------------------------------+             |
|                                                                        |
|                    [<- Kembali ke Halaman Publik]                      |
|                                                                        |
+------------------------------------------------------------------------+
```

### Mobile (`375px`)

```text
+-----------------------------------+
|                     [Tema: Terang]|
|        [Sprout] RiceGuard         |
|  Panel Admin Pengelolaan Dataset  |
|            & Konten               |
|                                   |
| +-------------------------------+ |
| | [Lock] Masuk Panel Admin      | |
| | Gunakan akun admin terdaftar. | |
| |-------------------------------| |
| | Email                         | |
| | [ admin@riceguard.id        ] | |
| | Kata Sandi                    | |
| | [ ••••••••••••              ] | |
| | [           Masuk           ] | |
| +-------------------------------+ |
|                                   |
|  [<- Kembali ke Halaman Publik]   |
+-----------------------------------+
```

## 4. Anatomi Komponen & Pemetaan Token

| Elemen | Komponen / Kelas | Token CSS & Tipografi |
|---|---|---|
| Kanvas latar halaman | Container `min-h-svh` terpusat (`px-4 py-12`) | `bg-background`, mode gelap `.dark` sinkron via `useTema` |
| Wordmark & judul kartu | Link logo + `CardTitle` (`<h1>` tunggal) | `Manrope` `600`, `--foreground`, ikon `Sprout` & `Lock` `text-primary` |
| Deskripsi & label form | `CardDescription`, `Label` | `Public Sans` `13px–14px`, `--muted-foreground` / `--foreground` |
| Kartu formulir | `Card` (`max-w-md rounded-xl border bg-card`) | `--card`, `--border`, `--radius-lg` (`12px`–`16px`) |
| Input `Email` & `Kata Sandi` | `Input` (`type="email"`, `type="password"`) | `--input`, fokus `2px solid var(--ring)` |
| Kode env / teknis | `<code>` pada alert konfigurasi | `JetBrains Mono` `12px`, latar `--muted` |
| Tombol submit primer | `Button` penuh `w-full` | `--primary` (`oklch(0.45 0.12 150)`), `--primary-foreground`, transisi `150ms` |
| Alert error & `403` | `Alert variant="destructive"` | `--destructive`, ikon `AlertCircle` / `ShieldAlert` |

## 5. Kosakata & Copy Bahasa Indonesia Baku

- **Judul halaman (`<h1>`):** `Masuk Panel Admin`
- **Subjudul merek:** `Panel Admin Pengelolaan Dataset & Konten`
- **Keterangan formulir:** `Gunakan akun admin terdaftar. Pendaftaran mandiri dinonaktifkan.`
- **Label & placeholder:** `Email` (`admin@riceguard.id`), `Kata Sandi` (`••••••••`), tombol `Masuk`, status loading `Memverifikasi...`, tautan `Kembali ke Halaman Publik`.
- **Alert belum terkonfigurasi:** `Supabase Belum Dikonfigurasi` — menjelaskan kebutuhan `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY` di `apps/web/.env`, serta menegaskan situs publik tetap dapat diakses normal.
- **Alert 403:** `Akses Admin Ditolak (403)` — `Email aktif: <email>`, tombol `Keluar dan Ganti Akun`.
- **Validasi kosong lokal:** `Masukkan email dan kata sandi admin.`

## 6. Interaksi, State & Aksesibilitas

1. **Already Authenticated:** Saat `status === "authenticated"`, langsung `<Navigate replace to={target} />` (`state.from` jika diawali `/admin`, selain itu `/admin`).
2. **Loading / Checking (`status === "loading" | "checking"`):** Input dan tombol dinonaktifkan (`disabled`), tombol menampilkan spinner `Loader2` + teks `Memverifikasi...` untuk mencegah pengiriman ganda.
3. **Unconfigured (`!isConfigured`):** Menampilkan `Alert` destruktif di atas kartu dan menonaktifkan formulir (`disabled={!isConfigured}`).
4. **Error & 401 Sesi Berakhir:**
   - Error Supabase (`signInWithPassword`) atau form kosong ditampilkan pada `Alert` destruktif `Autentikasi Gagal` di dalam kartu.
   - Jika `status === "unauthenticated"` akibat redirect dari `AdminLayout` (`state.reason` saat `401 UNAUTHORIZED`), alasan sesi berakhir tampil langsung di `Alert` tersebut.
5. **403 Forbidden (`status === "forbidden"`):** Akun valid di Supabase namun `user_id` tidak ada di tabel `admins`; banner destruktif terpisah menampilkan email aktif dan tombol `Keluar dan Ganti Akun` (`signOut()`).
6. **Responsif & Aksesibilitas:** Padding `px-4` pada `375px` menjaga kartu tetap proporsional tanpa scroll horizontal; `autoComplete="email"` dan `autoComplete="current-password"` mendukung pengelola sandi; semua kontrol fokus memiliki cincin `2px solid var(--ring)` dan navigasi `Tab` berurutan (`Email` → `Kata Sandi` → `Masuk` → `Kembali ke Halaman Publik`).

## 7. Kontrak Data, API & Berkas Tersentuh

| Aspek | Kontrak Eksak |
|---|---|
| Path URL | `/admin/login` (di dalam `AdminSessionBoundary`, di luar `AdminLayout`) |
| Autentikasi Klien | `supabase.auth.signInWithPassword({ email, password })` dan `supabase.auth.signOut()` (`src/lib/supabase.ts`) |
| Verifikasi Backend | `GET /api/v1/admin/me` dengan header `Authorization: Bearer <JWT>` → `{ user_id, nama, email }` (`401 UNAUTHORIZED`, `403 FORBIDDEN`) |
| Hook & State | `useAdminSession()` (`src/hooks/useAdminSession.tsx`), `setTokenAdmin()`, `useTema()` |
| Berkas Implementasi | `apps/web/src/features/admin/AdminLoginPage.tsx`, `apps/web/src/hooks/useAdminSession.tsx`, `apps/web/src/router.tsx` |
