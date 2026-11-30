import { ArrowRight, ArrowUp } from "lucide-react"
import { Link } from "react-router-dom"

import { Button } from "@/components/ui/button"
import { CountUp } from "@/components/ui/CountUp"
import { RiceGuardLogo } from "@/components/ui/RiceGuardLogo"
import { useForecastStatus } from "@/features/forecast/forecastData"

export interface LandingFooterProps {
  deficitCount: number
  activeYear: number
  tahunSuffix: string
}

const HALAMAN_ANCHORS = [
  { label: "Tentang", href: "#tentang" },
  { label: "Masalah", href: "#masalah" },
  { label: "Peta", href: "#peta" },
  { label: "Cara Kerja", href: "#cara-kerja" },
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
    src: "/images/hero-terasering.webp",
    alt: "Hamparan sawah terasering hijau di Indonesia pada pagi hari",
    heightClass: "h-36 sm:h-48",
    offsetClass: "sm:translate-y-3",
    width: 640,
    height: 480,
  },
  {
    src: "/images/landing-panen.webp",
    alt: "Petani Indonesia memanen padi menguning di sawah terasering",
    heightClass: "h-44 sm:h-60",
    offsetClass: "sm:-translate-y-3",
    width: 900,
    height: 672,
  },
  {
    src: "/images/landing-gabah.webp",
    alt: "Bulir padi keemasan dan beras putih hasil panen di atas tampah anyaman",
    heightClass: "h-32 sm:h-44",
    offsetClass: "sm:translate-y-5",
    width: 900,
    height: 672,
  },
  {
    src: "/images/landing-sawah-udara.webp",
    alt: "Tampak udara hamparan petak sawah hijau dan kuning panen di Indonesia",
    heightClass: "h-40 sm:h-56",
    offsetClass: "sm:-translate-y-1",
    width: 900,
    height: 672,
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
    <footer
      className="relative z-[16] rounded-t-[32px] bg-(--bg) px-4 pt-8 pb-8 shadow-[0_-24px_56px_-24px_rgba(16,38,26,0.2)] sm:px-6 sm:pt-12 sm:pb-12 lg:flex lg:min-h-[100svh] lg:flex-col lg:justify-center lg:rounded-t-[40px]"
      data-stack-section=""
    >
      <div className="mx-auto w-full max-w-[1200px] overflow-hidden rounded-[36px] border border-(--line) bg-(--bg-tint)">
        {/* Baris Atas: CTA editorial kiri + 2 kolom tautan kanan */}
        <div
          className="grid gap-10 px-6 pt-12 pb-10 sm:px-10 sm:pt-16 lg:grid-cols-12 lg:px-14"
          data-reveal=""
        >
          <div className="lg:col-span-7">
            <h2 className="text-[clamp(30px,4vw,52px)] leading-[1.06] font-medium tracking-[-0.025em] text-(--ink) tabular-nums">
              <CountUp
                duration={0.9}
                easing="spring"
                mode="roll"
                replayOnHover
                to={deficitCount}
              />{" "}
              provinsi defisit.
              <span className="mt-1 block font-serif font-medium italic text-(--primary)">
                Lihat dari mana kekurangannya bisa ditutup.
              </span>
            </h2>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Button
                asChild
                className="min-h-11 rounded-full bg-(--ink) px-6 text-sm font-semibold text-white hover:bg-(--primary-deep) dark:bg-(--primary) dark:text-(--primary-foreground) dark:hover:bg-(--primary-deep)"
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

        {/* Tengah: 4 foto editorial bertingkat (staggered) */}
        <div className="relative z-10 -mb-5 grid grid-cols-2 items-end gap-3 px-6 pt-2 sm:-mb-11 sm:grid-cols-4 sm:gap-5 sm:px-10 lg:px-14">
          {FOOTER_PHOTOS.map((photo) => (
            <div className={photo.offsetClass} key={photo.src}>
              <div
                className={`overflow-hidden rounded-[22px] border border-(--bg)/80 bg-(--bg-muted) shadow-[0_18px_36px_-16px_rgba(16,38,26,0.34)] ${photo.heightClass}`}
              >
                <img
                  alt={photo.alt}
                  className="h-full w-full object-cover"
                  decoding="async"
                  height={photo.height}
                  loading="lazy"
                  src={photo.src}
                  width={photo.width}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Wordmark "RICEGUARD" raksasa rata tengah */}
        <div
          aria-hidden="true"
          className="relative overflow-hidden px-4 pt-2 text-center select-none"
        >
          <p className="bg-gradient-to-b from-[#10261A] via-[#3F5A49] to-[#8FB09B] bg-clip-text font-sans text-[clamp(46px,13.4vw,188px)] leading-[0.86] font-extrabold tracking-[-0.045em] text-transparent whitespace-nowrap dark:from-[#F3F4F6] dark:via-[#9CA3AF] dark:to-[#374151]">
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
            <p className="flex flex-wrap items-center justify-center gap-x-1.5 text-center sm:justify-start sm:text-left">
              <RiceGuardLogo className="size-4.5 shrink-0" decorative variant="mark" />
              <span>
                © 2026 <strong className="font-semibold text-(--ink)">RiceGuard</strong> · SDG 2 Tanpa
                Kelaparan. Data: BPS dan Bapanas, {activeYear}. Neraca = produksi − estimasi
                konsumsi, bukan stok aktual. Rekomendasi bersifat potensial.
              </span>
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
