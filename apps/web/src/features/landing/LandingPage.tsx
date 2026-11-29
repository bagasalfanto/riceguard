import { useEffect, useMemo, useRef, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import type { GeoProjection } from "d3-geo"
import type { Geometry, Position } from "geojson"
import {
  AlertCircle,
  ArrowDownRight,
  ArrowRight,
  ArrowRightLeft,
  ArrowUpRight,
  Calculator,
  Database,
  ExternalLink,
  Minus,
  Scale,
} from "lucide-react"
import { Link, useNavigate } from "react-router-dom"

import {
  createIndonesiaProjection,
  MAP_SVG_HEIGHT,
  MAP_SVG_WIDTH,
} from "@/components/hero/indonesiaProjection"
import { RiceFlowHero } from "@/components/hero/RiceFlowHero"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CountUp } from "@/components/ui/CountUp"
import { Skeleton } from "@/components/ui/skeleton"
import { LandingFooter } from "@/features/landing/LandingFooter"
import { useLandingParallax } from "@/features/landing/useLandingParallax"
import {
  useDistributionFlows,
  useMapProvinces,
  useProvincesGeoJSON,
  type ProvinceGeoJSON,
  type ProvinceRecord,
} from "@/features/map/mapData"
import { useTahun } from "@/hooks/useTahun"
import { apiGet } from "@/lib/api"
import { formatAngka, formatKm, formatTon } from "@/lib/format"
import { tampilanStatus, type StatusProvinsi } from "@/lib/status"
import type { ContentItem, SourceItem, SummaryResponse } from "@/lib/tipe-api"
import { cn } from "@/lib/utils"

type PreviewLayerKey = "status" | "produksi" | "kebutuhan"

const PREVIEW_LAYERS: Array<{ key: PreviewLayerKey; label: string }> = [
  { key: "status", label: "Status Neraca" },
  { key: "produksi", label: "Produksi Beras" },
  { key: "kebutuhan", label: "Kebutuhan Beras" },
]

const SEQ_VARS = ["var(--seq-1)", "var(--seq-2)", "var(--seq-3)", "var(--seq-4)", "var(--seq-5)"]

const STATUS_VARS: Record<StatusProvinsi, string> = {
  surplus: "var(--surplus)",
  balanced: "var(--seimbang)",
  defisit: "var(--defisit)",
}

const WORK_STEPS = [
  {
    icon: Database,
    title: "Gabungkan data",
    formula: "BPS + Bapanas",
    caption: "Produksi, penduduk, dan konsumsi per provinsi.",
  },
  {
    icon: Calculator,
    title: "Hitung kebutuhan",
    formula: "penduduk × konsumsi",
    caption: "Estimasi konsumsi beras tahunan wilayah.",
  },
  {
    icon: Scale,
    title: "Tentukan status",
    formula: "produksi − kebutuhan",
    caption: "Surplus, seimbang, atau defisit otomatis.",
  },
  {
    icon: ArrowRightLeft,
    title: "Cocokkan pemasok",
    formula: "defisit ← surplus",
    caption: "Pasangkan ke sentra surplus terdekat.",
  },
] as const

interface RevealWord {
  text: string
  highlight?: boolean
  afterInlinePhoto?: boolean
}

const ABOUT_REVEAL_WORDS: RevealWord[] = [
  { text: "RiceGuard" },
  { text: "memetakan" },
  { text: "neraca" },
  { text: "beras" },
  { text: "38" },
  { text: "provinsi" },
  { text: "dari", afterInlinePhoto: true },
  { text: "data" },
  { text: "resmi" },
  { text: "BPS" },
  { text: "dan" },
  { text: "Bapanas," },
  { text: "lalu" },
  { text: "menunjukkan" },
  { text: "pemasok", highlight: true },
  { text: "surplus", highlight: true },
  { text: "terdekat", highlight: true },
  { text: "bagi" },
  { text: "wilayah" },
  { text: "defisit." },
]

function SectionPill({ label, id }: { label: string; id?: string }) {
  return (
    <span
      className="inline-flex items-center gap-2 rounded-full border border-(--line) bg-(--bg) px-3.5 py-1.5 text-[12.5px] font-semibold text-(--ink)"
      id={id}
    >
      <span aria-hidden="true" className="size-2 rounded-full bg-(--primary)" />
      <span>{label}</span>
    </span>
  )
}

function StatusIcon({ status, className }: { status: StatusProvinsi; className?: string }) {
  if (status === "surplus") return <ArrowUpRight aria-hidden="true" className={className} />
  if (status === "balanced") return <Minus aria-hidden="true" className={className} />
  return <ArrowDownRight aria-hidden="true" className={className} />
}

function toJutaTonNumber(nilai: number): number {
  if (!Number.isFinite(nilai)) return 0
  return Math.round((nilai / 1_000_000) * 100) / 100
}

function parseLimitationPoints(body: string): string[] {
  const byLines = body
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
  if (byLines.length >= 2) return byLines

  return body
    .split(/(?<=\.)\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean)
    .slice(0, 5)
}

function ringsToSvgPath(rings: Position[][], projection: GeoProjection): string {
  let out = ""
  for (const ring of rings) {
    let first = true
    for (const coord of ring) {
      const pt = projection([coord[0], coord[1]])
      if (!pt || !Number.isFinite(pt[0]) || !Number.isFinite(pt[1])) continue
      out += `${first ? "M" : "L"}${pt[0].toFixed(1)},${pt[1].toFixed(1)}`
      first = false
    }
    if (!first) out += "Z"
  }
  return out
}

function geometryToSvgPath(geometry: Geometry, projection: GeoProjection): string {
  if (geometry.type === "Polygon") return ringsToSvgPath(geometry.coordinates, projection)
  if (geometry.type === "MultiPolygon") {
    return geometry.coordinates.map((poly) => ringsToSvgPath(poly, projection)).join("")
  }
  return ""
}

/**
 * Paragraf editorial ringkas dengan animasi warna bertahap mengikuti posisi scroll.
 * Saat `prefers-reduced-motion` aktif, seluruh kata tampil penuh tanpa animasi.
 */
function ScrollRevealAboutSection({ label }: { label: string }) {
  const sectionRef = useRef<HTMLElement>(null)
  const [progress, setProgress] = useState(0.18)

  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (prefersReduced) {
      setProgress(1)
      return
    }

    let rafId = 0
    const computeProgress = () => {
      rafId = 0
      const el = sectionRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const vh = window.innerHeight || 800
      // Mulai menyala saat section masuk 86% bawah viewport, selesai penuh saat puncak di 30% atas
      const startY = vh * 0.86
      const endY = vh * 0.24
      const raw = (startY - rect.top) / Math.max(startY - endY, 1)
      setProgress(Math.min(1, Math.max(0.08, raw)))
    }

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(computeProgress)
    }

    computeProgress()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll, { passive: true })
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
    }
  }, [])

  const totalWords = ABOUT_REVEAL_WORDS.length

  return (
    <section
      aria-labelledby="judul-tentang"
      className="relative z-[11] rounded-t-[32px] bg-(--bg-soft) py-20 shadow-[0_-22px_50px_-24px_rgba(16,38,26,0.16)] sm:py-26 lg:rounded-t-[40px]"
      data-stack-section=""
      ref={sectionRef}
    >
      <div className="mx-auto max-w-[1200px] px-6 sm:px-8" data-parallax="16">
        <SectionPill id="judul-tentang" label={label} />

        <p className="mt-7 max-w-[30ch] text-[clamp(26px,3.3vw,42px)] leading-[1.24] font-medium tracking-[-0.02em]">
          {ABOUT_REVEAL_WORDS.map((word, idx) => {
            const wordStart = idx / totalWords
            const wordSpan = 1.6 / totalWords
            const localT = Math.min(1, Math.max(0, (progress - wordStart) / wordSpan))
            const active = localT > 0.45

            return (
              <span key={`${idx}-${word.text}`}>
                {word.afterInlinePhoto ? (
                  <span className="mx-1.5 inline-block h-[0.98em] w-[2.35em] overflow-hidden rounded-full border border-(--line-strong) align-middle shadow-xs">
                    <img
                      alt="Hamparan sawah terasering hijau Indonesia"
                      className="h-full w-full object-cover"
                      decoding="async"
                      height={96}
                      loading="lazy"
                      src="/images/hero-terasering.webp"
                      width={220}
                    />
                  </span>
                ) : null}
                <span
                  className={cn(
                    "transition-colors duration-200",
                    active
                      ? word.highlight
                        ? "text-(--primary)"
                        : "text-(--ink)"
                      : "text-(--muted-soft)",
                  )}
                  style={{ opacity: 0.32 + localT * 0.68 }}
                >
                  {word.text}
                </span>{" "}
              </span>
            )
          })}
        </p>
      </div>
    </section>
  )
}

/**
 * Pratinjau Peta Beras interaktif ringan (memakai GeoJSON yang sudah di-cache hero)
 * agar pil lapisan (Status Neraca / Produksi / Kebutuhan) benar-benar mengganti warna peta.
 */
function BentoChoroplethPreview({
  geoData,
  provincesByCode,
  layer,
  selectedCode,
  onSelectProvince,
}: {
  geoData: ProvinceGeoJSON | undefined
  provincesByCode: Map<string, ProvinceRecord>
  layer: PreviewLayerKey
  selectedCode: string | null
  onSelectProvince: (kodeBps: string) => void
}) {
  const computed = useMemo(() => {
    if (!geoData) return null
    const projection = createIndonesiaProjection(geoData)

    const values: number[] = []
    if (layer !== "status") {
      for (const rec of provincesByCode.values()) {
        const val = layer === "produksi" ? rec.produksi_beras_ton : rec.kebutuhan_beras_ton
        if (Number.isFinite(val)) values.push(val)
      }
      values.sort((a, b) => a - b)
    }

    const pickSeqColor = (val: number | undefined): string => {
      if (val === undefined || !Number.isFinite(val) || values.length === 0) {
        return "var(--seq-2)"
      }
      const idx = values.findIndex((v) => v >= val)
      const ratio = idx < 0 ? 1 : idx / Math.max(values.length - 1, 1)
      const bucket = Math.min(4, Math.floor(ratio * 5))
      return SEQ_VARS[bucket]
    }

    return geoData.features.map((feature) => {
      const code = feature.properties.kode_bps
      const rec = provincesByCode.get(code)
      const fill =
        layer === "status"
          ? rec
            ? STATUS_VARS[rec.status]
            : "var(--seq-2)"
          : pickSeqColor(layer === "produksi" ? rec?.produksi_beras_ton : rec?.kebutuhan_beras_ton)
      return {
        code,
        name: rec?.provinsi ?? feature.properties.provinsi,
        d: geometryToSvgPath(feature.geometry, projection),
        fill,
      }
    })
  }, [geoData, provincesByCode, layer])

  if (!computed) {
    return <Skeleton className="h-full min-h-[520px] w-full rounded-[28px]" />
  }

  return (
    <div className="relative flex min-h-[520px] w-full flex-1 items-center justify-center overflow-hidden rounded-[28px] border border-(--line) bg-(--bg) px-4 pt-20 pb-28 sm:px-6 lg:min-h-[600px] lg:pt-16 lg:pb-16">
      {/* Latar foto sawah udara amat lembut dengan parallax halus + tirai putih kartografi */}
      <img
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.08] dark:opacity-[0.1]"
        data-parallax="-26"
        data-parallax-media="true"
        decoding="async"
        height={672}
        loading="lazy"
        src="/images/landing-sawah-udara.webp"
        width={900}
      />
      <div
        aria-hidden="true"
        className="riceguard-hero-grid pointer-events-none absolute inset-0 opacity-60"
      />

      <svg
        aria-label={`Pratinjau Peta Beras lapisan ${layer}`}
        className="relative z-10 h-auto max-h-[420px] w-full select-none"
        preserveAspectRatio="xMidYMid meet"
        role="img"
        viewBox={`0 0 ${MAP_SVG_WIDTH} ${MAP_SVG_HEIGHT}`}
      >
        {computed.map((item) => {
          const isSelected = selectedCode === item.code
          return (
            <path
              className="cursor-pointer transition-opacity duration-150 hover:opacity-80"
              d={item.d}
              fill={item.fill}
              fillOpacity={isSelected ? 1 : 0.9}
              key={item.code}
              onClick={() => onSelectProvince(item.code)}
              stroke={isSelected ? "var(--ink)" : "var(--bg)"}
              strokeLinejoin="round"
              strokeWidth={isSelected ? 1.8 : 0.85}
            >
              <title>{item.name}</title>
            </path>
          )
        })}
      </svg>
    </div>
  )
}

export function LandingPage() {
  const navigate = useNavigate()
  const { tahun } = useTahun()
  const tahunSuffix = tahun ? `?tahun=${tahun}` : ""
  const landingRootRef = useRef<HTMLDivElement>(null)
  const [activePreviewLayer, setActivePreviewLayer] = useState<PreviewLayerKey>("status")
  const [selectedPreviewCode, setSelectedPreviewCode] = useState<string | null>(null)
  const [activeStepIdx, setActiveStepIdx] = useState(0)
  const [stepHoverPaused, setStepHoverPaused] = useState(false)

  // Siklus otomatis langkah Cara Kerja (jeda saat hover & nonaktif pada reduced-motion)
  useEffect(() => {
    if (stepHoverPaused) return
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (prefersReduced) return

    const id = window.setInterval(() => {
      setActiveStepIdx((prev) => (prev + 1) % WORK_STEPS.length)
    }, 2400)
    return () => window.clearInterval(id)
  }, [stepHoverPaused])

  const summary = useQuery({
    queryKey: ["summary", tahun],
    queryFn: () => apiGet<SummaryResponse>("/summary", { tahun }),
  })
  const content = useQuery({
    queryKey: ["content"],
    queryFn: () => apiGet<ContentItem[]>("/content"),
  })
  const sources = useQuery({
    queryKey: ["sources"],
    queryFn: () => apiGet<SourceItem[]>("/sources"),
  })

  const activeYear = summary.data?.tahun ?? tahun ?? 2025
  const geoQuery = useProvincesGeoJSON()
  const mapProvincesQuery = useMapProvinces(activeYear)
  const flowsQuery = useDistributionFlows(activeYear)

  const topDeficitProvinces = useMemo(() => {
    const rows = mapProvincesQuery.data ?? []
    return [...rows]
      .filter((p) => p.status === "defisit" || p.rice_balance_ton < 0)
      .sort((a, b) => a.rice_balance_ton - b.rice_balance_ton)
      .slice(0, 3)
  }, [mapProvincesQuery.data])

  const primaryDeficit = topDeficitProvinces[0] ?? null

  const primaryDeficitSupplier = useMemo(() => {
    if (!primaryDeficit) return null
    const incoming = (flowsQuery.data ?? []).filter((f) => f.ke_kode === primaryDeficit.kode_bps)
    if (incoming.length === 0) return null
    return [...incoming].sort((a, b) => b.ton - a.ton)[0]
  }, [primaryDeficit, flowsQuery.data])

  /** Provinsi aktif pada kartu melayang di bagian Peta (default Kalimantan Tengah / bisa klik peta). */
  const mapPreviewProvince = useMemo(() => {
    if (selectedPreviewCode) {
      const picked = mapProvincesQuery.byCode.get(selectedPreviewCode)
      if (picked) return picked
    }
    const kalteng = mapProvincesQuery.byCode.get("62")
    if (kalteng && kalteng.status === "defisit") return kalteng
    return topDeficitProvinces[1] ?? primaryDeficit
  }, [selectedPreviewCode, mapProvincesQuery.byCode, topDeficitProvinces, primaryDeficit])

  const mapPreviewRelation = useMemo(() => {
    if (!mapPreviewProvince) return null
    const incoming = (flowsQuery.data ?? []).filter(
      (f) => f.ke_kode === mapPreviewProvince.kode_bps,
    )
    if (incoming.length > 0) {
      const top = [...incoming].sort((a, b) => b.ton - a.ton)[0]
      return `dipasok ${top.dari} · ${formatKm(top.jarak_km)}`
    }
    const outgoing = (flowsQuery.data ?? []).filter(
      (f) => f.dari_kode === mapPreviewProvince.kode_bps,
    )
    if (outgoing.length > 0) {
      return `memasok ${outgoing.length} provinsi defisit`
    }
    return `rasio swasembada ${formatAngka(mapPreviewProvince.rasio_swasembada, 2)}`
  }, [mapPreviewProvince, flowsQuery.data])

  const topExampleFlow = useMemo(() => {
    const flows = flowsQuery.data ?? []
    if (flows.length === 0) return null
    return [...flows].sort((a, b) => b.ton - a.ton)[0]
  }, [flowsQuery.data])

  const exampleFromProv = topExampleFlow
    ? mapProvincesQuery.byCode.get(topExampleFlow.dari_kode)
    : undefined
  const exampleToProv = topExampleFlow
    ? mapProvincesQuery.byCode.get(topExampleFlow.ke_kode)
    : undefined

  const teks = new Map((content.data ?? []).map((c) => [c.key, c]))
  const error = summary.error ?? content.error ?? sources.error
  const loading = summary.isLoading || content.isLoading

  useLandingParallax(landingRootRef, Boolean(!loading && summary.data))

  if (error) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>Gagal memuat halaman</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span className="min-w-0 [overflow-wrap:anywhere]">
              {error instanceof Error ? error.message : "Terjadi kesalahan saat memuat data."}
            </span>
            <Button
              onClick={() => {
                void summary.refetch()
                void content.refetch()
                void sources.refetch()
              }}
              size="sm"
              type="button"
              variant="outline"
            >
              Coba lagi
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  const hero = teks.get("hero")
  const sdg2 = teks.get("sdg2")
  const heroTitle = hero?.title || "RiceGuard"
  const heroSubtitle =
    hero?.body_md ||
    "Beras surplus secara nasional, tetapi tidak merata. RiceGuard memetakan keseimbangan produksi dan kebutuhan beras 38 provinsi, lalu menunjukkan dari mana kekurangan bisa ditutup."
  const heroSdg2 = sdg2?.title || "SDG 2 — Tanpa Kelaparan"

  const summaryCount = summary.data
    ? summary.data.jumlah_status.surplus +
      summary.data.jumlah_status.balanced +
      summary.data.jumlah_status.defisit
    : 38
  const provinceCount = mapProvincesQuery.data?.length ?? summaryCount
  const provinceCountText = formatAngka(provinceCount)

  const handleSelectHeroProvince = (kode: string) => {
    navigate(`/peta?prov=${kode}${tahun ? `&tahun=${tahun}` : ""}`)
  }

  if (loading || !summary.data) {
    return (
      <div className="w-full bg-(--bg)">
        <RiceFlowHero
          activeYear={activeYear}
          dashboardTo={`/dashboard${tahunSuffix}`}
          flows={flowsQuery.data ?? []}
          geoData={geoQuery.data}
          mapTo={`/peta${tahunSuffix}`}
          onSelectProvince={handleSelectHeroProvince}
          provinces={mapProvincesQuery.data ?? []}
          provincesByCode={mapProvincesQuery.byCode}
          sdg2Title={heroSdg2}
          subtitle={heroSubtitle}
          title={heroTitle}
        />
        <div className="mx-auto w-full max-w-[1200px] space-y-12 px-6 py-20 sm:px-8">
          <Skeleton className="h-32 w-full rounded-[28px]" />
          <Skeleton className="h-[380px] w-full rounded-[28px]" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Skeleton className="h-28 w-full rounded-[16px]" />
            <Skeleton className="h-28 w-full rounded-[16px]" />
            <Skeleton className="h-28 w-full rounded-[16px]" />
            <Skeleton className="h-28 w-full rounded-[16px]" />
          </div>
        </div>
      </div>
    )
  }

  const data = summary.data
  const about = teks.get("about")
  const caraKerja = teks.get("how_it_works")
  const batasan = teks.get("limitations")
  const balanceSign = Number.isFinite(data.rice_balance_ton) && data.rice_balance_ton > 0 ? "+" : ""

  const limitationPoints = parseLimitationPoints(batasan?.body_md || "")
  const mapPreviewStatusInfo = mapPreviewProvince
    ? tampilanStatus(mapPreviewProvince.status)
    : null

  const totalProv = Math.max(provinceCount, 1)
  const surplusPct = (data.jumlah_status.surplus / totalProv) * 100
  const balancedPct = (data.jumlah_status.balanced / totalProv) * 100
  const defisitPct = (data.jumlah_status.defisit / totalProv) * 100

  const coveragePct =
    topExampleFlow && exampleToProv && exampleToProv.kebutuhan_beras_ton > 0
      ? Math.min(100, (topExampleFlow.ton / exampleToProv.kebutuhan_beras_ton) * 100)
      : null

  return (
    <div className="w-full overflow-x-clip bg-(--bg) text-(--ink)" ref={landingRootRef}>
      {/* 1. HERO (struktur & 3D dipertahankan penuh, tertimpa lembut oleh section Tentang saat digulir) */}
      <div className="relative z-10" data-stack-section="">
        <RiceFlowHero
          activeYear={activeYear}
          dashboardTo={`/dashboard${tahunSuffix}`}
          flows={flowsQuery.data ?? []}
          geoData={geoQuery.data}
          jumlahStatus={data.jumlah_status}
          mapTo={`/peta${tahunSuffix}`}
          onSelectProvince={handleSelectHeroProvince}
          provinces={mapProvincesQuery.data ?? []}
          provincesByCode={mapProvincesQuery.byCode}
          sdg2Title={heroSdg2}
          subtitle={heroSubtitle}
          title={heroTitle}
        />
      </div>

      {/* 2. TENTANG — ringkas + animasi warna mengikuti scroll + efek menimpa hero */}
      <div aria-hidden="true" className="h-0 scroll-mt-20" id="tentang" />
      <ScrollRevealAboutSection label={about?.title || "Tentang RiceGuard"} />

      {/* 3. MASALAH — foto sawah terasering realistis + 2 widget mengambang + 4 ubin CountUp */}
      <div aria-hidden="true" className="h-0 scroll-mt-20" id="masalah" />
      <section
        aria-labelledby="judul-masalah"
        className="relative z-[12] rounded-t-[32px] bg-(--bg) py-24 shadow-[0_-24px_56px_-24px_rgba(16,38,26,0.18)] sm:py-28 lg:rounded-t-[40px]"
        data-stack-section=""
      >
        <div className="mx-auto max-w-[1200px] px-6 sm:px-8">
          <div className="grid items-end gap-6 lg:grid-cols-12" data-reveal="">
            <div className="lg:col-span-7">
              <SectionPill label="Masalahnya" />
              <h2
                className="mt-4 text-[clamp(32px,4.4vw,52px)] leading-[1.08] font-medium tracking-[-0.02em] text-(--ink)"
                id="judul-masalah"
              >
                Surplus di atas kertas,
                <span className="block font-serif font-medium italic text-(--primary)">
                  belum tentu sampai ke provinsimu.
                </span>
              </h2>
            </div>

            <p className="text-base leading-relaxed text-(--text) lg:col-span-5 lg:pb-1">
              Beras nasional lebih dari cukup, tetapi {formatAngka(data.jumlah_status.defisit)}{" "}
              provinsi masih defisit.{" "}
              {primaryDeficit
                ? `${primaryDeficit.provinsi}, misalnya, hampir tidak berproduksi dan bergantung pada pasokan provinsi lain.`
                : "Wilayah defisit bergantung pada pasokan dari provinsi sentra surplus terdekat."}
            </p>
          </div>

          {/* Foto editorial sawah terasering dengan parallax kedalaman + 2 widget mengambang */}
          <div className="relative mt-10 sm:mt-12">
            <div className="relative h-[340px] w-full overflow-hidden rounded-[28px] border border-(--line) bg-(--bg-muted) sm:h-[440px]">
              <img
                alt="Hamparan sawah terasering hijau Indonesia pada pagi hari berkabut"
                className="h-full w-full object-cover"
                data-parallax="-42"
                data-parallax-media="true"
                decoding="async"
                height={768}
                loading="lazy"
                src="/images/landing-terasering.webp"
                width={1376}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#10261A]/30 via-transparent to-[#10261A]/10"
              />
              <span className="absolute bottom-4 left-4 z-10 rounded-full border border-white/25 bg-[#10261A]/65 px-3.5 py-1.5 text-[11.5px] font-medium text-white backdrop-blur-sm sm:bottom-5 sm:left-5">
                Lanskap sawah terasering Indonesia · Data {data.tahun}
              </span>
            </div>

            {/* Widget Kiri-Atas: Provinsi defisit terbesar aktual */}
            {primaryDeficit ? (
              <div
                className="mt-4 rounded-[18px] border border-(--line-strong) bg-(--bg)/96 p-5 shadow-[0_18px_44px_-14px_rgba(16,38,26,0.32)] backdrop-blur-sm sm:absolute sm:top-6 sm:left-6 sm:mt-0 sm:w-72"
                data-parallax="24"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-semibold text-(--ink)">
                    {primaryDeficit.provinsi}
                  </p>
                  <Badge
                    className="shrink-0 gap-1 rounded-full border-(--defisit)/25 bg-(--defisit-bg) px-2.5 py-0.5 text-[12px] font-semibold text-(--defisit-ink)"
                    variant="outline"
                  >
                    <ArrowDownRight aria-hidden="true" className="size-3.5" />
                    <span>Defisit</span>
                  </Badge>
                </div>
                <p className="mt-2 font-serif text-3xl leading-none font-semibold text-(--defisit-ink) tabular-nums">
                  <CountUp
                    decimals={0}
                    duration={1.1}
                    easing="spring"
                    mode="roll"
                    replayOnHover
                    to={Math.round(primaryDeficit.rice_balance_ton)}
                  />{" "}
                  <span className="font-sans text-sm font-normal text-(--muted-ink)">ton</span>
                </p>
                {primaryDeficitSupplier ? (
                  <p className="mt-2 text-xs text-(--muted-ink) tabular-nums">
                    dipasok {primaryDeficitSupplier.dari} · {formatKm(primaryDeficitSupplier.jarak_km)}
                  </p>
                ) : null}
              </div>
            ) : null}

            {/* Widget Kanan-Atas: Neraca beras nasional + bar proporsional status */}
            <div
              className="mt-3 rounded-[18px] border border-(--line-strong) bg-(--bg)/96 p-5 shadow-[0_18px_44px_-14px_rgba(16,38,26,0.32)] backdrop-blur-sm sm:absolute sm:top-6 sm:right-6 sm:mt-0 sm:w-76"
              data-parallax="34"
            >
              <p className="text-xs font-medium text-(--muted-ink)">
                Neraca beras nasional {data.tahun}
              </p>
              <p
                className={cn(
                  "mt-1.5 font-serif text-3xl leading-none font-semibold tabular-nums",
                  data.rice_balance_ton >= 0 ? "text-(--surplus-ink)" : "text-(--defisit-ink)",
                )}
              >
                <CountUp
                  decimals={2}
                  duration={1.05}
                  easing="spring"
                  mode="roll"
                  prefix={balanceSign}
                  replayOnHover
                  to={toJutaTonNumber(data.rice_balance_ton)}
                />{" "}
                <span className="font-sans text-sm font-normal text-(--muted-ink)">juta ton</span>
              </p>

              <div
                aria-hidden="true"
                className="mt-3.5 flex h-2 w-full overflow-hidden rounded-full bg-(--bg-muted)"
              >
                <div style={{ width: `${surplusPct}%`, backgroundColor: "var(--surplus)" }} />
                <div style={{ width: `${balancedPct}%`, backgroundColor: "var(--seimbang)" }} />
                <div style={{ width: `${defisitPct}%`, backgroundColor: "var(--defisit)" }} />
              </div>

              <div className="mt-2 flex items-center justify-between text-xs font-semibold tabular-nums">
                <span className="text-(--surplus-ink)">
                  ↗ {formatAngka(data.jumlah_status.surplus)}
                </span>
                <span className="text-(--seimbang-ink)">
                  – {formatAngka(data.jumlah_status.balanced)}
                </span>
                <span className="text-(--defisit-ink)">
                  ↘ {formatAngka(data.jumlah_status.defisit)}
                </span>
              </div>
            </div>
          </div>

          {/* 4 Ubin Angka Sejajar dengan animasi CountUp roll cepat */}
          <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4" data-reveal="">
            <div className="rounded-[16px] border border-(--line) bg-(--bg) p-5">
              <p className="font-serif text-[clamp(26px,2.6vw,34px)] leading-tight font-semibold text-(--ink) tabular-nums">
                <CountUp
                  decimals={2}
                  duration={1.0}
                  easing="spring"
                  mode="roll"
                  replayOnHover
                  suffix=" jt"
                  to={toJutaTonNumber(data.produksi_beras_ton)}
                />
              </p>
              <p className="mt-1 text-sm text-(--muted-ink)">Produksi beras (ton)</p>
            </div>

            <div className="rounded-[16px] border border-(--line) bg-(--bg) p-5">
              <p className="font-serif text-[clamp(26px,2.6vw,34px)] leading-tight font-semibold text-(--ink) tabular-nums">
                <CountUp
                  decimals={2}
                  delay={0.06}
                  duration={1.05}
                  easing="spring"
                  mode="roll"
                  replayOnHover
                  suffix=" jt"
                  to={toJutaTonNumber(data.kebutuhan_beras_ton)}
                />
              </p>
              <p className="mt-1 text-sm text-(--muted-ink)">Estimasi kebutuhan (ton)</p>
            </div>

            <div className="rounded-[16px] border border-(--line) bg-(--bg) p-5">
              <p className="font-serif text-[clamp(26px,2.6vw,34px)] leading-tight font-semibold text-(--surplus-ink) tabular-nums">
                <CountUp
                  delay={0.12}
                  duration={0.85}
                  easing="spring"
                  mode="roll"
                  replayOnHover
                  to={data.jumlah_status.surplus}
                />
              </p>
              <p className="mt-1 text-sm text-(--muted-ink)">Provinsi surplus</p>
            </div>

            <div className="rounded-[16px] border border-(--line) bg-(--bg) p-5">
              <p className="font-serif text-[clamp(26px,2.6vw,34px)] leading-tight font-semibold text-(--defisit-ink) tabular-nums">
                <CountUp
                  delay={0.18}
                  duration={0.85}
                  easing="spring"
                  mode="roll"
                  replayOnHover
                  to={data.jumlah_status.defisit}
                />
              </p>
              <p className="mt-1 text-sm text-(--muted-ink)">Provinsi defisit</p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. PETA — tata letak bento dengan pratinjau choropleth interaktif */}
      <div aria-hidden="true" className="h-0 scroll-mt-20" id="peta" />
      <section
        aria-labelledby="judul-peta"
        className="relative z-[13] rounded-t-[32px] border-t border-(--line) bg-(--bg-soft) py-24 shadow-[0_-24px_56px_-24px_rgba(16,38,26,0.18)] sm:py-28 lg:rounded-t-[40px]"
        data-stack-section=""
      >
        <div className="mx-auto max-w-[1200px] px-6 sm:px-8">
          <div className="grid items-end gap-6 lg:grid-cols-12" data-reveal="">
            <div className="lg:col-span-7">
              <SectionPill label="Peta" />
              <h2
                className="mt-4 text-[clamp(32px,4.4vw,52px)] leading-[1.08] font-medium tracking-[-0.02em] text-(--ink)"
                id="judul-peta"
              >
                Klik provinsi,
                <span className="block font-serif font-medium italic text-(--primary)">
                  baca neracanya.
                </span>
              </h2>
            </div>

            <p className="text-base leading-relaxed text-(--text) lg:col-span-5 lg:pb-1">
              Pratinjau peta {provinceCountText} provinsi. Klik provinsi untuk memeriksa angkanya,
              atau buka Peta Beras untuk lapisan lengkap dan Zona HET.
            </p>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {/* Kiri (flex 2, min-height 600px): pratinjau choropleth 38 provinsi interaktif */}
            <div className="relative flex min-h-[520px] flex-col justify-between rounded-[28px] lg:col-span-2 lg:min-h-[600px]">
              <BentoChoroplethPreview
                geoData={geoQuery.data}
                layer={activePreviewLayer}
                onSelectProvince={(kode) => setSelectedPreviewCode(kode)}
                provincesByCode={mapProvincesQuery.byCode}
                selectedCode={mapPreviewProvince?.kode_bps ?? null}
              />

              {/* 3 pil lapisan di sudut kiri atas */}
              <div
                aria-label="Pilih lapisan pratinjau peta"
                className="absolute top-4 left-4 z-20 flex flex-wrap gap-2 sm:top-5 sm:left-5"
                role="group"
              >
                {PREVIEW_LAYERS.map((layer) => {
                  const active = activePreviewLayer === layer.key
                  return (
                    <button
                      aria-pressed={active}
                      className={cn(
                        "min-h-11 cursor-pointer rounded-full border px-4 text-[13.5px] transition-colors sm:min-h-9",
                        active
                          ? "border-(--primary) bg-(--primary) font-semibold text-white"
                          : "border-(--line-strong) bg-(--bg) font-medium text-(--text) hover:bg-(--bg-muted) hover:text-(--ink)",
                      )}
                      key={layer.key}
                      onClick={() => setActivePreviewLayer(layer.key)}
                      type="button"
                    >
                      {layer.label}
                    </button>
                  )
                })}
              </div>

              {/* Kartu putih melayang menjorok keluar tepi kiri (berubah saat klik provinsi) */}
              {mapPreviewProvince && mapPreviewStatusInfo ? (
                <div
                  className="z-20 mx-4 -mt-20 mb-4 rounded-[20px] border border-(--line-strong) bg-(--bg) p-5 text-left shadow-[0_18px_44px_-14px_rgba(16,38,26,0.32)] sm:mx-5 lg:absolute lg:bottom-6 lg:left-0 lg:mx-0 lg:mt-0 lg:mb-0 lg:-ml-6 lg:w-76"
                  data-parallax="26"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate text-base font-semibold text-(--ink)">
                      {mapPreviewProvince.provinsi}
                    </p>
                    <Badge
                      className={cn(
                        "shrink-0 gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-semibold",
                        mapPreviewStatusInfo.kelas,
                      )}
                      variant="outline"
                    >
                      <StatusIcon className="size-3.5" status={mapPreviewProvince.status} />
                      <span>{mapPreviewStatusInfo.label}</span>
                    </Badge>
                  </div>

                  <p
                    className={cn(
                      "mt-2 font-serif text-3xl leading-none font-semibold tabular-nums",
                      mapPreviewProvince.rice_balance_ton >= 0
                        ? "text-(--surplus-ink)"
                        : "text-(--defisit-ink)",
                    )}
                  >
                    <CountUp
                      decimals={0}
                      duration={0.85}
                      easing="spring"
                      mode="roll"
                      prefix={mapPreviewProvince.rice_balance_ton > 0 ? "+" : ""}
                      to={Math.round(mapPreviewProvince.rice_balance_ton)}
                    />{" "}
                    <span className="font-sans text-sm font-normal text-(--muted-ink)">ton</span>
                  </p>

                  {mapPreviewRelation ? (
                    <p className="mt-2 text-xs text-(--muted-ink) tabular-nums">
                      {mapPreviewRelation}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {/* Chip kecil di kanan bawah */}
              <Link
                className="absolute right-4 bottom-4 z-20 inline-flex min-h-11 items-center gap-1.5 rounded-full bg-(--primary-deep)/92 px-4 text-[12.5px] font-semibold text-white transition-colors hover:bg-(--primary) sm:right-5 sm:bottom-5 sm:min-h-9 dark:bg-(--primary) dark:text-[#09150f]"
                to={`/peta?layer=${activePreviewLayer}${mapPreviewProvince ? `&prov=${mapPreviewProvince.kode_bps}` : ""}${tahun ? `&tahun=${tahun}` : ""}`}
              >
                <span>Klik provinsi untuk detail</span>
              </Link>
            </div>

            {/* Kanan (flex 1): 3 kartu bertingkat dengan parallax kedalaman lembut */}
            <div className="flex flex-col gap-5" data-parallax="14">
              {/* Kartu 1: Mint */}
              <div className="rounded-[28px] border border-(--mint-border) bg-(--mint) p-6">
                <p className="text-xs font-semibold tracking-[0.06em] text-(--primary-deep) tabular-nums">
                  Cakupan nasional · {provinceCountText} provinsi
                </p>

                <div className="mt-5 grid grid-cols-3 gap-3">
                  <Link
                    className="rounded-2xl px-1 py-1 transition-opacity hover:opacity-80"
                    to={`/analisis?status=surplus${tahun ? `&tahun=${tahun}` : ""}`}
                  >
                    <p className="font-serif text-[34px] leading-none font-semibold text-(--surplus-ink) tabular-nums">
                      <CountUp
                        duration={0.85}
                        easing="spring"
                        mode="roll"
                        replayOnHover
                        to={data.jumlah_status.surplus}
                      />
                    </p>
                    <p className="mt-2 text-xs font-semibold text-(--surplus-ink)">↗ Surplus</p>
                  </Link>

                  <Link
                    className="rounded-2xl px-1 py-1 transition-opacity hover:opacity-80"
                    to={`/analisis?status=balanced${tahun ? `&tahun=${tahun}` : ""}`}
                  >
                    <p className="font-serif text-[34px] leading-none font-semibold text-(--ink) tabular-nums">
                      <CountUp
                        delay={0.08}
                        duration={0.75}
                        easing="spring"
                        mode="roll"
                        replayOnHover
                        to={data.jumlah_status.balanced}
                      />
                    </p>
                    <p className="mt-2 text-xs font-semibold text-(--muted-ink)">– Seimbang</p>
                  </Link>

                  <Link
                    className="rounded-2xl px-1 py-1 transition-opacity hover:opacity-80"
                    to={`/analisis?status=defisit${tahun ? `&tahun=${tahun}` : ""}`}
                  >
                    <p className="font-serif text-[34px] leading-none font-semibold text-(--defisit-ink) tabular-nums">
                      <CountUp
                        delay={0.14}
                        duration={0.85}
                        easing="spring"
                        mode="roll"
                        replayOnHover
                        to={data.jumlah_status.defisit}
                      />
                    </p>
                    <p className="mt-2 text-xs font-semibold text-(--defisit-ink)">↘ Defisit</p>
                  </Link>
                </div>
              </div>

              {/* Kartu 2: Putih — 3 provinsi defisit terbesar */}
              <div className="flex-1 rounded-[28px] border border-(--line) bg-(--bg) p-6">
                <p className="text-sm font-semibold text-(--ink)">3 provinsi defisit terbesar</p>

                <ul className="mt-4 divide-y divide-(--line)">
                  {topDeficitProvinces.map((prov, idx) => (
                    <li key={prov.kode_bps}>
                      <Link
                        className="flex min-h-12 items-center justify-between gap-3 py-3 text-sm transition-colors hover:text-(--primary-deep)"
                        to={`/peta?prov=${prov.kode_bps}${tahun ? `&tahun=${tahun}` : ""}`}
                      >
                        <span className="truncate font-medium text-(--ink)">{prov.provinsi}</span>
                        <span className="shrink-0 font-semibold text-(--defisit-ink) tabular-nums">
                          <CountUp
                            decimals={0}
                            delay={idx * 0.08}
                            duration={0.95}
                            easing="easeOut"
                            mode="count"
                            to={Math.round(prov.rice_balance_ton)}
                          />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Kartu 3: Putih berbingkai — Buka Peta Beras Lengkap */}
              <Link
                className="group flex min-h-22 items-center justify-between gap-4 rounded-[28px] border border-(--line-strong) bg-(--bg) px-6 py-5 transition-colors hover:border-(--primary) hover:bg-(--primary-tint)/35"
                to={`/peta?layer=${activePreviewLayer}${tahun ? `&tahun=${tahun}` : ""}`}
              >
                <span className="text-base font-semibold text-(--ink)">
                  Buka Peta Beras Lengkap
                </span>
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-(--primary) text-white transition-colors group-hover:bg-(--primary-deep)">
                  <ArrowRight aria-hidden="true" className="size-5" />
                </span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5. CARA KERJA — ringkas, berikon, dengan animasi alur bertahap */}
      <div aria-hidden="true" className="h-0 scroll-mt-20" id="cara-kerja" />
      <section
        aria-labelledby="judul-cara-kerja"
        className="relative z-[14] rounded-t-[32px] border-t border-(--line) bg-(--bg) py-24 shadow-[0_-24px_56px_-24px_rgba(16,38,26,0.18)] sm:py-28 lg:rounded-t-[40px]"
        data-stack-section=""
      >
        <div className="mx-auto max-w-[1200px] px-6 sm:px-8">
          <div className="grid items-end gap-6 lg:grid-cols-12" data-reveal="">
            <div className="lg:col-span-7">
              <SectionPill label={caraKerja?.title || "Cara Kerja"} />
              <h2
                className="mt-4 text-[clamp(32px,4.4vw,52px)] leading-[1.08] font-medium tracking-[-0.02em] text-(--ink)"
                id="judul-cara-kerja"
              >
                Dari data mentah
                <span className="block font-serif font-medium italic text-(--primary)">
                  ke rekomendasi pemasok.
                </span>
              </h2>
            </div>

            <p className="text-base leading-relaxed text-(--text) lg:col-span-5 lg:pb-1">
              Empat tahap ringkas dari angka BPS &amp; Bapanas sampai daftar calon pemasok
              terdekat.
            </p>
          </div>

          {/* 4 Langkah Visual Berikon dengan Transisi Alur Aktif */}
          <ol
            className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4"
            onMouseEnter={() => setStepHoverPaused(true)}
            onMouseLeave={() => setStepHoverPaused(false)}
          >
            {WORK_STEPS.map((step, idx) => {
              const Icon = step.icon
              const isActive = activeStepIdx === idx
              const isPassed = idx < activeStepIdx

              return (
                <li
                  className={cn(
                    "relative flex flex-col rounded-[24px] border p-5 transition-colors duration-300",
                    isActive
                      ? "border-(--primary) bg-(--primary-tint)/55"
                      : "border-(--line) bg-(--bg) hover:border-(--line-strong)",
                  )}
                  key={step.title}
                  onMouseEnter={() => setActiveStepIdx(idx)}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={cn(
                        "flex size-11 shrink-0 items-center justify-center rounded-2xl border transition-colors duration-300",
                        isActive
                          ? "border-(--primary) bg-(--primary) text-white"
                          : isPassed
                            ? "border-(--primary-tint-2) bg-(--primary-tint) text-(--primary-deep)"
                            : "border-(--line-strong) bg-(--bg-soft) text-(--primary)",
                      )}
                    >
                      <Icon aria-hidden="true" className="size-5" />
                    </span>

                    <div className="flex flex-1 items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-(--muted-ink) tabular-nums">
                        0{idx + 1}
                      </span>
                      <span
                        aria-hidden="true"
                        className="relative h-1 flex-1 overflow-hidden rounded-full bg-(--line)"
                      >
                        <span
                          className="absolute inset-y-0 left-0 rounded-full bg-(--primary) transition-all duration-500"
                          style={{ width: isPassed ? "100%" : isActive ? "65%" : "0%" }}
                        />
                      </span>
                    </div>
                  </div>

                  <h3 className="mt-5 text-base font-semibold tracking-tight text-(--ink)">
                    {step.title}
                  </h3>

                  <div className="mt-2 inline-flex w-fit rounded-[10px] bg-(--bg-muted) px-2.5 py-1 font-mono text-xs font-medium text-(--primary-deep)">
                    {step.formula}
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-(--muted-ink)">
                    {step.caption}
                  </p>
                </li>
              )
            })}
          </ol>

          {/* Contoh nyata dari data aktual dengan jalur animasi alokasi */}
          {topExampleFlow ? (
            <div
              className="mt-10 rounded-[28px] border border-(--line) bg-(--bg-soft) p-6 sm:p-8"
              data-parallax="18"
            >
              <p className="text-xs font-semibold tracking-[0.08em] uppercase text-(--muted-ink)">
                Contoh nyata: kekurangan {topExampleFlow.ke}
              </p>

              <div className="mt-5 grid items-center gap-5 lg:grid-cols-[1fr_minmax(170px,220px)_1fr]">
                {/* Kartu Pemasok */}
                <div className="rounded-[18px] border border-(--line) bg-(--bg) p-5">
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      className="text-lg font-semibold text-(--ink) hover:text-(--primary-deep) hover:underline"
                      to={`/analisis/${topExampleFlow.dari_kode}${tahunSuffix}`}
                    >
                      {topExampleFlow.dari}
                    </Link>
                    <Badge
                      className="gap-1 rounded-full border-(--surplus)/25 bg-(--surplus-bg) px-2.5 py-0.5 text-[12px] font-semibold text-(--surplus-ink)"
                      variant="outline"
                    >
                      <ArrowUpRight aria-hidden="true" className="size-3.5" />
                      <span>Surplus</span>
                    </Badge>
                  </div>

                  {exampleFromProv ? (
                    <dl className="mt-4 space-y-1.5 border-t border-(--line) pt-3 text-sm tabular-nums">
                      <div className="flex justify-between gap-2">
                        <dt className="text-(--muted-ink)">Produksi</dt>
                        <dd className="font-medium text-(--ink)">
                          {formatTon(exampleFromProv.produksi_beras_ton)}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-(--muted-ink)">Neraca</dt>
                        <dd className="font-semibold text-(--surplus-ink)">
                          +{formatTon(exampleFromProv.rice_balance_ton)}
                        </dd>
                      </div>
                    </dl>
                  ) : null}
                </div>

                {/* Tengah: jalur animasi titik beras mengalir surplus -> defisit */}
                <div className="flex flex-col items-center justify-center text-center tabular-nums">
                  <span className="text-xs font-medium text-(--muted-ink)">dialokasikan</span>
                  <p className="mt-0.5 font-serif text-2xl font-semibold text-(--primary-deep)">
                    <CountUp
                      decimals={0}
                      duration={1.15}
                      easing="spring"
                      mode="roll"
                      replayOnHover
                      suffix=" ton"
                      to={Math.round(topExampleFlow.ton)}
                    />
                  </p>

                  <div
                    aria-hidden="true"
                    className="relative my-2.5 flex w-full max-w-[180px] items-center"
                  >
                    <span className="size-2.5 shrink-0 rounded-full bg-(--surplus)" />
                    <div className="relative mx-1.5 h-0.5 flex-1 overflow-hidden rounded-full bg-(--line-strong)">
                      <span className="riceguard-flow-dot absolute top-1/2 left-0 size-2 -translate-y-1/2 rounded-full bg-(--primary)" />
                    </div>
                    <ArrowRight className="size-4 shrink-0 text-(--primary)" />
                    <span className="ml-0.5 size-2.5 shrink-0 rounded-full bg-(--defisit)" />
                  </div>

                  <span className="text-xs font-medium text-(--muted-ink)">
                    jarak garis lurus {formatKm(topExampleFlow.jarak_km)}
                  </span>
                </div>

                {/* Kartu Penerima */}
                <div className="rounded-[18px] border border-(--line) bg-(--bg) p-5">
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      className="text-lg font-semibold text-(--ink) hover:text-(--primary-deep) hover:underline"
                      to={`/analisis/${topExampleFlow.ke_kode}${tahunSuffix}`}
                    >
                      {topExampleFlow.ke}
                    </Link>
                    <Badge
                      className="gap-1 rounded-full border-(--defisit)/25 bg-(--defisit-bg) px-2.5 py-0.5 text-[12px] font-semibold text-(--defisit-ink)"
                      variant="outline"
                    >
                      <ArrowDownRight aria-hidden="true" className="size-3.5" />
                      <span>Defisit</span>
                    </Badge>
                  </div>

                  {exampleToProv ? (
                    <dl className="mt-4 space-y-1.5 border-t border-(--line) pt-3 text-sm tabular-nums">
                      <div className="flex justify-between gap-2">
                        <dt className="text-(--muted-ink)">Kebutuhan</dt>
                        <dd className="font-medium text-(--ink)">
                          {formatTon(exampleToProv.kebutuhan_beras_ton)}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-(--muted-ink)">Neraca</dt>
                        <dd className="font-semibold text-(--defisit-ink)">
                          {formatTon(exampleToProv.rice_balance_ton)}
                        </dd>
                      </div>
                    </dl>
                  ) : null}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm text-(--muted-ink)">
                <p className="max-w-[70ch] leading-relaxed tabular-nums">
                  {topExampleFlow.dari} adalah sentra surplus terdekat
                  {coveragePct !== null
                    ? ` dan menutup ${formatAngka(coveragePct, 1)}% kebutuhan ${topExampleFlow.ke}`
                    : ""}
                  . Lengkapnya {formatAngka(flowsQuery.data?.length ?? 0)} pasangan alokasi ada di
                  dashboard.
                </p>

                <Link
                  className="inline-flex min-h-11 shrink-0 items-center gap-1.5 font-semibold text-(--primary) underline-offset-4 hover:text-(--primary-deep) hover:underline sm:min-h-0"
                  to={`/rekomendasi${tahunSuffix}`}
                >
                  <span>Buka Rekomendasi</span>
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* 6. DATA & BATASAN — tata letak editorial di latar --bg-soft */}
      <div aria-hidden="true" className="h-0 scroll-mt-20" id="data" />
      <section
        aria-labelledby="judul-data"
        className="relative z-[15] rounded-t-[32px] border-t border-(--line) bg-(--bg-soft) py-24 shadow-[0_-24px_56px_-24px_rgba(16,38,26,0.18)] sm:py-28 lg:rounded-t-[40px]"
        data-stack-section=""
      >
        <div className="mx-auto max-w-[1200px] px-6 sm:px-8">
          <div className="grid items-end gap-6 lg:grid-cols-12" data-reveal="">
            <div className="lg:col-span-7">
              <SectionPill label="Data & batasan" />
              <h2
                className="mt-4 text-[clamp(32px,4.4vw,52px)] leading-[1.08] font-medium tracking-[-0.02em] text-(--ink)"
                id="judul-data"
              >
                Sumber resmi,
                <span className="block font-serif font-medium italic text-(--primary)">
                  batasan yang terbuka.
                </span>
              </h2>
            </div>

            <p className="text-base leading-relaxed text-(--text) lg:col-span-5 lg:pb-1">
              Setiap angka berasal dari data resmi. Batasannya ditulis terang agar hasilnya dibaca
              dengan tepat.
            </p>
          </div>

          {sources.data && sources.data.length > 0 ? (
            <div className="mt-10 overflow-x-auto">
              <table className="w-full min-w-[600px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-(--line-strong) text-xs font-semibold tracking-[0.08em] uppercase text-(--muted-ink)">
                    <th className="py-3 pr-6">Sumber data</th>
                    <th className="py-3 pr-6">Dataset</th>
                    <th className="py-3 text-right">Tahun</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-(--line)">
                  {sources.data.map((s) => (
                    <tr className="transition-colors hover:bg-(--bg-muted)/70" key={s.id}>
                      <td className="py-4 pr-6 font-semibold whitespace-nowrap text-(--primary-deep)">
                        {s.instansi}
                      </td>
                      <td className="py-4 pr-6 text-(--ink)">
                        <span className="font-medium">{s.nama}</span>
                        {s.tabel_resmi ? (
                          <span className="ml-2 text-(--muted-ink)">({s.tabel_resmi})</span>
                        ) : null}
                      </td>
                      <td className="py-4 text-right whitespace-nowrap text-(--muted-ink) tabular-nums">
                        <span>
                          {s.tahun ?? "—"}
                          {s.diperbarui ? ` · diperbarui ${s.diperbarui}` : ""}
                        </span>
                        {s.url ? (
                          <a
                            className="ml-3 inline-flex items-center gap-1 font-medium text-(--primary) underline-offset-4 hover:text-(--primary-deep) hover:underline"
                            href={s.url}
                            rel="noreferrer"
                            target="_blank"
                          >
                            <span>Rujukan</span>
                            <ExternalLink aria-hidden="true" className="size-3" />
                          </a>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}

          <div className="mt-14 grid gap-10 border-t border-(--line) pt-12 lg:grid-cols-12">
            <div className="lg:col-span-5" data-parallax="16">
              <p className="text-xs font-semibold tracking-[0.08em] uppercase text-(--muted-ink)">
                {batasan?.title || "Batasan klaim"}
              </p>

              <blockquote className="mt-4 font-serif text-[clamp(26px,3vw,36px)] leading-[1.22] font-medium text-(--ink)">
                Neraca = produksi − estimasi konsumsi.
                <span className="mt-1 block italic text-(--primary)">
                  Bukan stok beras aktual.
                </span>
              </blockquote>

              <Link
                className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-(--primary-deep) underline-offset-4 transition-colors hover:text-(--primary) hover:underline sm:min-h-0"
                to={`/data${tahunSuffix}#batasan`}
              >
                <span>Baca metodologi lengkap</span>
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </div>

            {limitationPoints.length > 0 ? (
              <ol className="divide-y divide-(--line) lg:col-span-7">
                {limitationPoints.map((point, idx) => (
                  <li
                    className="flex items-start gap-4 py-4 text-sm leading-relaxed text-(--text) first:pt-0"
                    key={`${idx}-${point.slice(0, 18)}`}
                  >
                    <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border border-(--line-strong) bg-(--bg) font-mono text-xs font-semibold text-(--primary-deep) tabular-nums">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="min-w-0 [overflow-wrap:anywhere]">{point}</span>
                  </li>
                ))}
              </ol>
            ) : null}
          </div>
        </div>
      </section>

      {/* 7. FOOTER TERANG EDITORIAL DENGAN 4 FOTO NYATA */}
      <LandingFooter
        activeYear={activeYear}
        deficitCount={data.jumlah_status.defisit}
        tahunSuffix={tahunSuffix}
      />
    </div>
  )
}
