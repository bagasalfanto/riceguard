# Referensi Desain Frontend (`references/`)

Folder ini menampung gambar referensi UI/UX untuk kebutuhan redesign frontend RiceGuard di branch `feat/fe-redesign`.

## Daftar Referensi Tersimpan

| Berkas | Sumber / Tema | Target Inspirasi Halaman |
|---|---|---|
| `landing-agrisync.jpg` | AgriSync (editorial agri + lime bento & dark section) | `/` (Landing) |
| `landing-verda.jpg` | VERDA (floating pill navbar + hero terasering + glass KPI card) | `/` (Landing & Header) |
| `landing-natura-harvest.jpg` | Natura Harvest (typography besar + strip 4 KPI + list interaktif) | `/` (Landing & How It Works) |
| `landing-cargowave.png` | CargoWave (kartu alur 4 langkah + storytelling logistik) | `/` & alur cara kerja |
| `map-sourcea-network.jpg` | Sourcea Supplier Network (peta gelap + node/alur + floating HUD panels) | `/peta` & `/distribusi` |

## Cara Menambah Referensi Baru

1. Taruh file gambar referensi (`.png`, `.jpg`, `.jpeg`, `.webp`, `.svg`) langsung di folder ini (atau subfolder per halaman).
2. Saat redesign dijalankan, seluruh teks UI, status (`surplus`, `balanced`, `defisit`), token warna (`apps/web/src/styles/index.css`), dan aturan anti-perhitungan-di-FE tetap mengacu pada `docs/DESIGN.md` dan `docs/KAMUS_KOSAKATA.md`.
