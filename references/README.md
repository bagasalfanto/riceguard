# Referensi Desain Frontend (`references/`)

Folder ini menampung gambar referensi UI/UX untuk kebutuhan redesign frontend RiceGuard di branch `feat/fe-redesign`.

## Cara Memakai

1. Taruh file gambar referensi (`.png`, `.jpg`, `.jpeg`, `.webp`, `.svg`) langsung di folder ini — misalnya:
   - `landing.png` — beranda (`/`)
   - `dashboard.png` — dashboard utama (`/dashboard`)
   - `peta.png` — peta interaktif (`/peta`)
   - `analisis.png` — analisis wilayah (`/analisis`, `/analisis/:kode`)
   - `distribusi.png` — pasokan & distribusi (`/distribusi`)
   - `rekomendasi.png` — rekomendasi & simulasi (`/rekomendasi`)
   - `tren.png` — tren historis (`/tren`)
   - `data.png` — data & metodologi (`/data`)
   - `laporan.png` — halaman laporan (`/laporan`)
   - `admin.png` — panel admin (`/admin/*`)
2. Boleh juga membuat subfolder per halaman atau tema jika referensinya banyak (misal `references/dashboard/`).
3. Saat redesign dijalankan, seluruh teks UI, status (`surplus`, `balanced`, `defisit`), token warna (`apps/web/src/styles/index.css`), dan aturan anti-perhitungan-di-FE tetap mengacu pada `docs/DESIGN.md` dan `docs/KAMUS_KOSAKATA.md`.
