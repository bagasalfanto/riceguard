---
scope: redesign-tokens
canonical-for: ["palet OKLCH terang & gelap", "token frosted HUD", "tipografi Manrope & Public Sans", "skala elevasi & ritme ruang", "override Leaflet & Recharts"]
sources: ["apps/web/src/styles/index.css", "apps/web/index.html", "docs/DESIGN.md"]
last-verified: 2026-11-29
---

# Spesifikasi Token Desain, Warna OKLCH & Tipografi

> Dokumen ini menetapkan nilai CSS OKLCH kanonik untuk `apps/web/src/styles/index.css`, rencana pemuatan font di `apps/web/index.html`, aturan pemakaian warna terkontrol, serta penyesuaian tema Leaflet dan Recharts.

Rujukan pendamping: [Rencana Induk](./00-master-plan.md) · [Standar Bahasa & Kosakata](./02-bahasa-kosakata.md) · [Shell Navigasi & Peta](./03-shell-navigasi-peta.md).

---

## 1. Sistem Warna OKLCH: Mode Terang (`:root`)

Palet utama memakai **latar mineral hangat (*warm mineral off-white*)**, **hijau hutan dalam (*deep forest green*)** sebagai primer, **aksen limau terkontrol** khusus sorotan aktif, dan **token status kontras tinggi** untuk keterbacaan WCAG 2.2 AA.

```css
:root {
  --radius: 0.75rem;

  /* Permukaan editorial mineral hangat */
  --background: oklch(0.968 0.008 95);
  --foreground: oklch(0.195 0.022 150);
  --card: oklch(0.992 0.004 95);
  --card-foreground: oklch(0.195 0.022 150);
  --popover: oklch(0.995 0.003 95);
  --popover-foreground: oklch(0.195 0.022 150);

  /* Primer agraris & aksen limau terkontrol */
  --primary: oklch(0.405 0.115 152);
  --primary-foreground: oklch(0.985 0.004 95);
  --accent-lime: oklch(0.865 0.172 124);
  --accent-lime-foreground: oklch(0.205 0.048 148);

  /* Permukaan sekunder, sidebar & garis batas */
  --secondary: oklch(0.938 0.011 95);
  --secondary-foreground: oklch(0.235 0.024 150);
  --muted: oklch(0.935 0.010 95);
  --muted-foreground: oklch(0.465 0.018 145);
  --accent: oklch(0.928 0.018 138);
  --accent-foreground: oklch(0.215 0.032 150);
  --sidebar: oklch(0.952 0.009 98);
  --sidebar-foreground: oklch(0.215 0.024 150);
  --destructive: oklch(0.545 0.215 26);
  --border: oklch(0.882 0.012 95);
  --input: oklch(0.875 0.012 95);
  --ring: oklch(0.405 0.115 152);

  /* Status provinsi: selaras peta, badge, dan grafik divergen */
  --status-surplus: oklch(0.505 0.138 152);
  --status-surplus-fg: oklch(0.345 0.105 152);
  --status-balanced: oklch(0.695 0.145 82);
  --status-balanced-fg: oklch(0.405 0.105 74);
  --status-defisit: oklch(0.565 0.198 25);
  --status-defisit-fg: oklch(0.445 0.168 25);

  /* Skala sekuensial 5 kelas (produksi, kebutuhan, grafik pulau) */
  --seq-1: oklch(0.945 0.028 150);
  --seq-2: oklch(0.865 0.058 150);
  --seq-3: oklch(0.755 0.092 150);
  --seq-4: oklch(0.615 0.115 150);
  --seq-5: oklch(0.455 0.122 152);

  /* Overlay frosted-light untuk HUD peta /peta & /distribusi */
  --hud-bg: oklch(0.992 0.004 95 / 0.88);
  --hud-border: oklch(0.845 0.014 95 / 0.85);
  --hud-shadow: 0 10px 28px -6px oklch(0.20 0.02 150 / 0.12);
  --hud-backdrop: blur(12px);
}
```

> **Catatan kontras status:** isi poligon peta dan batang grafik memakai `--status-surplus` / `--status-balanced` / `--status-defisit`, sedangkan teks badge dan angka KPI di atas latar terang wajib memakai `--status-*-fg` agar rasio kontras mencapai `>= 4.5:1` (khususnya kuning-amber `Seimbang`).

---

## 2. Mode Gelap (`.dark`), `@theme inline` & Aturan `--accent-lime`

Mode gelap dipertahankan penuh sebagai tema sekunder yang dipicu tombol pengalih tema (`TemaProvider`, `localStorage` kunci `riceguard-tema`).

```css
.dark {
  --background: oklch(0.155 0.014 150);
  --foreground: oklch(0.955 0.008 95);
  --card: oklch(0.202 0.016 150);
  --card-foreground: oklch(0.955 0.008 95);
  --popover: oklch(0.215 0.016 150);
  --popover-foreground: oklch(0.955 0.008 95);

  --primary: oklch(0.735 0.135 152);
  --primary-foreground: oklch(0.165 0.024 150);
  --accent-lime: oklch(0.845 0.165 124);
  --accent-lime-foreground: oklch(0.185 0.045 148);

  --secondary: oklch(0.255 0.016 150);
  --secondary-foreground: oklch(0.945 0.008 95);
  --muted: oklch(0.245 0.015 150);
  --muted-foreground: oklch(0.725 0.014 125);
  --accent: oklch(0.275 0.024 148);
  --accent-foreground: oklch(0.955 0.008 95);
  --sidebar: oklch(0.178 0.015 150);
  --sidebar-foreground: oklch(0.945 0.008 95);
  --destructive: oklch(0.695 0.192 24);
  --border: oklch(1 0 0 / 12%);
  --input: oklch(1 0 0 / 16%);
  --ring: oklch(0.735 0.135 152);

  --status-surplus: oklch(0.715 0.148 152);
  --status-surplus-fg: oklch(0.815 0.135 152);
  --status-balanced: oklch(0.805 0.138 82);
  --status-balanced-fg: oklch(0.865 0.125 82);
  --status-defisit: oklch(0.685 0.188 25);
  --status-defisit-fg: oklch(0.785 0.165 25);

  --seq-1: oklch(0.285 0.042 150);
  --seq-2: oklch(0.385 0.065 150);
  --seq-3: oklch(0.505 0.092 150);
  --seq-4: oklch(0.625 0.115 150);
  --seq-5: oklch(0.755 0.132 152);

  --hud-bg: oklch(0.202 0.016 150 / 0.88);
  --hud-border: oklch(1 0 0 / 14%);
  --hud-shadow: 0 12px 32px -6px oklch(0.05 0.01 150 / 0.55);
  --hud-backdrop: blur(12px);
}
```

### 2.1 Pemetaan `@theme inline` (Tailwind CSS v4)

```css
@theme inline {
  --font-display: "Manrope", "Public Sans", ui-sans-serif, system-ui, sans-serif;
  --font-sans: "Public Sans", ui-sans-serif, system-ui, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;

  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-accent-lime: var(--accent-lime);
  --color-accent-lime-foreground: var(--accent-lime-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-sidebar: var(--sidebar);
  --color-sidebar-foreground: var(--sidebar-foreground);
  --color-destructive: var(--destructive);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);

  --color-status-surplus: var(--status-surplus);
  --color-status-surplus-fg: var(--status-surplus-fg);
  --color-status-balanced: var(--status-balanced);
  --color-status-balanced-fg: var(--status-balanced-fg);
  --color-status-defisit: var(--status-defisit);
  --color-status-defisit-fg: var(--status-defisit-fg);
  --color-seq-1: var(--seq-1);
  --color-seq-2: var(--seq-2);
  --color-seq-3: var(--seq-3);
  --color-seq-4: var(--seq-4);
  --color-seq-5: var(--seq-5);

  --radius-sm: calc(var(--radius) - 4px);
  --radius-md: calc(var(--radius) - 2px);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) + 4px);
}
```

### 2.2 Aturan Ketat Pemakaian `--accent-lime`

- **Diperbolehkan hanya pada:** pil menu/tab aktif di sidebar atau bilah kontrol peta, tombol CTA utama di halaman landing & unduh laporan, satu kartu sorotan bento di landing, badge `Admin`, dan garis/simpul alur yang sedang dipilih pengguna.
- **Dilarang pada:** latar penuh halaman, isi sel tabel, teks panjang di atas putih (karena limau terang di atas off-white gagal kontras), dan status tidak aktif. Selalu pasangkan `bg-accent-lime` dengan `text-accent-lime-foreground`.

---

## 3. Tipografi: `Manrope`, `Public Sans` & `JetBrains Mono`

### 3.1 Rencana Pemuatan Font (`apps/web/index.html`)

Tambahkan link Google Fonts pada `<head>` di `apps/web/index.html` setelah `<meta name="description" ... />`:

```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link
  rel="stylesheet"
  href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Manrope:wght@600;700;800&family=Public+Sans:wght@400;500;600;700&display=swap"
/>
```

Atur default pada `@layer base`: `body` memakai `font-family: var(--font-sans);`, sedangkan `h1, h2, .font-display` memakai `font-family: var(--font-display);`.

### 3.2 Skala Tipografi & Penggunaan

| Peran | Font | Ukuran & Line-Height | Bobot & Tracking | Kegunaan |
|---|---|---|---|---|
| Hero Display (`/`) | `Manrope` | `clamp(2.25rem, 4.2vw, 3.75rem)` / `1.08` | `700`–`800`, `-0.025em` | Judul utama hero di halaman depan (`LandingPage`) |
| Judul Halaman (`H1` App) | `Manrope` | `1.625rem`–`1.75rem` / `1.2` | `700`, `-0.02em` | Judul setiap halaman `AppShellLayout` & `AdminLayout` (skala `rem` tetap, bukan `clamp`) |
| Judul Seksi (`H2` / `CardTitle`) | `Manrope` | `1.125rem`–`1.25rem` / `1.3` | `600`–`700`, `-0.015em` | Header bagian, kartu grafik, dan panel peta |
| Subjudul / Label Seksi (`H3`) | `Public Sans` | `0.9375rem`–`1rem` / `1.4` | `600`, `0em` | Subjudul tabel dan kontrol sidebar |
| Isi / Prosa / Form | `Public Sans` | `0.875rem`–`0.9375rem` / `1.55` | `400`–`500`, `65–75ch` max | Deskripsi metodologi, banner, label kontrol |
| KPI & Angka Tabel | `Public Sans` | `1.5rem`–`2rem` (KPI) / `0.8125rem` (tabel) | `600`–`700`, `tabular-nums` | Seluruh angka produksi, kebutuhan, neraca, rasio, jarak |
| Kode Teknis | `JetBrains Mono` | `0.75rem` / `1.4` | `400`–`500` | Khusus `kode_bps`, `kode_kemendagri`, UUID versi, dan JSON detail audit |

> Dilarang menggunakan tracking lebih rapat dari `-0.04em` atau memakai `font-mono` sebagai hiasan pada label biasa.

---

## 4. Ritme Ruang, Radius, Elevasi & Permukaan Browser

1. **Ritme jarak (`4pt/8pt`):** jarak internal kartu ringkas `16px` (`p-4`), kartu lega `24px` (`p-6`), celah antar-kartu `16px` (`gap-4`), dan celah antar-seksi `24px` (`space-y-6`) pada aplikasi atau `48–72px` pada halaman depan.
2. **Hierarki radius:** kontrol kecil & pil filter `rounded-full`; tombol, input, dan chip `rounded-md` (`8px`–`10px`); kartu dan tabel `rounded-xl` (`12px`); panel HUD mengambang dan kartu hero `rounded-2xl` (`16px`).
3. **Aturan elevasi tunggal:** kartu statis di dalam grid memakai `1px solid var(--border)` **tanpa** drop shadow besar (`shadow-none` atau `shadow-2xs`). Hanya panel mengambang (`HUD`, `Popover`, `Sheet`, floating navbar) yang memakai `var(--hud-shadow)` + `var(--hud-backdrop)`.
4. **Permukaan browser bertema (`@layer base`):**
   - `::selection { background: color-mix(in oklch, var(--accent-lime) 42%, transparent); color: var(--foreground); }`
   - `input, textarea, select { caret-color: var(--primary); }`
   - `:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }`
5. **Anggaran gerak:** transisi UI produk `150–250ms cubic-bezier(0.22, 1, 0.36, 1)`; hormati `@media (prefers-reduced-motion: reduce)` untuk menonaktifkan animasi transisi dan fly-to peta bila diminta sistem pengguna.

---

## 5. Override Leaflet, Recharts & Redundansi Non-Warna

### 5.1 Penyesuaian Leaflet (`apps/web/src/styles/index.css`)

- **`.leaflet-container`:** latar belakang `var(--muted)` dan `font-family: var(--font-sans)` agar angka di popup/tooltip tetap memakai `tabular-nums`.
- **Popup & Tooltip:** memakai `var(--popover)` dengan `border: 1px solid var(--border)`, `border-radius: var(--radius-lg)`, dan `box-shadow: var(--hud-shadow)`.
- **Kontrol zoom (`.leaflet-bar`):** diselaraskan ke tombol frosted-light (`background: var(--hud-bg)`, `backdrop-filter: var(--hud-backdrop)`, `border-radius: var(--radius-md)`).
- **`.riceguard-centroid-label`:** pil tipis `bg-card/95`, `font-size: 10px`, `font-variant-numeric: tabular-nums`.
- **`.riceguard-flow-arrow`:** kontainer panah SVG transparan dengan `pointer-events: none`.

### 5.2 Penyesuaian Recharts

- **`ChartContainer.tsx`:** mempertahankan tinggi eksplisit tetap (`height` px) dalam `<figure role="group" aria-label={label}>`.
- **Sumbu & Grid:** `CartesianGrid` memakai `stroke="var(--border)"` (`strokeDasharray="3 3"`), label sumbu memakai `fill="var(--muted-foreground)"` `11px` `Public Sans`, `ReferenceLine` memakai `var(--muted-foreground)` atau `var(--status-balanced)`, dan tooltip inline memakai `var(--popover)` + `1px solid var(--border)`.

### 5.3 Matriks Redundansi Non-Warna

| Nilai API `status` | Label UI Baku | Ikon (`lucide-react`) | Pola Legenda CSS | Simbol & Arsiran Cetak (`laporan.html` / Matplotlib) |
|---|---|---|---|---|
| `surplus` | `Surplus` | `ArrowUpRight` | `solid` (isi penuh) | `[+]` · arsiran `///` |
| `balanced` | `Seimbang` | `Minus` | `garis` (diagonal `45deg`) | `[=]` · arsiran `...` |
| `defisit` | `Defisit` | `ArrowDownRight` | `titik` (`radial-gradient`) | `[-]` · arsiran `xxx` |
