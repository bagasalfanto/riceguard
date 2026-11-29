---
scope: redesign/screen-distribusi
canonical-for: ["blueprint halaman distribusi /distribusi", "peta alur Bezier & node halo", "panel konektivitas, tabel surplus/defisit & matriks jarak"]
sources: ["apps/web/src/features/distribution/DistribusiPage.tsx", "apps/web/src/features/distribution/SupplyDemandMap.tsx", "apps/web/src/features/distribution/ConnectivityPanel.tsx", "apps/web/src/features/distribution/SurplusTable.tsx", "apps/web/src/features/distribution/DeficitTable.tsx", "apps/web/src/features/distribution/DistanceMatrix.tsx", "apps/web/src/components/map/FlowLines.tsx", "docs/api/endpoints-public.md", "docs/KAMUS_KOSAKATA.md"]
last-verified: 2026-11-29
---

# Blueprint Layar: Analisis Distribusi & Pasokan (`/distribusi`)

> Spesifikasi desain ulang untuk `DistribusiPage` beserta `SupplyDemandMap`, `ConnectivityPanel`, `SurplusTable`, `DeficitTable`, dan `DistanceMatrix` pada path `/distribusi`. Merujuk pada [token desain](./01-design-tokens.md), [kosakata baku](./02-bahasa-kosakata.md), dan [arsitektur peta & alur](./03-shell-navigasi-peta.md).

## 1. Tujuan, Pengguna & Mode

- **Pengguna sasaran:** analis logistik pangan makro, peneliti rantai pasok wilayah, dan pengambil kebijakan yang mengevaluasi kecocokan pasokan provinsi surplus ke defisit serta kedekatan jarak garis lurus antarprovinsi.
- **Mode interaksi:** **Spatial-Analytical + Tabular Deep-Dive** di dalam `AppShellLayout` — menggabungkan kanvas peta alur penuh dengan HUD konektivitas mengambang dan dek tabel analitik yang dapat dilipat atau dipilih via tab.
- **Tujuan utama:**
  1. Memvisualisasikan `27` pasangan alur alokasi resmi (dari `17` provinsi `Surplus` ke `20` provinsi `Defisit`, `Seimbang` dikecualikan) melalui kurva **Bezier** berarah dan node halo di atas peta terang `esri-light`.
  2. Meringkas pemanfaatan surplus, persentase defisit tertutup, serta proporsi alur `Satu Pulau` vs `Lintas Pulau` (`ConnectivityPanel`).
  3. Memungkinkan pengguna memilih satu provinsi defisit (`?defisit={kode_bps}`) dari peta, tabel defisit, atau matriks jarak untuk meninjau peringkat seluruh kandidat pemasok terurut jarak garis lurus terdekat.

## 2. Bayangan Hasil Visual

Di dalam `AppShellLayout` (menu `Distribusi` aktif berpil limau), bilah utilitas dan `LimitationBanner` wajib berdiri di puncak kanvas utama. Header ringkas menyajikan judul `Analisis Pasokan & Distribusi`, lencana `Tahun 2025 · v1`, `17 surplus · 20 defisit`, dan 5 kartu KPI mini dalam satu baris rapi (`Total Surplus`, `Dialokasikan`, `Sisa Surplus`, `Defisit Tertutup`, `Pasangan Alur`).

Tepat di bawah KPI strip membentang **kanvas peta alur penuh** (`SupplyDemandMap`, `h-[520px]` desktop) berbasemap default `esri-light`. Di atas peta:
- 38 poligon GeoJSON berwarna status (`Surplus`, `Seimbang`, `Defisit`).
- Titik pusat provinsi pemasok dan penerima ber-**halo** lembut (`CircleMarker` ganda: cincin luar `radius: 8` opacity `0.25` dan titik inti `radius: 4` hijau untuk pemasok, terakota untuk penerima).
- Garis kurva **Bezier `FlowLines`** (`18` titik interpolasi kuadratik) menghubungkan pusat pemasok ke penerima dengan ketebalan proporsional akar volume (`2–10 px`) serta ikon panah arah di `t = 0.52`. Mengklik garis alur membuka `Sheet` kanan inspektor `Alur #{urutan}` lengkap dengan `Volume Alokasi`, `Jarak Garis Lurus`, `Penjelasan Alokasi`, dan tombol cepat `Lihat semua kandidat pemasok untuk {ke}`.
- Mengambang di sisi kanan peta (atau tertumpuk di bawah pada `< 1024px`) adalah kartu HUD kaca-buram `Konektivitas Pulau` (`ConnectivityPanel`) yang menampilkan batang porsi volume `Satu Pulau` vs `Lintas Pulau`, dua kartu ringkasan, 4 alur lintas pulau terbesar, dan `Rata-rata jarak tertimbang volume`.

Di bagian bawah kanvas peta terdapat **Dek Analitik Bertab / Dapat Dilipat** (`Surplus & Defisit` | `Kandidat Pemasok & Matriks Jarak`) agar pengguna tetap fokus tanpa halaman terasa membengkak:
- Tab `Daftar Surplus & Defisit` menampilkan `SurplusTable` dan `DeficitTable` berdampingan (`xl:grid-cols-2`). Mengklik baris di `DeficitTable` langsung memperbarui `?defisit=` dan menyinkronkan matriks serta sorotan peta.
- Tab `Pemasok & Matriks Jarak` menampilkan selector `#prioritas Provinsi` + tabel kandidat pemasok terurut jarak garis lurus, disusul heatmap `Matriks Jarak Garis Lurus` (`20 Defisit × 17 Surplus`) dengan kolom kiri lengket (`sticky left-0`) dan bingkai hijau hutan `--primary` di sel pasangan alokasi resmi.

## 3. Wireframe Tata Letak (Desktop & Mobile)

### Desktop (`1280px`)

```text
+---------------+-------------------------------------------------------------------+
| [AppShell]    | [Data 2025]   [17 surplus · 20 defisit · v1]              [Tema]  |
|  RiceGuard    +-------------------------------------------------------------------+
|               | [!] Neraca = produksi - estimasi konsumsi, bukan stok aktual. ... |
| > Distribusi  +-------------------------------------------------------------------+
|               |  Analisis Pasokan & Distribusi                                    |
|               |  +----------+ +----------+ +----------+ +-----------+ +---------+ |
|               |  | Total S. | | Dialok.  | | Sisa S.  | | Def.Tutup | | Alur    | |
|               |  +----------+ +----------+ +----------+ +-----------+ +---------+ |
|               |                                                                   |
|               |  +-[Kanvas Peta Alur Penuh (esri-light)]------------------------+ |
|               |  | [27 pasangan alur]                         [Seluruh Indon.]  | |
|               |  |                                         +-[HUD Konektivitas]-+ | |
|               |  |   (Halo S) ~~~> kurva Bezier ~~~> (D)   | Porsi Satu/Lintas  | | |
|               |  |                                         | [====|====] 100%   | | |
|               |  |  [Legenda]                              | Satu Pulau | Lintas| | |
|               |  +-----------------------------------------+--------------------+ |
|               |                                                                   |
|               |  +-[Dek Analitik: (Daftar Surplus & Defisit) | (Matriks Jarak)]-+ |
|               |  | +---------------------------+ +----------------------------+ | |
|               |  | | Pemasok (Surplus) (17)    | | Penerima (Defisit) (20)    | | |
|               |  | | # | Prov | Surp | Terp | %| | Prio | Prov | Def | Terp   | | |
|               |  | +---------------------------+ +----------------------------+ | |
|               |  | (Tab 2 -> Kandidat Pemasok Terurut Jarak + Heatmap 20x17)    | |
|               |  +--------------------------------------------------------------+ |
+---------------+-------------------------------------------------------------------+
```

### Mobile (`375px`)

```text
+---------------------------------------+
| [=] RiceGuard    [2025] [Lap.] [Tema] |
+---------------------------------------+
| [!] Neraca = produksi - konsumsi...   |
+---------------------------------------+
| Analisis Pasokan & Distribusi           |
| [KPI Strip 2 kolom / scroll horizontal]|
| +-----------------------------------+ |
| | Peta Alur Alokasi (h-[440px])     | |
| | (Klik garis -> Sheet Detail Alur) | |
| +-----------------------------------+ |
| | Konektivitas Pulau (Satu/Lintas)  | |
| +-----------------------------------+ |
| | Tab Dek:                          | |
| | [Surplus] [Defisit] [Pemasok&Matr]| |
| | (Tabel responsif / scroll-x)      | |
| +-----------------------------------+ |
+---------------------------------------+
```

## 4. Anatomi Komponen & Pemetaan Token

| Komponen | Perilaku & Struktur | Pemetaan Token |
|---|---|---|
| `SupplyDemandMap` | `BaseMap` (`basemap="esri-light"`) + `ProvinceLayer` + `FlowLines` + `MapLegend` + `Sheet` detail alur (`urutan`) | `--hud-bg` untuk overlay; klik provinsi defisit memanggil `onSelectDeficitProvince` (`?defisit=`) |
| `FlowLines` (Kurva Bezier + Halo) | Kurva Bezier kuadratik dari centroid pemasok ke penerima; ketebalan `2–10px` proporsional `√ton`; halo pemasok & penerima | Garis `--primary` (terpilih `--ring`); node halo pemasok `--status-surplus`, penerima `--status-defisit` |
| `ConnectivityPanel` | HUD kanan / kartu sejajar: batang porsi `100%` + kartu `Satu Pulau` + `Lintas Pulau` + top 4 lintas pulau + rata-rata jarak | `Satu Pulau` `--status-surplus`, `Lintas Pulau` `--status-balanced` |
| `SurplusTable` & `DeficitTable` | Baris `DeficitTable` berfokus keyboard (`tabIndex={0}`, Enter/Space memilih `?defisit=`), badge `< 5%` (`AlertTriangle`) | Baris terpilih `bg-primary/10`; badge prioritas terpilih `--accent-lime` atau `--primary` |
| `DistanceMatrix` | Selector provinsi defisit -> daftar kandidat `useDistributionSuppliers` + tabel heatmap `useDistanceMatrix` | Skala panas `color-mix(in oklch, var(--status-surplus\|balanced\|defisit) ...)`; pasangan resmi `ring-2 ring-primary` |

## 5. Kosakata & Copy Bahasa Indonesia Baku

| Elemen | Salinan Baku | Catatan / Larangan |
|---|---|---|
| Judul Halaman (`<h1>`) | `Analisis Pasokan & Distribusi` | Menggantikan judul berbahasa Inggris lama |
| 5 Kartu KPI | `Total Surplus`, `Dialokasikan`, `Sisa Surplus`, `Defisit Tertutup`, `Pasangan Alur` | Nilai pasangan: `{n} alur` |
| Judul Peta & Panel | `Peta Alur Alokasi Surplus ke Defisit`, `Konektivitas Pulau`, `Provinsi Pemasok (Surplus)`, `Provinsi Penerima (Defisit)` | Mematuhi istilah baku (lihat [kosakata baku](./02-bahasa-kosakata.md)) |
| Matriks & Pemasok | `Kandidat Pemasok Terurut Jarak Garis Lurus`, `Matriks Jarak Garis Lurus ({d} Defisit × {s} Surplus)` | Header kolom jarak: `Jarak Garis Lurus`; keterangan: `bukan jarak jalan/laut` |
| Status & Metrik | `Surplus`, `Seimbang`, `Defisit`, `Neraca Beras` | Provinsi `Seimbang` tetap tidak masuk tabel pemasok maupun penerima |

## 6. Interaksi, State & Aksesibilitas

- **Loading Skeleton:** menampilkan `LimitationBanner`, skeleton 5 KPI (`h-24`), skeleton peta (`h-[520px]`), skeleton panel konektivitas, dan skeleton dek tabel. `DistanceMatrix` memiliki skeleton terpisah untuk daftar pemasok (`h-64`) dan heatmap (`h-80`).
- **Empty State:** bila `surplus` atau `defisit` kosong pada versi dataset tertentu, tiap tabel/matriks menampilkan kotak informasi netral tanpa merusak layout; bila `flows.length === 0`, pesan `Belum ada pasangan alur alokasi yang tersedia untuk tahun {tahun}.` muncul di bawah peta.
- **Error State:** kegagalan `/distribution/overview`, peta, `ConnectivityPanel`, `/suppliers`, atau `/distance-matrix` masing-masing menampilkan `Alert` destruktif + tombol `Coba lagi` (`refetch()`).
- **Responsif (`375px` / `768px` / `1280px`):** pada `375px` dek analitik otomatis memakai tab tunggal (`Surplus`, `Defisit`, `Pemasok & Matriks`) dan heatmap memiliki kolom kiri `sticky left-0` dalam wadah `overflow-x-auto`; `768px` menumpuk panel konektivitas di bawah peta; `1280px` menampilkan peta + HUD konektivitas berdampingan.
- **Keyboard & Redundansi Non-Warna:** baris `DeficitTable` dan `DistanceMatrix` mendukung tombol `Enter`/`Space`; sel resmi heatmap ditandai bingkai ganda `ring-2` (`Pasangan resmi`), bukan warna saja; rasio `< 5%` disertai ikon `AlertTriangle`.

## 7. Kontrak Data, API & Berkas Tersentuh

| Sumber / Berkas | Kontrak / Perubahan |
|---|---|
| `GET /api/v1/distribution/overview?tahun=` | `surplus[]`, `defisit[]` (urut prioritas), `ringkasan` (`total_surplus_ton`, `total_terpakai_ton`, `total_sisa_ton`, `total_defisit_ton`, `total_terpenuhi_ton`, `persen_defisit_tertutup`, `jumlah_pasangan`) |
| `GET /api/v1/recommendations?tahun=` | `items[]` (`urutan`, `dari_kode`, `dari`, `ke_kode`, `ke`, `ton`, `jarak_km`, `persen_kebutuhan_penerima`, `satu_pulau`, `explanation`) & `ringkasan` |
| `GET /api/v1/distribution/suppliers/{kode_bps}?tahun=` | `penerima`, `items[]` (seluruh pemasok surplus terurut `jarak_km` naik); `400` jika bukan defisit |
| `GET /api/v1/distribution/distance-matrix?tahun=` | `baris[]` (kode defisit), `kolom[]` (kode surplus), `jarak_km[][]`, `satuan: "km"` |
| `apps/web/src/components/map/FlowLines.tsx` | Upgrade garis lurus ke kurva Bezier + node halo pemasok/penerima |
| `apps/web/src/features/distribution/*.tsx` | `basemap="esri-light"`, dek tab/lipat di bawah peta, judul Bahasa Indonesia baku |
