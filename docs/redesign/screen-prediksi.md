---
scope: redesign/screen-prediksi
canonical-for: ["blueprint layar /prediksi", "prediksi produksi ai terisolasi"]
sources: ["apps/web/src/features/forecast/PrediksiPage.tsx", "apps/web/src/features/forecast/forecastData.ts", "apps/web/src/components/layout/Header.tsx", "docs/adr/0001-forecast-lewat-backend.md", "docs/api/endpoints-public.md", "docs/KAMUS_KOSAKATA.md"]
last-verified: 2026-11-29
---

# Blueprint Layar: Prediksi AI (`/prediksi`)

> Spesifikasi desain ulang halaman **Prediksi AI** (`PrediksiPage`) pada `AppShellLayout`, termasuk isolasi data dan *graceful degradation* `503 AI_UNAVAILABLE` sesuai [ADR 0001](../adr/0001-forecast-lewat-backend.md). Rujukan kontrak API: [endpoints-public.md](../api/endpoints-public.md).

## 1. Tujuan, Pengguna & Mode

- **Pengguna utama:** peneliti ketahanan pangan, analis kebijakan, dan pengamat publik yang ingin melihat proyeksi produksi beras eksperimental dari model AI eksternal saat endpoint model aktif.
- **Pertanyaan yang dijawab:** Provinsi mana yang memiliki nilai proyeksi produksi pada tahun target, berapa rentang interval keyakinannya, model/versi apa yang menghasilkannya, dan provinsi mana yang tidak disertakan dalam respons model — atau mengapa fitur ini sedang tidak tersedia?
- **Mode interaksi:** **Inspect Terisolasi (Read-Only + Gated)** — menu `Prediksi AI` di sidebar hanya dirender bila `useForecastStatus().isSuccess` (`GET /api/v1/forecast` membalas `200`). Pengunjung yang membuka `/prediksi` langsung saat model mati melihat state jujur **Prediksi belum tersedia** tanpa angka tiruan.
- **Batasan wajib:** tidak pernah memanggil Hugging Face langsung dari browser; selalu menampilkan banner pemisah AI-vs-resmi secara permanen; angka prediksi tidak pernah masuk ke **Neraca Beras**, status provinsi, rekomendasi alokasi, maupun laporan resmi.

## 2. Bayangan Hasil Visual

1. **Shell & Posisi Terisolasi:** Di dalam `AppShellLayout`, bila fitur aktif (`200`), tautan `Prediksi AI` muncul di bagian bawah daftar menu sidebar (dipisahkan pembatas halus dari menu data resmi) dan bersorot `--accent-lime` saat aktif. Di `AppUtilityBar`, pemilih tahun global dataset resmi tetap terpisah dari pemilih **Tahun target** milik model prediksi di dalam kartu utama.
2. **Tajuk & Banner Pemisah Permanen:** Judul `Manrope` **Prediksi Produksi (AI)** berdampingan dengan lencana pembeda jelas `Eksperimental · Non-Resmi` (`outline` beraksen ambar/sekunder agar kontras secara visual dari lencana `Dipublikasikan` hijau hutan). Tepat di bawah deskripsi berdiri penuh `Alert` berbingkai ambar hangat (`--status-balanced` / ambar lembut) bertajuk **Penanda Non-Resmi** dengan teks penuh kejujuran bahwa angka berasal dari model eksternal dan tidak dipakai untuk rekomendasi alokasi.
3. **State `503` (Honest Unavailable):** Ketika `AI_ENDPOINT_URL` kosong atau backend mengembalikan `503 AI_UNAVAILABLE`, di bawah banner non-resmi hanya tampil satu kartu berbingkai garis putus-putus (`border-dashed`, `--card`) dengan ikon `Sparkles`, judul **Prediksi belum tersedia**, teks `details.alasan` dari server (mis. `"endpoint model belum dikonfigurasi"`), dan catatan tegas bahwa tidak ada angka pengganti sementara Dasbor, Peta Beras, dan Rekomendasi tetap berjalan normal.
4. **State `200` (Tabel Proyeksi & Kendali):** Saat model aktif, tampil kartu utama (`--card`) dengan tajuk **Proyeksi Produksi Tahun {tahun}**, lencana identitas model (`{model.nama} v{model.versi}`), dropdown **Tahun target** (atau lencana statis jika hanya 1 tahun), serta kotak pencarian instan (`Cari provinsi atau kode BPS...`) berikon `Search` dan tombol hapus `X`. Jika `details.kode_tanpa_prediksi` tidak kosong, tampil `Alert` info bernuansa netral yang mendaftar kode BPS yang absen tanpa diisi angka nol. Di bawahnya membentang tabel 4 kolom berdesain lapang: `Kode BPS` (`JetBrains Mono`), `Provinsi`, `Nilai Prediksi` (`tabular-nums` rata kanan), dan `Interval Keyakinan` (`tabular-nums` rata kanan).

## 3. Wireframe Tata Letak (Desktop & Mobile)

### Desktop (`1280px` — State `200` Aktif & State `503` Mati)

```text
+----------------+----------------------------------------------------------------------+
| Sidebar 256px  | [AppUtilityBar: YearSelect (Resmi) | Tema | Unduh Laporan]           |
| ...            +----------------------------------------------------------------------+
| - Data & Met.  | Prediksi Produksi (AI)               [Eksperimental · Non-Resmi]     |
| -------------- | Proyeksi produksi beras per provinsi dari model eksternal...         |
| > Prediksi AI* +----------------------------------------------------------------------+
| (muncul jika   | [!] Penanda Non-Resmi: Angka prediksi berasal dari model eksternal,  |
|  /forecast=200)|     bukan bagian dataset resmi, dan tidak dipakai untuk rekomendasi. |
+----------------+----------------------------------------------------------------------+
                 | STATE 200 AKTIF:                                                     |
                 | Proyeksi Produksi Tahun 2026 [CPU: Model v1]   Tahun target: [2026 v]|
                 | [Cari provinsi atau kode BPS... (x)]                                 |
                 | (i) Sebagian provinsi tidak memiliki prediksi: [kode1, kode2]        |
                 | +------------+-------------------+----------------+------------------+ |
                 | | Kode BPS   | Provinsi          | Nilai Prediksi | Interval Keyak.  | |
                 | | 32         | Jawa Barat        | 5.420.110 ton  | 5.100 - 5.740 t  | |
                 | +------------+-------------------+----------------+------------------+ |
                 |                                                                      |
                 | STATE 503 NONAKTIF:                                                  |
                 | + - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - +|
                 | : (*) Prediksi belum tersedia                                       :|
                 | :     endpoint model belum dikonfigurasi (dari details.alasan)      :|
                 | :     Tidak ada angka pengganti yang ditampilkan...                 :|
                 | + - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - +|
                 +----------------------------------------------------------------------+
```

### Mobile (`375px`)

```text
+-----------------------------------+
| [=] RiceGuard            [Unduh]  |
+-----------------------------------+
| Prediksi Produksi (AI)            |
| [Eksperimental · Non-Resmi]       |
+-----------------------------------+
| [!] Penanda Non-Resmi             |
| Angka berasal dari model eksternal|
| dan bukan bagian dataset resmi... |
+-----------------------------------+
| (State 503: Kartu garis putus     |
|  "Prediksi belum tersedia")       |
| ATAU (State 200):                 |
| Proyeksi Produksi Tahun 2026      |
| [Tahun target: 2026 v]            |
| [Cari provinsi atau kode BPS...]  |
| [Tabel 4 kolom gulir horizontal]  |
+-----------------------------------+
```

## 4. Anatomi Komponen & Pemetaan Token

| Komponen | Peran | Token Utama |
|---|---|---|
| Menu Sidebar `Prediksi AI` | Menu gated (`forecastStatus.isSuccess`) terpisah garis pembatas | `--sidebar`, `--border`, `--accent-lime` (aktif) |
| Header Halaman + Badge | Judul `Manrope` + badge `Eksperimental · Non-Resmi` | `--foreground`, `--border`, `--muted-foreground` |
| Banner `Penanda Non-Resmi` | `Alert` permanen pemisah AI vs data resmi | `--status-balanced` (border/bg ambar lembut), `--status-balanced-fg` (teks AA) |
| `ForecastUnavailableCard` | State `503 AI_UNAVAILABLE` berbingkai garis putus | `--card`, `--border` (`border-dashed`), `--muted-foreground` |
| Kartu Proyeksi & Pencarian | Pemilih `tahun_tersedia` + `Input` cari + lencana model | `--card`, `--background`, `--input`, `--ring` |
| `Table` 4 Kolom Proyeksi | `kode_bps` (`JetBrains Mono`), nama, nilai, interval (`tabular-nums`) | `--card`, `--border`, `--muted-foreground` |

## 5. Kosakata & Copy Bahasa Indonesia Baku

- **Label navigasi:** `Prediksi AI` (menggantikan label singkat `Prediksi` pada header lama agar batas dengan data resmi langsung terbaca).
- **Judul & badge:** `Prediksi Produksi (AI)`, `Eksperimental · Non-Resmi`, `Penanda Non-Resmi`.
- **State `503`:** `Prediksi belum tersedia`, fallback alasan `"Layanan model prediksi eksternal saat ini belum diaktifkan."`, serta penjelasan `"Tidak ada angka pengganti yang ditampilkan saat layanan prediksi tidak tersedia."`.
- **State `200`:** `Proyeksi Produksi Tahun {tahun}`, `Tahun target`, `Cari provinsi atau kode BPS...`, `Sebagian provinsi tidak memiliki prediksi`, `Kode BPS`, `Provinsi`, `Nilai Prediksi`, `Interval Keyakinan`.
- **Integritas kosakata:** tidak menyebut angka prediksi sebagai `proyeksi resmi`, `angka dataset`, `simulasi`, `stok`, maupun kata terlarang penunjuk jalur logistik.

## 6. Interaksi, State & Aksesibilitas

1. **Menu Gating & Tanpa Polling Berulang:** `useForecastStatus` (`staleTime: 5 menit`, `retry: false`) menentukan apakah item `Prediksi AI` muncul di navigasi. Pada `/prediksi`, `useForecast(selectedTahun)` memakai `retry: false` agar status `503` langsung menampilkan state jujur tanpa jeda *retry*.
2. **Loading Skeleton:** `ForecastLoadingSkeleton` merender `Skeleton` tajuk kartu (`h-6 w-52`), pemilih tahun (`h-8 w-40`), kotak cari (`h-9`), dan 6 baris tabel (`h-10`).
3. **State Error (`502 AI_UPSTREAM_ERROR` / Jaringan):** `Alert` (`variant="destructive"`) berjudul `Gagal memuat prediksi` menampilkan pesan server (tanpa membocorkan token) serta tombol `Coba lagi` berikon `RefreshCw` berputar saat `isFetching`.
4. **State Kosong & Parsial:** Pencarian tanpa hasil menampilkan `"Tidak ada provinsi yang cocok dengan pencarian."` di tengah tabel. Jika `details.kode_tanpa_prediksi` berisi kode resmi yang tidak dikembalikan model, tampil `Alert` info daftar kode tersebut tanpa mengisi angka nol palsu.
5. **Responsif & Aksesibilitas:** Breakpoint `375px`, `768px`, dan `1280px` menjaga banner non-resmi penuh terbaca (`whitespace-normal break-words`), kotak cari punya tombol hapus berlabel `aria-label="Hapus pencarian"`, dan tabel dibungkus kontainer gulir horizontal agar kolom angka `tabular-nums` tidak terpotong.

## 7. Kontrak Data, API & Berkas Tersentuh

- **Endpoint utama:** `GET /api/v1/forecast?tahun=&version_id=` → `ForecastResponse` (`tahun`, `satuan`, `items[]` dengan `kode_bps`, `provinsi`, `nilai`, `interval_bawah`, `interval_atas`, `model`, `details` termasuk `kode_tanpa_prediksi` & `tahun_tersedia`).
- **Kode error khusus:** `503 AI_UNAVAILABLE` (`details.alasan`, mis. `"endpoint model belum dikonfigurasi"`) dan `502 AI_UPSTREAM_ERROR` (kegagalan upstream/timeout/JSON tidak valid tanpa kebocoran token).
- **Berkas implementasi target (tahap kode nanti):**
  - `apps/web/src/features/forecast/PrediksiPage.tsx`
  - `apps/web/src/features/forecast/forecastData.ts`
  - `apps/web/src/components/layout/AppShellLayout.tsx` (pengganti `Header.tsx` untuk navigasi sidebar gated `Prediksi AI`)
