---
scope: redesign-shell-peta
canonical-for: ["LandingLayout & navbar pil VERDA", "AppShellLayout & sidebar kolapsibel", "AdminLayout selaras & layar 404", "arsitektur peta kanvas penuh & HUD frosted-light", "lengkung Bezier FlowLines & basemap esri-light"]
sources: ["apps/web/src/components/layout/", "apps/web/src/components/map/", "apps/web/src/router.tsx", "references/README.md"]
last-verified: 2026-11-29
---

# Arsitektur Shell Navigasi, Layout & Sistem Peta WebGIS

> Dokumen ini menetapkan struktur dua shell publik (`LandingLayout` dan `AppShellLayout`), penyelarasan `AdminLayout`, pembaruan halaman 404, serta arsitektur peta kanvas penuh dengan panel HUD frosted-light dan lengkung Bezier `FlowLines`.

Rujukan pendamping: [Rencana Induk](./00-master-plan.md) · [Token Desain](./01-design-tokens.md) · [Standar Bahasa & Kosakata](./02-bahasa-kosakata.md).

---

## 1. Pemetaan Shell per Alamat URL (`router.tsx`)

`apps/web/src/router.tsx` membagi seluruh halaman menjadi dua shell publik, satu shell admin, dan satu halaman login mandiri:

| Pembungkus Layout | Daftar Path URL | Karakteristik Utama |
|---|---|---|
| `LandingLayout` | `/` | Navbar pil mengambang di atas hero + alur editorial vertikal + footer sumber data |
| `AppShellLayout` (`mode="standard"`) | `/dashboard`, `/analisis`, `/analisis/:kode`, `/rekomendasi`, `/rekomendasi/simulasi`, `/tren`, `/data`, `/laporan`, `/prediksi`, `*` | Sidebar kiri kolapsibel (`256px`/`72px`) + utility bar ringkas + `LimitationBanner` opsional + wadah `max-w-7xl` |
| `AppShellLayout` (`mode="full-canvas"`) | `/peta`, `/distribusi` | Sidebar kiri kolapsibel + utility bar + `LimitationBanner` + area kanvas penuh tanpa padding berlebih |
| `AdminLayout` | `/admin`, `/admin/versi`, `/admin/versi/baru`, `/admin/versi/:id`, `/admin/konten`, `/admin/log`, `*` | Sidebar `256px` selaras token `AppShellLayout` + badge `Admin` limau + kartu sesi admin |
| Tanpa shell (mandiri) | `/admin/login` | Latar mineral hangat terpusat + kartu login Supabase Auth |

---

## 2. `LandingLayout` & Navbar Pil Mengambang (Inspirasi VERDA)

Khusus halaman depan (`/`), header tidak memakai sidebar agar foto terasering sawah dan narasi editorial tampil penuh tanpa bilah berat.

### 2.1 Wireframe Navbar Pil Desktop (`>= 1024px`) & Seluler (`< 1024px`)

```text
Desktop (>= 1024px):
+---------------------------------------------------------------------------------+
|  [Sprout] RiceGuard  |  Beranda  Dasbor  Peta Beras  Analisis  Distribusi  Data |
|                      |  [v Fitur Lain]       [Tema]  [Unduh Laporan ->] (lime)  |
+---------------------------------------------------------------------------------+
  (floating pill: max-w-6xl, rounded-full, bg-(--hud-bg), backdrop-blur-md, sticky top-4)

Mobile (< 1024px):
+---------------------------------------------------------+
|  [Sprout] RiceGuard        [Tema] [Unduh] [Menu]        |
+---------------------------------------------------------+
```

### 2.2 Spesifikasi Komponen `LandingLayout`

1. **Navbar pil (`LandingHeader`):** posisi `sticky top-3 z-40 mx-auto max-w-6xl px-4`; kontainer dalam `rounded-full border border-(--hud-border) bg-(--hud-bg) shadow-(--hud-shadow) backdrop-blur-md px-3 py-1.5`.
2. **Tautan ringkas desktop:** menampilkan `Beranda`, `Dasbor`, `Peta Beras`, `Analisis Wilayah`, `Distribusi`, `Data & Metodologi`; tautan tambahan (`Rekomendasi`, `Tren Historis` bila `butuh_minimal_2_tahun === false`, dan `Prediksi AI` bila `GET /forecast` = `200`) diletakkan pada menu dropdown `"Fitur Lain"` agar pil tidak meluap pada `1024–1280 px`.
3. **CTA utama:** tombol pil `Unduh Laporan` (`/laporan`) memakai `bg-accent-lime text-accent-lime-foreground hover:brightness-95`.
4. **Drawer seluler (`< 1024px`):** tombol `Menu` membuka `Sheet` kanan berisi seluruh 9 menu aktif (mengikuti gating `Tren Historis` dan `Prediksi AI`), `YearSelect`, dan tombol `Unduh Laporan`.
5. **Footer (`Footer.tsx`):** latar `bg-muted/50 border-t`, menampilkan sumber ringkas (BPS, Bapanas, tim WebGIS RiceGuard), catatan `"Versi dataset tampil di setiap halaman data."`, tautan `Metodologi` (`/data`), dan tautan repositori GitHub.

---

## 3. `AppShellLayout`: Sidebar Kolapsibel, Utility Bar & `LimitationBanner`

### 3.1 Wireframe `AppShellLayout` Desktop (`1280px`) & Seluler (`375px`)

```text
Desktop (1280px):
+-------------------+-------------------------------------------------------------+
| [Sprout] RiceGuard|  [Judul Konteks]      [Data 2025 v] [v1 Dipublikasi] [Tema] |
| [<< Ciutkan]      +-------------------------------------------------------------+
|                   |  [!] Neraca Beras = produksi - estimasi konsumsi... [Baca]  |
| UTAMA             +-------------------------------------------------------------+
|  (*) Dasbor       |                                                             |
|  ( ) Peta Beras   |   Area Konten Utama                                         |
|  ( ) Analisis Wil.|   - Standard: max-w-7xl mx-auto p-6                         |
|  ( ) Distribusi   |   - Full-Canvas (/peta, /distribusi):                       |
|                   |     kanvas peta penuh + overlay frosted-light HUD           |
| ALAT & DATA       |                                                             |
|  ( ) Rekomendasi  |                                                             |
|  ( ) Tren Historis|                                                             |
|  ( ) Data & Met.  |                                                             |
|  ( ) Prediksi AI  |                                                             |
|                   |                                                             |
| [Unduh Laporan]   |                                                             |
+-------------------+-------------------------------------------------------------+
  256px / 72px

Mobile (375px):
+-----------------------------------------+
| [=] [Sprout] RiceGuard  [Data 2025] [T] |
+-----------------------------------------+
| [!] Neraca Beras = produksi - ... [Baca]|
+-----------------------------------------+
| Konten vertikal 1 kolom / Peta 70svh    |
| (+ Bottom Sheet inspektor < 1024px)     |
+-----------------------------------------+
```

### 3.2 Spesifikasi Komponen `AppShellLayout`

1. **Sidebar kolapsibel (`Sidebar.tsx`):**
   - Lebar terbuka `256px` (`w-64`), lebar terlipat `72px` (`w-[72px]`). Status tersimpan di `localStorage` (`riceguard-sidebar-collapsed`).
   - Latar `bg-sidebar text-sidebar-foreground border-r`.
   - Item navigasi aktif memakai pil `bg-accent-lime text-accent-lime-foreground font-semibold`; item non-aktif memakai `text-muted-foreground hover:bg-accent hover:text-accent-foreground`.
   - Saat terlipat (`72px`), hanya ikon yang tampil disertai `Tooltip` label menu saat hover/fokus.
   - Bagian bawah sidebar menyematkan tombol penuh-lebar `Unduh Laporan` (`/laporan`) dengan warna `bg-primary text-primary-foreground` (atau ikon saja saat terlipat).
2. **Utility bar atas (`h-14 sticky top-0 z-30 border-b bg-background/90 backdrop-blur-md`):**
   - Kiri (`< 1024px`): tombol `Menu` untuk membuka drawer `Sheet` kiri + logo ringkas.
   - Kiri (`>= 1024px`): indikator halaman aktif / breadcrumb ringan (misalnya untuk `/analisis/:kode`).
   - Kanan: `YearSelect` (`"Data 2025"` pil statis bila `<= 1` tahun, `<select>` bila `>= 2` tahun; nilai `?tahun=` dipertahankan pada seluruh tautan menu), badge versi aktif bila tersedia, dan `ToggleTema`.
3. **`LimitationBanner`:** tetap 1 baris ringkas di bawah utility bar pada `/dashboard`, `/peta`, `/distribusi`, `/rekomendasi`, dan `/rekomendasi/simulasi`. Memakai latar lembut `bg-secondary/80 border-b text-foreground` dengan ikon `AlertTriangle` warna `--status-balanced-fg` (tanpa garis tebal samping).

---

## 4. `AdminLayout` & Pembaruan Layar 404

1. **Penyelarasan `AdminLayout.tsx`:**
   - Memakai palet mineral hangat + `bg-sidebar` + `Manrope`/`Public Sans`/`JetBrains Mono` yang identik dengan `AppShellLayout`.
   - Lebar sidebar persisten `256px` (`lg+`) dan `Sheet` kiri (`< lg`); item aktif memakai `bg-primary/12 text-primary font-semibold` dengan aksen badge `Admin` memakai `bg-accent-lime text-accent-lime-foreground`.
   - Mempertahankan penuh 5 menu admin (`Ringkasan`, `Versi Dataset`, `Upload Versi Baru`, `Konten & Sumber`, `Log Aktivitas`), kartu identitas admin (`nama`, `email`), tautan `Lihat Situs Publik`, tombol `Keluar`, serta state `Skeleton`, `403 Forbidden`, dan layar error `Coba Lagi`.
2. **Pembaruan 404 di `router.tsx`:**
   - **404 Publik (di dalam `AppShellLayout`):** judul `Halaman Tidak Ditemukan`, pesan `"Periksa kembali alamat halaman, atau kembali ke dasbor utama."`, dan tombol `Kembali ke Dasbor` (`/dashboard`) + `Ke Beranda` (`/`).
   - **404 Admin (di dalam `AdminLayout`):** judul `Halaman Admin Tidak Ditemukan`, pesan `"Periksa kembali alamat panel admin atau pilih menu di sebelah kiri."`, dan tombol `Kembali ke Ringkasan` (`/admin`).

---

## 5. Sistem Peta Kanvas Penuh & Floating Frosted-Light HUD

Halaman `/peta` dan `/distribusi` mengganti susunan kartu-berkotak lama menjadi **kanvas Leaflet dominan** yang bersih dengan overlay frosted-light (`var(--hud-bg)`, `var(--hud-border)`, `var(--hud-shadow)`, `var(--hud-backdrop)`).

### 5.1 Tata Letak 4 Zona HUD di Atas Kanvas (`/peta` & `/distribusi`)

```text
+-------------------------------------------------------------------------+
| [HUD Kiri-Atas]                   [HUD Kanan-Atas]                      |
|  Cari provinsi (Enter)...          Basemap: [Esri Light v] [Label Nilai]|
|  [Status v] [Pulau v] [Banding]    [Seluruh Indonesia]                  |
|                                                                         |
|                                               +-----------------------+ |
|                                               | [HUD Inspektor Kanan] | |
|          KANVAS PETA LEAFLET                  | (w-[360px] di lg+)    | |
|       (Esri Light Gray default,               | Detail Provinsi /     | |
|        poligon 38 prov + Bezier)              | Konektivitas Alur     | |
|                                               +-----------------------+ |
| [HUD Bawah-Kiri]                                                        |
|  Layer: (*) Status Neraca ( ) Produksi ( ) Kebutuhan ( ) Kepadatan [?]  |
|  [v Legenda Status Neraca: solid / garis / titik + jumlah]              |
+-------------------------------------------------------------------------+
```

1. **Basemap bawaan (`BaseMap.tsx`):** ubah default prop `basemap` dari `"satellite"` menjadi `"esri-light"` agar kanvas peta terang menyatu harmonis dengan dunia editorial agraris. Tetap sediakan opsi `esri-light`, `auto` (ikut `useTema`), `satellite`, `esri-dark`, `osm`, dan `minimal` di pemilih basemap HUD kanan-atas.
2. **Mode banding 2 tahun (`/peta?compare=1`):** menampilkan dua panel kanvas berdampingan (`lg:grid-cols-2`, tersinkronisasi `MapSyncController`) dengan bilah kontrol layer & filter bersama di atasnya serta inspektor di bawah/drawer.
3. **Inspektor responsif (`< 1024px`):** panel inspektor kanan pada desktop (`w-[360px]`) otomatis berpindah menjadi `<Sheet side="bottom">` (`max-h-[82svh]`) pada tablet dan ponsel sehingga peta tidak pernah terjepit.
4. **Dek tabel `/distribusi`:** di bawah kanvas peta penuh + HUD konektivitas, daftar provinsi `Surplus`, `Defisit`, dan `DistanceMatrix` dikemas dalam bagian ber-tab atau akordeon rapi sehingga pengguna langsung melihat jaringan alur terlebih dahulu.

### 5.2 Poligon, Node Halo & Lengkung Bezier `FlowLines.tsx`

1. **Poligon provinsi (`ProvinceLayer.tsx`):** batas antar-provinsi memakai hairline `1px` `var(--border)` dengan `fillOpacity: 0.78`; provinsi tidak cocok filter meredup (`fillOpacity: 0.14`); provinsi terpilih memakai stroke `2.8px` `var(--ring)` dan `bringToFront()`.
2. **Lengkung kuadratik Bezier (`FlowLines.tsx`):**
   - Menggantikan garis lurus 2 titik `[origin, dest]` menjadi `18` titik interpolasi kurva Bezier kuadratik `B(t)` dengan titik kontrol `C` digeser tegak lurus garis hubung sebesar `min(3.5, 0.18 * chordDistance)` ke arah utara/timur deterministik berdasarkan indeks pasangan sehingga beberapa alur yang berdekatan tetap terpisah dan terbaca.
   - Ketebalan garis tetap proporsional akar (`2–10 px` berdasarkan `sqrt(ton)`).
   - Penanda panah SVG (`.riceguard-flow-arrow`) diletakkan pada `t = 0.52` mengikuti sudut tangen lokal kurva `B'(0.52)`.
   - Alur terpilih disorot dengan warna `var(--accent-lime)` ber-outline gelap tipis atau `var(--primary)` tebal agar menonjol di atas `esri-light`.
3. **Simpul halo pemasok & penerima:**
   - Titik pusat provinsi pemasok (`surplus`) digambar sebagai `CircleMarker` ganda: cincin halo transparan (`radius: 8`, `--status-surplus` opacity `0.25`) + titik inti solid (`radius: 4`).
   - Titik pusat provinsi penerima (`defisit`) digambar dengan cincin halo `--status-defisit` (`radius: 8`, opacity `0.25`) + titik inti solid (`radius: 4`).
4. **Tooltip alur (anti-`"rute"`):** tetap menampilkan `{dari} → {ke}`, `Alokasi: {formatTon(ton)}`, dan `Jarak garis lurus: {formatKm(jarak_km)}`.
