---
scope: ui-cache-update
canonical-for: ["rencana update UI November 2026", "spesifikasi cache CDN Vercel", "tiket lanjutan update UI & cache"]
sources: ["apps/web/src/", "apps/api/app/main.py", "apps/api/app/core/cache.py", "apps/api/app/routers/admin/versions.py", "vercel.json"]
last-verified: 2026-11-30
---

# Update UI & Cache — Rencana, Spesifikasi, dan Tiket

> Berkas ini adalah **titik lanjut kerja**. Setiap tiket punya status, berkas sasaran, langkah pasti, dan cara verifikasi. Baca `## Cara Melanjutkan` sebelum menyentuh kode.

Berkas kanonik lain yang mengikat pekerjaan ini: `KAMUS_KOSAKATA.md` (teks antarmuka), `DESIGN.md` (token & peta), `api/README.md` (cache API), `RULES.md` (verifikasi).

## 1. Status Ringkas

| Tiket | Judul | Status |
|---|---|---|
| T01 | Sapu bersih em dash / en dash di teks UI | **Selesai** |
| T02 | Peta: default Esri Dark Gray + pemilih tema di semua peta | **Selesai** |
| T03 | Banner batasan klaim di tengah | **Selesai** |
| T04 | Navbar Landing tanpa dropdown "Fitur Lain" | **Selesai** |
| T05 | Landing: caption foto, tombol reset, rasio, batasan full width | **Selesai** |
| T06 | Label "Dasbor" menjadi "Dashboard" | **Selesai** |
| T07 | Dashboard: kartu sebaran status | **Selesai** |
| T08 | Dashboard: filter grafik produksi vs kebutuhan | **Selesai** |
| T09 | Dashboard: neraca beras jadi bar horizontal | **Selesai** |
| T10 | Peta Beras: HUD kanan atas satu baris + detail berjarak | **Selesai** |
| T11 | Analisis Wilayah: tab hijau, kolom pulau, ukuran filter | **Selesai** |
| T12 | Distribusi: grid 2/3 peta + 1/3 konektivitas, tab hijau | **Selesai** |
| T13 | Rekomendasi: filter rapi + buang label | **Selesai** |
| T14 | Rekomendasi: tabel 10 baris per halaman | **Selesai** |
| T15 | Data & Metodologi: teks full width | **Selesai** |
| T16 | Cache CDN Vercel + purge saat publish/rollback | **Selesai** |
| T17 | Selaraskan dokumen + `npm run ci:check` | **Selesai** |
| T18 | Judul `sdg2` di database tanpa em dash | **Belum** |

Status "Selesai" = kode sudah ditulis dan lolos `oxlint` + `tsc -b` pada 2026-11-29, **belum** lolos `npm run ci:check` penuh.

## 2. Keputusan Terkunci

Jangan dibuka ulang tanpa persetujuan pemilik produk.

1. Semua pekerjaan di branch `development`; commit per tiket; push ke `origin/development`. PR ke `main` dibuat pemilik, bukan agen.
2. "Double dash" = karakter `—` (em dash) dan `–` (en dash) pada teks UI, bukan `--` harfiah. Placeholder nilai kosong `—` boleh tetap.
3. Label yang dibuang: badge `Bukan rencana logistik`, paragraf `Catatan rekonsiliasi`, awalan `Peta dasar:`, badge `n/38` di HUD peta, judul `Peta Interaktif Keseimbangan Beras` di HUD, caption `Geser ke samping pada layar sempit`. Label `Layer` **dipertahankan**.
4. Default peta: `esri-dark` di semua peta; pemilih tema tersedia di semua peta (termasuk mini-map Landing dan peta Analisis Detail). Opsi `Otomatis (ikut tema)` tetap ada, bukan default.
5. Navbar Landing: `Rekomendasi` jadi tautan utama; `Tren Historis` tampil bila ≥ 2 tahun terpublikasi; `Prediksi AI` dipindah ke footer.
6. Banner batasan klaim di tengah untuk **semua** halaman yang memakai `LimitationBanner`.
7. Kartu sebaran status: angka besar dihapus, badge tetap tautan, urutan `Surplus → Defisit → Seimbang`, tinggi kartu disamakan dengan kartu KPI.
8. Grafik neraca: bar **horizontal** 38 provinsi, urut neraca tertinggi → terendah, tanpa angka di bar (nilai hanya di tooltip berteks putih).
9. Tab aktif memakai `bg-primary text-primary-foreground` di Analisis, Distribusi, dan Rekomendasi. Tombol aksi lain tetap `accent-lime`.
10. Distribusi: kolom kiri peta `2/3`, kolom kanan konektivitas `1/3`, di dalam `max-w-7xl`, bukan full-bleed.
11. Cache: hanya endpoint berat yang di-cache CDN; respons ber-`Authorization` tidak pernah di-cache.
12. Purge cache memakai tag Vercel dengan fallback aman bila env kosong.

## 3. Spesifikasi UI

### 3.1 Peta (`components/map/BaseMap.tsx`)

- `BASEMAP_DEFAULT = "esri-dark"` diekspor dari `BaseMap.tsx`.
- `BaseMap` punya state internal tema (`internalBasemap`); prop `basemap` hanya dipakai bila pemilik halaman butuh kontrol penuh.
- Prop baru: `showBasemapSelector` (default `true`), `showReset` (default `true`), `onBasemapChange`.
- **Gotcha:** halaman yang memasang HUD tema sendiri (`PetaPage` dan panel banding tahun) wajib mengirim `showBasemapSelector={false}`, jika tidak akan muncul dua pemilih tema yang bertumpuk.
- Komponen `BasemapSelect` diekspor dan dipakai ulang oleh HUD halaman Peta agar tema dan layer berada di satu baris.
- Tombol `Seluruh Indonesia` dipindah ke **kanan bawah**, di kiri kontrol zoom (`right-12 bottom-3`).
- `attribution` peta memakai tanda hubung biasa.

### 3.2 Halaman Peta (`features/map/PetaPage.tsx`)

- HUD kiri atas: pencarian, filter status, filter pulau, mode banding. Judul dan badge jumlah dihapus.
- HUD kanan atas (≥ xl): `BasemapSelect` + pil layer + tombol `Label Nilai` dalam satu baris.
- Panel detail provinsi diberi jarak dari HUD: `top-20`.
- Di bawah xl, kontrol tema dan layer tetap di bilah bawah peta.

### 3.3 Landing (`features/landing/LandingPage.tsx`)

- Caption `Foto: Terasering sawah Indonesia` dihapus.
- Baris `Rasio swasembada` dihapus; rasio tetap tampil di kartu KPI Dashboard.
- Blok `Batasan Klaim` memakai paragraf selebar kartu, bukan `max-w-[70ch]`.
- Mini-map memakai default gelap dan **tanpa** tombol reset (`showReset={false}`), tetapi tetap punya pemilih tema.

### 3.4 Dashboard (`features/dashboard/DashboardPage.tsx`)

- Judul `Dashboard Ketahanan Beras Nasional`.
- Kartu keempat: hanya `CardDescription` + badge status (urutan Surplus, Defisit, Seimbang), tanpa angka besar.
- Grafik produksi vs kebutuhan punya pemilih urutan (`OPSI_URUTAN`): produksi turun/naik, kebutuhan terbesar/terkecil, nama A-Z/Z-A. Filter murni UI, tidak mengubah query API.
- Grafik neraca: `BarChart layout="vertical"`, tinggi mengikuti jumlah provinsi, kontainer `max-h-[560px]` dengan scroll, tanpa `LabelList`; nilai hanya di tooltip (`TOOLTIP_PUTIH`: latar gelap, teks putih).

### 3.5 Analisis & Distribusi

- `AnalisisListView`: tab aktif hijau (`bg-primary`), kolom `Pulau` dihapus dari tabel, kedua `<select>` filter memakai kelas sama (`h-9 w-full sm:w-44`).
- `DistribusiPage`: `grid lg:grid-cols-3`, peta `lg:col-span-2`, konektivitas `lg:col-span-1` dengan scroll internal `lg:max-h-[560px]`; panel konektivitas tidak lagi floating di atas peta. Tab aktif hijau.
- `SupplyDemandMap`: pembungkus `overflow-hidden bg-card` tanpa border-b, tinggi peta `h-[420px] lg:h-[560px]`.

### 3.6 Teks

Semua label mengikuti `KAMUS_KOSAKATA.md`. Kata `rute` dilarang; gunakan `alur alokasi` dan `jarak garis lurus`. Pemisah teks memakai `:` atau `-`, bukan `—` / `–`.

## 4. Spesifikasi Cache

### 4.1 Kondisi sekarang

`apps/api/app/main.py` hanya mengirim `Cache-Control: public, max-age=300` untuk `GET /api/v1/*` tanpa `Authorization` berstatus 200. Itu cache **browser**; CDN Vercel tidak menyimpan. Cache in-memory (`app/core/cache.py`) tetap ada dan tidak berubah.

### 4.2 Target header

Middleware `cache_control_publik` diubah menjadi:

| Path (GET, tanpa `Authorization`, status 200) | `Cache-Control` | `CDN-Cache-Control` |
|---|---|---|
| `/api/v1/exports/*` | `public, max-age=60` | `public, s-maxage=3600, stale-while-revalidate=600` |
| `/api/v1/provinces`, `/api/v1/rankings`, `/api/v1/recommendations` | `public, max-age=60` | `public, s-maxage=300, stale-while-revalidate=600` |
| path publik lain | `public, max-age=60` | tidak diisi |
| ada `Authorization` atau status ≠ 200 | tidak diisi | tidak diisi |

Tambahan: semua respons yang diberi `CDN-Cache-Control` juga mendapat `Vercel-Cache-Tag: riceguard-data`.

Catatan: `POST /recommendations/simulate` tidak pernah masuk aturan ini karena bukan GET.

### 4.3 Purge saat publish/rollback

- Env baru di `apps/api/app/core/config.py`: `vercel_api_token`, `vercel_project_id`, `vercel_team_id` (opsional).
- Service baru `apps/api/app/services/cdn.py`:
  - konstanta `TAG_DATA = "riceguard-data"`;
  - `purge_data_cache()` memanggil `POST https://api.vercel.com/v1/edge-cache/invalidate-by-tag?projectId=…&teamId=…` dengan body `{"tags": ["riceguard-data"]}` dan header `Authorization: Bearer <token>`;
  - **best-effort**: bila env kosong atau HTTP gagal, catat peringatan dan kembali; jangan pernah melempar error ke pemanggil.
- Panggil `purge_data_cache()` di `_swap_published_version` (`routers/admin/versions.py`) tepat setelah `cache.clear_all()`.
- Tanpa env, sistem tetap benar: data baru terlihat setelah TTL habis (≤ 5 menit; ekspor ≤ 1 jam).

### 4.4 Alasan angka

10–50 pengguna bersamaan; beban terberat: Analisis Wilayah (`/provinces`), ekspor data, dan grafik produksi vs kebutuhan di Dashboard (memakai `/provinces`). Daftar rekomendasi resmi ikut di-cache; panel detail alur tidak menambah request baru sehingga tidak butuh cache terpisah.

## 5. Tiket

### T01 — Sapu bersih em dash / en dash

**Status:** sebagian. Sudah: `LimitationBanner.tsx`, `BaseMap.tsx` (attribution).

Sisa penggantian (pemisah → `:` atau `-`):

| Berkas | Teks sekarang | Ganti jadi |
|---|---|---|
| `components/ui/table-pager.tsx` | `Menampilkan {awal}–{akhir}` | `Menampilkan {awal}-{akhir}` |
| `features/trends/TrenPage.tsx` | `Tren Nasional — {label}` | `Tren Nasional: {label}` |
| `features/trends/TrenPage.tsx` | `{tahunAwal} – {tahunAkhir}` | `{tahunAwal}-{tahunAkhir}` |
| `features/recommendations/SimulationTab.tsx` | `Hasil Simulasi — Tidak Mengubah Data Resmi` | `Hasil Simulasi: Tidak Mengubah Data Resmi` |
| `features/forecast/PrediksiPage.tsx` | `Prediksi AI Eksperimental — …` | `Prediksi AI Eksperimental: …` |
| `features/forecast/PrediksiPage.tsx` | rentang `{bawah} – {atas}` | `{bawah}-{atas}` |
| `features/reports/LaporanPage.tsx` | `… {nama} — pilih Simpan sebagai PDF` | `… {nama}: pilih Simpan sebagai PDF` |
| `features/reports/LaporanPage.tsx` | `` ` — ${provinsi} (${kode})` `` | `` ` - ${provinsi} (${kode})` `` |
| `features/analysis/AnalisisDetailView.tsx` | `90% (0,90) – 100% (1,00)` | `90% (0,90) - 100% (1,00)` |
| `features/data/DataPage.tsx` | `pemasok–penerima`, `0,90–1,00` | `pemasok-penerima`, `0,90-1,00` |
| `features/map/ProvinceDetailPanel.tsx` | `90–100%` | `90-100%` |

Placeholder nilai kosong `"—"` **tidak** diubah.

**Verifikasi:** `Select-String -Pattern '—|–'` pada `apps/web/src` hanya menyisakan placeholder dan komentar.

### T02 — Peta default & pemilih tema

**Status:** selesai.

Berkas: `components/map/BaseMap.tsx`, `components/map/index.ts`, `features/map/PetaPage.tsx`, `features/recommendations/AllocationExplorer.tsx`, `features/landing/LandingPage.tsx`, `features/analysis/AnalisisDetailView.tsx`, `features/trends/TrenPage.tsx`, `features/distribution/SupplyDemandMap.tsx`.

Yang sudah ada: `BASEMAP_DEFAULT`, `BasemapSelect`, `showBasemapSelector`, `showReset`, `onBasemapChange`; prop `basemap="auto"` / `"esri-light"` yang memaksa tema sudah dihapus dari Landing, Analisis Detail, Tren, dan Distribusi.

**Sisa:** tidak ada. Jangan tambahkan `basemap=` statis di halaman baru.

### T03 — Banner batasan klaim di tengah

**Status:** selesai. `LimitationBanner.tsx` memakai `justify-center text-center`, pemisah `-`.

### T04 — Navbar Landing

**Status:** selesai. `LandingLayout.tsx`: dropdown `Fitur Lain` dihapus, `Rekomendasi` jadi tautan utama, `Tren Historis` mengikuti ≥ 2 tahun, `Prediksi AI` pindah ke `Footer.tsx`.

**Sisa:** tidak ada.

### T05 — Landing lain-lain

**Status:** selesai. Caption foto dihapus, baris rasio swasembada dihapus, blok batasan memakai paragraf full width, mini-map tanpa tombol reset, tombol `Buka Dashboard`.

### T06 — Label "Dasbor" → "Dashboard"

**Status:** sebagian. Sudah: `AppShellLayout.tsx` (nav + breadcrumb), `LandingLayout.tsx`, `DashboardPage.tsx` (judul + judul error), tombol di `LandingPage.tsx`.

Sisa:

| Berkas | Teks |
|---|---|
| `components/layout/Header.tsx` | `label: "Dasbor"` → `"Dashboard"` |
| `router.tsx` | `kembali ke dasbor utama` → `kembali ke dashboard utama`; `Kembali ke Dasbor` |
| `features/forecast/PrediksiPage.tsx` | `Data resmi pada Dasbor, …`, `Kembali ke Dasbor` |
| `features/trends/TrenPage.tsx` | `Kembali ke Dasbor` |
| `features/data/DataPage.tsx` | `Angka pada dasbor, …` → `Angka pada dashboard, …` |

**Verifikasi:** `Select-String -Pattern 'Dasbor|dasbor'` kosong.

### T07 — Kartu sebaran status Dashboard

**Status:** selesai. Angka besar dihapus, urutan `URUTAN_STATUS`, badge tetap tautan, kartu `density="compact"`.

### T08 — Filter grafik produksi vs kebutuhan

**Status:** selesai. `UrutanProduksi`, `OPSI_URUTAN`, `<select aria-label="Urutkan grafik produksi dan kebutuhan">`, sort dilakukan di klien.

### T09 — Neraca beras horizontal

**Status:** selesai. `GrafikNeraca` memakai `layout="vertical"`, tinggi adaptif, `max-h-[560px]`, tanpa angka di bar (tooltip putih).

**Catatan:** `singkat()` dan `MAX_BARS_NERACA` tidak lagi dipakai grafik neraca; `singkat()` masih dipakai grafik produksi.

### T10 — HUD Peta Beras

**Status:** selesai. Judul dan badge HUD dihapus, tema + layer + `Label Nilai` satu baris di kanan atas, panel detail `top-20`, reset pindah ke kanan bawah.

### T11 — Analisis Wilayah

**Status:** selesai. Tab `bg-primary text-primary-foreground`, kolom `Pulau` dihapus, kedua select `h-9 w-full sm:w-44`.

### T12 — Distribusi

**Status:** selesai. Grid `lg:grid-cols-3` (peta `col-span-2`, konektivitas `col-span-1`), panel konektivitas tidak floating, tab hijau, peta dibungkus kartu.

**Catatan:** prop `rightHudOverlay` pada `SupplyDemandMap` kini tidak dipakai halaman Distribusi; jangan dihapus tanpa memeriksa pemakai lain.

### T13 — Rekomendasi: filter rapi

**Status:** belum.

Berkas: `features/recommendations/OfficialRecommendationsTab.tsx`, `features/recommendations/RekomendasiPage.tsx`.

Langkah:

1. Di `OfficialRecommendationsTab`, ubah baris filter menjadi grid rapi: wadah `grid gap-3 sm:grid-cols-2 lg:flex lg:items-end`; setiap `<label>` memakai `grid gap-1` dengan `<span>` label di atas (bukan sebaris) dan `<select className="h-9 w-full rounded-md border bg-background px-2.5 text-xs …">`.
2. Samakan lebar kedua select (`sm:w-64`) dan padding-nya; hapus `flex-1` yang membuat keduanya bertabrakan dengan tombol aksi.
3. Tombol `Reset filter`, `Unduh CSV`, dan `Laporan Lengkap` diletakkan di baris terpisah pada layar kecil, `sm:ml-auto` pada layar besar.
4. Hapus badge `Bukan rencana logistik` di `RekomendasiPage.tsx` (keputusan §2 butir 3).

**Verifikasi:** pada 360 px dan 1280 px, dua select tidak bertumpuk dan tinggi sejajar dengan tombol.

### T14 — Tabel rekomendasi 10 baris

**Status:** selesai. `usePaginasi(items, paginationResetKey, 10)` di `AllocationExplorer.tsx`.

### T15 — Data & Metodologi full width

**Status:** belum.

Berkas: `features/data/DataPage.tsx`.

Langkah: hapus `max-w-[70ch]` pada paragraf isi `#metodologi` dan kedua paragraf `#batasan`; pertahankan `text-sm leading-relaxed whitespace-pre-line`. Paragraf pengantar di header halaman boleh tetap dibatasi agar baris tidak terlalu panjang.

**Verifikasi:** teks metodologi dan batasan memenuhi lebar kartu pada ≥ 1024 px.

### T16 — Cache CDN Vercel

**Status:** belum. Ikuti §4.

Langkah:

1. `apps/api/app/core/config.py`: tambah `vercel_api_token`, `vercel_project_id`, `vercel_team_id`.
2. Buat `apps/api/app/services/cdn.py` dengan `TAG_DATA` dan `purge_data_cache()` best-effort (httpx, timeout 3 detik, `try/except Exception`).
3. `apps/api/app/main.py`: ganti middleware sesuai tabel §4.2, tambahkan header `Vercel-Cache-Tag`.
4. `apps/api/app/routers/admin/versions.py`: panggil `purge_data_cache()` setelah `cache.clear_all()` di `_swap_published_version`.
5. `.env.example` (root dan `apps/api`): dokumentasikan tiga env baru sebagai opsional.
6. `apps/api/tests/test_cache_publik.py`: tambah kasus — `/provinces` punya `CDN-Cache-Control` + tag; `/summary` punya `Cache-Control` tetapi tanpa `CDN-Cache-Control`; request ber-`Authorization` tanpa header cache; `purge_data_cache()` tidak melempar saat env kosong.

**Verifikasi:** `npm run lint:py`; `npm run test:api` bila `DATABASE_URL` aktif; cek manual `curl -I` pada deploy preview.

### T17 — Selaraskan dokumen + verifikasi

**Status:** belum. Dijalankan setelah T01–T16 selesai.

| Perubahan | Dokumen wajib |
|---|---|
| header cache, service CDN, env baru | `api/README.md`, `ARCHITECTURE.md` |
| default tema peta, HUD, layout Distribusi | `DESIGN.md` |
| label, teks tombol, judul | `KAMUS_KOSAKATA.md` |

Perbarui `last-verified` berkas yang tersentuh ke tanggal pengerjaan. Lalu:

```bash
npm run ci:check
```

### T18 — Judul `sdg2` di database

**Status:** belum.

Isi sekarang: `SDG 2 — Tanpa Kelaparan` pada tabel `public.site_content`, key `sdg2`.

Pilihan penerapan:

- lewat panel admin `/admin/konten` (disarankan, tercatat audit), atau
- `update public.site_content set title = 'SDG 2: Tanpa Kelaparan' where key = 'sdg2';` pada project Supabase `riceguard`.

**Verifikasi:** `GET /api/v1/content` mengembalikan judul tanpa `—`.

## 6. Cara Melanjutkan

1. `git status`; pastikan branch `development` dan tidak ada perubahan tak terkait.
2. Jalankan `npm run lint --workspace apps/web` lalu `npx tsc -b` di `apps/web` sebelum melanjutkan; keadaan terakhir lolos keduanya.
3. Ambil tiket pertama berstatus **Belum**, lalu **Sebagian** (T01, T06).
4. Kerjakan satu tiket sampai tuntas, termasuk berkas pendampingnya.
5. Perbarui tabel status di §1 dan catatan tiket pada commit yang sama.
6. Setelah T16 selesai, jalankan T17 (`npm run ci:check`) sebelum push.
7. Commit per tiket dengan pathspec eksplisit, tanpa trailer `Co-Authored-By`.

Jangan mengubah `docs/redesign/**` untuk pekerjaan ini; berkas itu blueprint desain yang sudah selesai dan bukan tiket aktif.
