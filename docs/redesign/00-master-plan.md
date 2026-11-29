---
scope: redesign-master-plan
canonical-for: ["visi visual redesign frontend", "arsitektur shell terpadu", "urutan implementasi redesign", "peta 23 dokumen redesign"]
sources: ["references/README.md", "docs/DESIGN.md", "docs/KAMUS_KOSAKATA.md", "apps/web/src/router.tsx"]
last-verified: 2026-11-29
---

# Rencana Induk Redesign Frontend RiceGuard

> Dokumen ini menetapkan arah visual, batasan domain, arsitektur shell, peta lengkap 23 dokumen redesign (`4` fondasi + `19` cetak biru layar), serta urutan implementasi bertahap untuk pembaruan antarmuka web RiceGuard.

Rujukan pendamping: [Token Desain & Tipografi](./01-design-tokens.md) · [Standar Bahasa & Kosakata](./02-bahasa-kosakata.md) · [Shell Navigasi & Peta](./03-shell-navigasi-peta.md) · [Spesifikasi Desain Eksisting](../DESIGN.md) · [Kamus Kosakata](../KAMUS_KOSAKATA.md).

---

## 1. Tujuan & Arah Visual Terpadu

Redesign ini mengangkat kualitas visual RiceGuard dari antarmuka utilitas standar menjadi **sistem web analitik ketahanan pangan berkarakter editorial agraris** yang jernih, terpercaya, dan mudah dibaca di lapangan maupun ruang rapat kebijakan.

### 1.1 Sintesis Lima Referensi Desain

Seluruh gaya mengacu pada [daftar referensi visual](../../references/README.md) yang disatukan ke dalam satu dunia visual terang (*light-editorial agrarian*):

1. **VERDA (`landing-verda.jpg`):** navbar pil mengambang di halaman depan, fotografi terasering sawah Indonesia yang bernapas, dan kartu KPI kaca terang di atas hero.
2. **AgriSync (`landing-agrisync.jpg`):** permukaan mineral putih-hangat, hijau hutan primer, dan aksen limau terkontrol (`--accent-lime`) khusus untuk pil aktif, sorotan bento, dan CTA utama.
3. **Natura Harvest (`landing-natura-harvest.jpg`):** tipografi display `Manrope` berwibawa, strip 4 KPI nasional berhierarki tegas, dan daftar interaktif bernuansa agraris.
4. **CargoWave (`landing-cargowave.png`):** struktur 4 kartu alur cara kerja yang lugas untuk menjelaskan alur data hingga alokasi pasokan.
5. **Sourcea (`map-sourcea-network.jpg`):** arsitektur peta kanvas penuh dengan panel HUD mengambang, simpul halo pemasok–penerima, dan lengkung alur Bezier — **diadaptasi dari tema gelap menjadi kartu frosted-light** di atas basemap terang `esri-light`.

### 1.2 Disiplin Keterbacaan & Ketahanan Produk

- **Dominasi mode terang:** seluruh 19 layar (termasuk peta `/peta` dan `/distribusi`) memakai mode terang mineral hangat sebagai bawaan; mode gelap (`.dark`) tetap dipertahankan penuh lewat pengalih tema.
- **Tiga mode kerja antarmuka:**
  - *Editorial Persuasion* pada `/` (`LandingPage`) untuk narasi publik dan konteks SDG 2.
  - *Spatial Full-Canvas HUD* pada `/peta` dan `/distribusi` untuk eksplorasi geospasial tanpa scrollbar ganda.
  - *Operate Precision* pada `/dashboard`, `/analisis`, `/rekomendasi`, `/tren`, `/data`, `/laporan`, `/prediksi`, serta seluruh `/admin/*` dengan kontrol seragam, tabel rapat `tabular-nums`, dan transisi cepat `150–250 ms`.
- **Anti-slop UI:** dilarang memakai teks gradien, efek kaca dekoratif tanpa konteks kanvas, kartu bersarang, baris label *eyebrow* berlebih di atas judul, maupun bayangan ganda bersama border 1 px.

---

## 2. Prinsip Desain & Batasan Domain Tak-Terganggu-Gugat

Pembaruan visual **tidak boleh** mengubah kontrak perhitungan, keamanan, maupun batasan klaim sistem:

1. **Sumber tunggal perhitungan:** seluruh angka neraca, rasio, status, kuantil, dan alokasi tetap berasal dari FastAPI (`packages/riceguard_calc`). Frontend dilarang menghitung rumus.
2. **Redundansi non-warna wajib:** status provinsi (`Surplus`, `Seimbang`, `Defisit`) selalu tampil dengan label teks, ikon arah (`ArrowUpRight`, `Minus`, `ArrowDownRight`), pola legenda (`solid`, `garis`, `titik`), serta simbol `[+]`, `[=]`, `[-]` pada cetak laporan.
3. **Status mengikuti kolom `status`:** kategori provinsi selalu membaca field API `status` (`surplus` / `balanced` / `defisit`), bukan tanda negatif/positif `rice_balance_ton` (misalnya Kalimantan Barat berstatus `Seimbang` walau nilai neracanya negatif).
4. **Banner batasan klaim (`LimitationBanner`):** wajib tampil konsisten di `/dashboard`, `/peta`, `/distribusi`, `/rekomendasi`, dan `/rekomendasi/simulasi` dengan tautan langsung ke `/data#batasan`.
5. **Gating fitur ketat:** menu dan halaman `/tren` tersembunyi jika `butuh_minimal_2_tahun === true`; menu `/prediksi` hanya dirender jika `GET /forecast` berstatus `200`, dan error `503` menampilkan pesan jujur `"Prediksi belum tersedia"` tanpa angka pengganti.
6. **Isolasi prediksi AI:** angka `/prediksi` tidak pernah masuk ke KPI resmi, peta resmi, rekomendasi, maupun laporan cetak.
7. **Larangan kata `"rute"` & `"stok"`:** seluruh copy UI, label peta, tooltip, dan wireframe wajib memakai **alur alokasi**, **jarak garis lurus**, dan **Neraca Beras** (`rice_balance_ton`).
8. **Kontrak teknis tidak berubah:** path URL, parameter query, nama field JSON API, enum DB, dan header CSV/XLSX tetap dipertahankan 100%.

---

## 3. Arsitektur Dua Shell Publik & Shell Admin

| Shell | Cakupan Halaman | Pola Tata Letak |
|---|---|---|
| `LandingLayout` | `/` | Navbar pil mengambang di atas hero foto udara terasering + konten editorial + footer ringkas |
| `AppShellLayout` | 11 layar aplikasi publik + 404 publik | Sidebar kiri kolapsibel (`256px` / `72px`) + utility bar (`YearSelect`, status versi, tema) + slot `LimitationBanner` + area konten standar (`max-w-7xl`) atau kanvas penuh (`100svh`) |
| `AdminLayout` | 6 layar panel admin + 404 admin (`/admin/login` mandiri) | Sidebar kiri `256px` selaras token `AppShellLayout` + badge `Admin` limau + kartu identitas admin + guard sesi JWT |

Rincian lengkap ukuran, breakpoint (`375 px`, `768 px`, `1280 px`), dan perilaku *bottom sheet* peta ada di [Shell Navigasi & Peta](./03-shell-navigasi-peta.md).

---

## 4. Peta 23 Dokumen Redesign

### 4.1 Dokumen Fondasi (4 Berkas)

| Berkas | Cakupan Kanonik | Status |
|---|---|---|
| [00-master-plan.md](./00-master-plan.md) | Rencana induk, sintesis visual, arsitektur & gelombang implementasi | Aktif |
| [01-design-tokens.md](./01-design-tokens.md) | Token warna OKLCH (`:root`, `.dark`, `@theme inline`), `--hud-*`, tipografi `Manrope`/`Public Sans`/`JetBrains Mono`, override Leaflet & Recharts | Aktif |
| [02-bahasa-kosakata.md](./02-bahasa-kosakata.md) | Migrasi 100% Bahasa Indonesia baku (`Dasbor`, `Peta Beras`, `Seimbang`, `Neraca Beras`, `Draf`/`Dipublikasikan`/`Diarsipkan`), kata terlarang | Aktif |
| [03-shell-navigasi-peta.md](./03-shell-navigasi-peta.md) | `LandingLayout`, `AppShellLayout`, `AdminLayout`, 404, HUD peta kanvas penuh, lengkung Bezier `FlowLines` & basemap `esri-light` | Aktif |

### 4.2 Cetak Biru Layar Publik Inti (6 Berkas)

| Path URL | Layar / Komponen | Shell | Cetak Biru |
|---|---|---|---|
| `/` | `LandingPage` | `LandingLayout` | [screen-landing.md](./screen-landing.md) |
| `/dashboard` | `DashboardPage` | `AppShellLayout` | [screen-dashboard.md](./screen-dashboard.md) |
| `/peta` | `PetaPage` (+ mode `?compare=1`) | `AppShellLayout` (kanvas penuh) | [screen-peta.md](./screen-peta.md) |
| `/analisis` | `AnalisisListView` | `AppShellLayout` | [screen-analisis-daftar.md](./screen-analisis-daftar.md) |
| `/analisis/:kode` | `AnalisisDetailView` | `AppShellLayout` | [screen-analisis-detail.md](./screen-analisis-detail.md) |
| `/distribusi` | `DistribusiPage` | `AppShellLayout` (kanvas penuh) | [screen-distribusi.md](./screen-distribusi.md) |

### 4.3 Cetak Biru Layar Publik Alat & Transparansi (6 Berkas)

| Path URL | Layar / Komponen | Shell | Cetak Biru |
|---|---|---|---|
| `/rekomendasi` | `OfficialRecommendationsTab` | `AppShellLayout` | [screen-rekomendasi.md](./screen-rekomendasi.md) |
| `/rekomendasi/simulasi` | `SimulationTab` | `AppShellLayout` | [screen-rekomendasi-simulasi.md](./screen-rekomendasi-simulasi.md) |
| `/tren` | `TrenPage` | `AppShellLayout` | [screen-tren.md](./screen-tren.md) |
| `/data` | `DataPage` | `AppShellLayout` | [screen-data.md](./screen-data.md) |
| `/laporan` | `LaporanPage` + `laporan.html` | `AppShellLayout` + cetak A4 | [screen-laporan.md](./screen-laporan.md) |
| `/prediksi` | `PrediksiPage` | `AppShellLayout` | [screen-prediksi.md](./screen-prediksi.md) |

### 4.4 Cetak Biru Layar Admin (7 Berkas)

| Path URL | Layar / Komponen | Shell | Cetak Biru |
|---|---|---|---|
| `/admin/login` | `AdminLoginPage` | Mandiri | [screen-admin-login.md](./screen-admin-login.md) |
| `/admin` | `AdminDashboardPage` | `AdminLayout` | [screen-admin-dashboard.md](./screen-admin-dashboard.md) |
| `/admin/versi` | `AdminVersionsPage` | `AdminLayout` | [screen-admin-versi.md](./screen-admin-versi.md) |
| `/admin/versi/baru` | `AdminUploadWizardPage` | `AdminLayout` | [screen-admin-upload.md](./screen-admin-upload.md) |
| `/admin/versi/:id` | `AdminVersionDetailPage` | `AdminLayout` | [screen-admin-versi-detail.md](./screen-admin-versi-detail.md) |
| `/admin/konten` | `AdminContentPage` | `AdminLayout` | [screen-admin-konten.md](./screen-admin-konten.md) |
| `/admin/log` | `AdminAuditLogPage` | `AdminLayout` | [screen-admin-log.md](./screen-admin-log.md) |

---

## 5. Rencana Fase Implementasi & Verifikasi

Implementasi kode dilakukan berurutan agar setiap PR tetap terfokus dan teruji:

1. **Fase 1 — Fondasi Token & Tipografi:** pasang `Manrope`, `Public Sans`, dan `JetBrains Mono` di `apps/web/index.html`; perbarui seluruh token OKLCH, `@theme inline`, `--hud-*`, serta override Leaflet/Recharts di `apps/web/src/styles/index.css`; selaraskan label status di `apps/web/src/lib/status.ts` dan `apps/web/src/features/admin/adminData.ts`.
2. **Fase 2 — Shell Navigasi & Komponen Peta:** bangun `LandingLayout` dan `AppShellLayout` di `apps/web/src/components/layout/`, selaraskan `AdminLayout` dan `router.tsx` (termasuk 404), ubah basemap bawaan `BaseMap.tsx` ke `esri-light`, perbarui `FlowLines.tsx` menjadi lengkung Bezier ber-halo, dan rapikan HUD `MapLegend.tsx` serta `ProvinceSearch.tsx`.
3. **Fase 3 — Layar Publik Inti:** terapkan desain baru pada `/`, `/dashboard`, `/peta`, `/analisis`, `/analisis/:kode`, dan `/distribusi` beserta aset foto terlisensi `apps/web/public/images/hero-terasering.webp`.
4. **Fase 4 — Layar Publik Alat, Laporan & AI:** terapkan desain baru pada `/rekomendasi`, `/rekomendasi/simulasi`, `/tren`, `/data`, `/laporan` (termasuk keselarasan visual `apps/api/app/templates/reports/laporan.html`), dan `/prediksi`.
5. **Fase 5 — Konsol Admin & Gerbang Rilis:** terapkan desain baru pada seluruh layar `/admin/*`, lalu jalankan verifikasi akhir sebelum merge:
   - `npm run ci:check` (Ruff, pytest `riceguard_calc` + `dataset`, `docs-guard.py`, `oxlint`, `tsc -b && vite build`).
   - Audit zero kata `"rute"` pada seluruh berkas `apps/web/src/`.
   - Uji responsif manual pada viewport `375 px`, `768 px`, dan `1280 px` (mode terang & `.dark`) serta uji pratinjau cetak A4 `/laporan`.
   - Penyelarasan dokumen kanonik (`docs/INDEX.md`, `docs/DESIGN.md`, `docs/KAMUS_KOSAKATA.md`, `llms.txt`) mengikuti Atomic Edit Protocol pada PR implementasi.
