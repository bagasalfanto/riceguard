import { ArrowRight, ArrowUp } from "lucide-react"
import { Link } from "react-router-dom"

import { Button } from "@/components/ui/button"
import { useForecastStatus } from "@/features/forecast/forecastData"
import { AssetPlaceholder } from "@/features/landing/AssetPlaceholder"
import { formatAngka } from "@/lib/format"

export interface LandingFooterProps {
  deficitCount: number
  activeYear: number
  tahunSuffix: string
}

const HALAMAN_ANCHORS = [
  { label: "Tentang", href: "#tentang" },
  { label: "Masalah", href: "#masalah" },
  { label: "Peta", href: "#peta" },
  { label: "Cara kerja", href: "#cara-kerja" },
  { label: "Data", href: "#data" },
]

const APLIKASI_LINKS = [
  { label: "Dashboard", to: "/dashboard" },
  { label: "Peta Beras", to: "/peta" },
  { label: "Analisis Wilayah", to: "/analisis" },
  { label: "Distribusi", to: "/distribusi" },
  { label: "Rekomendasi", to: "/rekomendasi" },
]

const FOOTER_PHOTOS = [
  {
    label: "FOTO 1",
    alt: "Hamparan sawah terasering hijau di Indonesia",
    heightClass: "h-36 sm:h-48",
    offsetClass: "sm:translate-y-3",
    width: 480,
    height: 360,
  },
  {
    label: "FOTO 2",
    alt: "Petani memanen padi pada musim panen",
    heightClass: "h-44 sm:h-60",
    offsetClass: "sm:-translate-y-3",
    width: 480,
    height: 440,
  },
  {
    label: "FOTO 3",
    alt: "Bulir gabah dan beras hasil panen lokal",
    heightClass: "h-32 sm:h-44",
    offsetClass: "sm:translate-y-5",
    width: 480,
    height: 340,
  },
  {
    label: "FOTO 4",
    alt: "Lumbung pangan dan distribusi beras Indonesia",
    heightClass: "h-40 sm:h-56",
    offsetClass: "sm:-translate-y-1",
    width: 480,
    height: 390,
  },
] as const

export function LandingFooter({ deficitCount, activeYear, tahunSuffix }: LandingFooterProps) {
  const forecastStatus = useForecastStatus()

  const scrollToTop = () => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    window.scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "smooth" })
  }

  return (
    <footer className="bg-(--bg) px-4 pt-8 pb-8 sm:px-6 sm:pt-12 sm:pb-12">
      <div className="mx-auto max-w-[1200px] overflow-hidden rounded-[36px] border border-(--line) bg-(--bg-tint)">
        {/* Baris Atas: CTA editorial kiri + 2 kolom tautan kanan */}
        <div className="grid gap-10 px-6 pt-12 pb-10 sm:px-10 sm:pt-16 lg:grid-cols-12 lg:px-14">
          <div className="lg:col-span-7">
            <h2 className="text-[clamp(30px,4vw,52px)] leading-[1.06] font-medium tracking-[-0.025em] text-(--ink) tabular-nums">
              {formatAngka(deficitCount)} provinsi defisit.
              <span className="mt-1 block font-serif font-medium italic text-(--primary)">
                Lihat dari mana kekurangannya bisa ditutup.
              </span>
            </h2>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Button
                asChild
                className="min-h-11 rounded-full bg-(--ink) px-6 text-sm font-semibold text-white hover:bg-(--primary-deep) dark:bg-(--primary) dark:text-[#09150f] dark:hover:bg-(--primary-deep)"
                size="lg"
              >
                <Link to={`/dashboard${tahunSuffix}`}>
                  <span>Buka Dashboard</span>
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </Button>

              <Button
                asChild
                className="min-h-11 rounded-full border-(--line-strong) bg-(--bg) px-6 text-sm font-semibold text-(--ink) hover:bg-(--bg-muted)"
                size="lg"
                variant="outline"
              >
                <Link to={`/laporan${tahunSuffix}`}>Unduh Laporan</Link>
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:gap-12 lg:col-span-5 lg:justify-items-end">
            <div>
              <p className="text-xs font-semibold tracking-[0.08em] uppercase text-(--muted-ink)">
                Halaman
              </p>
              <ul className="mt-4 space-y-2.5 text-sm">
                {HALAMAN_ANCHORS.map((item) => (
                  <li key={item.href}>
                    <a
                      className="inline-flex min-h-9 items-center text-(--text) transition-colors hover:text-(--primary-deep) hover:underline hover:underline-offset-4 sm:min-h-0"
                      href={item.href}
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="text-xs font-semibold tracking-[0.08em] uppercase text-(--muted-ink)">
                Aplikasi
              </p>
              <ul className="mt-4 space-y-2.5 text-sm">
                {APLIKASI_LINKS.map((item) => (
                  <li key={item.to}>
                    <Link
                      className="inline-flex min-h-9 items-center text-(--text) transition-colors hover:text-(--primary-deep) hover:underline hover:underline-offset-4 sm:min-h-0"
                      to={`${item.to}${tahunSuffix}`}
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
                {forecastStatus.isSuccess ? (
                  <li>
                    <Link
                      className="inline-flex min-h-9 items-center text-(--text) transition-colors hover:text-(--primary-deep) hover:underline hover:underline-offset-4 sm:min-h-0"
                      to={`/prediksi${tahunSuffix}`}
                    >
                      Prediksi AI
                    </Link>
                  </li>
                ) : null}
              </ul>
            </div>
          </div>
        </div>

        {/* Tengah: 4 placeholder foto bertingkat (staggered) yang menumpuk tipis ke wordmark */}
        <div className="relative z-10 -mb-5 grid grid-cols-2 items-end gap-3 px-6 pt-2 sm:-mb-11 sm:grid-cols-4 sm:gap-5 sm:px-10 lg:px-14">
          {/* GANTI ASET: 4 foto lanskap pertanian & ketahanan beras Indonesia untuk kolase footer (rasio potret/kotak, min 640px) */}
          {FOOTER_PHOTOS.map((photo) => (
            <AssetPlaceholder
              alt={photo.alt}
              className={`w-full rounded-[22px] shadow-[0_14px_30px_-14px_rgba(16,38,26,0.2)] ${photo.heightClass} ${photo.offsetClass}`}
              height={photo.height}
              key={photo.label}
              label={photo.label}
              width={photo.width}
            />
          ))}
        </div>

        {/* Wordmark "RICEGUARD" raksasa rata tengah, muat utuh di dalam kartu */}
        <div
          aria-hidden="true"
          className="relative overflow-hidden px-4 pt-2 text-center select-none"
        >
          <p className="bg-gradient-to-b from-[#10261A] via-[#3F5A49] to-[#8FB09B] bg-clip-text font-sans text-[clamp(46px,13.4vw,188px)] leading-[0.86] font-extrabold tracking-[-0.045em] text-transparent whitespace-nowrap dark:from-[#E4F4EB] dark:via-[#7FB899] dark:to-[#284D3A]">
            RICEGUARD
          </p>
        </div>

        {/* Tiga tautan serif italic di tengah */}
        <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-2 border-t border-(--line) px-6 py-6 text-center">
          <a
            className="inline-flex min-h-11 items-center font-serif text-base italic text-(--primary-deep) transition-colors hover:text-(--primary) hover:underline hover:underline-offset-4 sm:text-lg"
            href="https://github.com/bagasalfanto/riceguard"
            rel="noreferrer"
            target="_blank"
          >
            Repositori GitHub
          </a>
          <span aria-hidden="true" className="text-(--line-strong)">
            ·
          </span>
          <Link
            className="inline-flex min-h-11 items-center font-serif text-base italic text-(--primary-deep) transition-colors hover:text-(--primary) hover:underline hover:underline-offset-4 sm:text-lg"
            to={`/data${tahunSuffix}`}
          >
            Metodologi
          </Link>
          <span aria-hidden="true" className="text-(--line-strong)">
            ·
          </span>
          <Link
            className="inline-flex min-h-11 items-center font-serif text-base italic text-(--primary-deep) transition-colors hover:text-(--primary) hover:underline hover:underline-offset-4 sm:text-lg"
            to={`/data${tahunSuffix}#batasan`}
          >
            Batasan klaim
          </Link>
        </div>

        {/* Baris Hak Cipta + Catatan Data + Kembali ke atas */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-(--line) px-6 py-5 text-xs text-(--muted-ink) sm:flex-row sm:px-10 lg:px-14">
          <p className="text-center sm:text-left">
            © 2026 <strong className="font-semibold text-(--ink)">RiceGuard</strong> · SDG 2 Tanpa
            Kelaparan. Data: BPS dan Bapanas, {activeYear}. Neraca = produksi − estimasi konsumsi,
            bukan stok aktual. Rekomendasi bersifat potensial.
          </p>

          <button
            className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 font-medium text-(--ink) transition-colors hover:bg-(--bg-muted) hover:text-(--primary-deep) sm:min-h-9"
            onClick={scrollToTop}
            type="button"
          >
            <span>Kembali ke atas</span>
            <ArrowUp aria-hidden="true" className="size-3.5" />
          </button>
        </div>
      </div>
    </footer>
  )
}
