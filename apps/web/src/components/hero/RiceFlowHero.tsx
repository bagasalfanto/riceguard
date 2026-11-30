import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Map as MapIcon,
  Minus,
  Sprout,
} from "lucide-react"
import { Link } from "react-router-dom"

import type { HoveredProvinceEvent } from "@/components/hero/FlowMapScene"
import { selectTopFlows } from "@/components/hero/indonesiaProjection"
import { StaticFlowMapSvg } from "@/components/hero/StaticFlowMapSvg"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { DistributionFlow, ProvinceGeoJSON, ProvinceRecord } from "@/features/map/mapData"
import { useTema } from "@/hooks/useTema"
import { formatAngka, formatTon } from "@/lib/format"
import { tampilanStatus, type StatusProvinsi } from "@/lib/status"
import type { SummaryStatus } from "@/lib/tipe-api"
import { cn } from "@/lib/utils"

const FlowMapScene = lazy(() =>
  import("@/components/hero/FlowMapScene").then((m) => ({ default: m.FlowMapScene })),
)

export interface FlowMapSceneStats {
  calls: number
  triangles: number
}

export interface RiceFlowHeroProps {
  title: string
  subtitle: string
  sdg2Title?: string
  dashboardTo: string
  mapTo: string
  activeYear: number
  geoData: ProvinceGeoJSON | undefined
  provinces: ProvinceRecord[]
  provincesByCode: Map<string, ProvinceRecord>
  flows: DistributionFlow[]
  jumlahStatus?: SummaryStatus
  onSelectProvince: (kodeBps: string) => void
}

interface NavigatorWithMemory extends Navigator {
  deviceMemory?: number
}

function detectStaticFallbackNeeded(): boolean {
  if (typeof window === "undefined") return true

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return true
  }

  const nav = navigator as NavigatorWithMemory
  if (typeof nav.hardwareConcurrency === "number" && nav.hardwareConcurrency <= 2) {
    return true
  }
  if (typeof nav.deviceMemory === "number" && nav.deviceMemory <= 2) {
    return true
  }

  try {
    const testCanvas = document.createElement("canvas")
    const gl = testCanvas.getContext("webgl2") ?? testCanvas.getContext("webgl")
    if (!gl) return true
  } catch {
    return true
  }

  return false
}

/** Ambil kalimat pertama yang ringkas agar hero minimalis dan memberi ruang lega ke peta 3D. */
function extractOneLineLead(text: string): string {
  const cleaned = text.replace(/\s+/g, " ").trim()
  if (!cleaned) {
    return "Beras surplus secara nasional, tetapi tidak merata di 38 provinsi."
  }
  const firstPeriod = cleaned.indexOf(".")
  if (firstPeriod > 18 && firstPeriod < 120) {
    return cleaned.slice(0, firstPeriod + 1)
  }
  return cleaned
}

function StatusDirectionIcon({ status, className }: { status: StatusProvinsi; className?: string }) {
  if (status === "surplus") return <ArrowUpRight aria-hidden="true" className={className} />
  if (status === "balanced") return <Minus aria-hidden="true" className={className} />
  return <ArrowDownRight aria-hidden="true" className={className} />
}

/** Garis kontur kartografi & khatulistiwa sangat halus di latar belakang agar tidak terasa polos. */
function CartographicBackdropSvg() {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 h-full w-full opacity-55 dark:opacity-45"
      preserveAspectRatio="xMidYMid slice"
      viewBox="0 0 1440 900"
    >
      {/* Lingkar kontur batimetri/atlas halus membingkai Nusantara */}
      <ellipse
        cx="720"
        cy="470"
        fill="none"
        rx="610"
        ry="250"
        stroke="var(--primary)"
        strokeDasharray="3 7"
        strokeOpacity="0.16"
        strokeWidth="1"
      />
      <ellipse
        cx="720"
        cy="470"
        fill="none"
        rx="460"
        ry="185"
        stroke="var(--primary)"
        strokeOpacity="0.11"
        strokeWidth="1"
      />
      {/* Garis lintang Khatulistiwa tipis */}
      <line
        stroke="var(--primary)"
        strokeDasharray="6 6"
        strokeOpacity="0.14"
        strokeWidth="1"
        x1="64"
        x2="1376"
        y1="435"
        y2="435"
      />
      <text
        fill="var(--muted-foreground)"
        fontFamily="var(--font-mono)"
        fontSize="10"
        opacity="0.55"
        x="72"
        y="428"
      >
        0° KHATULISTIWA
      </text>
      <text
        fill="var(--muted-foreground)"
        fontFamily="var(--font-mono)"
        fontSize="10"
        opacity="0.5"
        textAnchor="end"
        x="1368"
        y="428"
      >
        95°BT — 141°BT
      </text>
    </svg>
  )
}

export function RiceFlowHero({
  title,
  subtitle,
  sdg2Title = "SDG 2 — Tanpa Kelaparan",
  dashboardTo,
  mapTo,
  activeYear,
  geoData,
  provinces,
  provincesByCode,
  flows,
  jumlahStatus,
  onSelectProvince,
}: RiceFlowHeroProps) {
  const { tema } = useTema()
  const isDark = tema === "gelap"
  const stageRef = useRef<HTMLDivElement>(null)

  const [useStaticFallback, setUseStaticFallback] = useState<boolean>(() =>
    detectStaticFallbackNeeded(),
  )
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 767px)").matches : false,
  )
  const [shouldLoadScene, setShouldLoadScene] = useState(false)
  const [sceneReady, setSceneReady] = useState(false)
  const [hovered, setHovered] = useState<HoveredProvinceEvent | null>(null)

  useEffect(() => {
    const mobileMq = window.matchMedia("(max-width: 767px)")
    const motionMq = window.matchMedia("(prefers-reduced-motion: reduce)")

    const onMobileChange = (e: MediaQueryListEvent) => {
      setIsMobile(e.matches)
      setSceneReady(false)
      setHovered(null)
    }
    const onMotionChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        setUseStaticFallback(true)
        setSceneReady(false)
        setHovered(null)
      } else {
        setUseStaticFallback(detectStaticFallbackNeeded())
      }
    }

    mobileMq.addEventListener("change", onMobileChange)
    motionMq.addEventListener("change", onMotionChange)
    return () => {
      mobileMq.removeEventListener("change", onMobileChange)
      motionMq.removeEventListener("change", onMotionChange)
    }
  }, [])

  // Lazy-load canvas 3D setelah halaman selesai & idle agar FCP/LCP/TBT tetap ringan
  useEffect(() => {
    if (useStaticFallback) return

    let cancelled = false
    let idleId: number | null = null
    let timerId: ReturnType<typeof setTimeout> | null = null

    const triggerLoad = () => {
      if (!cancelled) setShouldLoadScene(true)
    }

    const scheduleIdle = () => {
      if (cancelled) return
      const delayMs = isMobile ? 2800 : 80
      timerId = globalThis.setTimeout(() => {
        if (cancelled) return
        if (typeof window !== "undefined" && "requestIdleCallback" in window) {
          idleId = window.requestIdleCallback(triggerLoad, { timeout: isMobile ? 1200 : 450 })
        } else {
          triggerLoad()
        }
      }, delayMs)
    }

    const onEarlyInteract = () => triggerLoad()
    window.addEventListener("pointerdown", onEarlyInteract, { once: true, passive: true })

    if (document.readyState === "complete") {
      scheduleIdle()
    } else {
      window.addEventListener("load", scheduleIdle, { once: true })
    }

    return () => {
      cancelled = true
      window.removeEventListener("load", scheduleIdle)
      window.removeEventListener("pointerdown", onEarlyInteract)
      if (timerId !== null) globalThis.clearTimeout(timerId)
      if (idleId !== null && "cancelIdleCallback" in window) {
        window.cancelIdleCallback(idleId)
      }
    }
  }, [useStaticFallback, isMobile])

  const handleSceneReady = useCallback((_stats: FlowMapSceneStats) => {
    setSceneReady(true)
  }, [])

  const handleLowFps = useCallback(() => {
    setUseStaticFallback(true)
    setSceneReady(false)
    setHovered(null)
  }, [])

  const statusCounts = useMemo<SummaryStatus>(() => {
    if (jumlahStatus) return jumlahStatus
    const counts: SummaryStatus = { surplus: 0, balanced: 0, defisit: 0 }
    for (const p of provinces) {
      counts[p.status] += 1
    }
    return counts
  }, [jumlahStatus, provinces])

  const topFlowLimit = isMobile ? 6 : 10
  const topThreeFlows = useMemo(() => selectTopFlows(flows, 3), [flows])
  const oneLineSubtitle = useMemo(() => extractOneLineLead(subtitle), [subtitle])
  const canRender3D = Boolean(!useStaticFallback && geoData && provinces.length > 0)

  const hoveredDetail = useMemo(() => {
    if (!hovered) return null
    const record = provincesByCode.get(hovered.kodeBps)
    if (!record) return null

    const outgoing = flows.filter((f) => f.dari_kode === record.kode_bps)
    const incoming = flows.filter((f) => f.ke_kode === record.kode_bps)
    const statusInfo = tampilanStatus(record.status)

    let flowNote = "Tidak termasuk pemasok atau penerima alokasi"
    if (outgoing.length > 0) {
      const totalOut = outgoing.reduce((acc, item) => acc + item.ton, 0)
      flowNote = `Memasok ${outgoing.length} provinsi (${formatTon(totalOut)})`
    } else if (incoming.length > 0) {
      const topSupplier = [...incoming].sort((a, b) => b.ton - a.ton)[0]
      flowNote =
        incoming.length === 1
          ? `Dipasok dari ${topSupplier.dari}`
          : `Dipasok ${incoming.length} provinsi (utama: ${topSupplier.dari})`
    }

    const stageW = stageRef.current?.clientWidth ?? 1200
    const stageH = stageRef.current?.clientHeight ?? 720
    const left = Math.min(Math.max(hovered.x + 16, 16), Math.max(16, stageW - 268))
    const top = Math.min(Math.max(hovered.y - 18, 76), Math.max(76, stageH - 150))

    return { record, statusInfo, flowNote, left, top }
  }, [hovered, provincesByCode, flows])

  return (
    <section
      aria-label="Pengantar dan peta neraca beras Indonesia 3D"
      className="riceguard-hero-surface relative isolate -mt-[3.75rem] w-full overflow-hidden border-b border-border/70 select-none md:h-[100svh] md:min-h-[580px]"
      data-hero-mode={useStaticFallback ? "static-2d-svg" : "webgl-3d"}
      ref={stageRef}
    >
      {/* Lapisan kisi kartografi & kontur atlas halus */}
      <div
        aria-hidden="true"
        className="riceguard-hero-grid pointer-events-none absolute inset-0 z-0"
      />
      <CartographicBackdropSvg />

      {/* Alternatif teks screen-reader lengkap (deskripsi penuh, jumlah status & 3 aliran terbesar) */}
      <div className="sr-only">
        <p>{subtitle}</p>
        <p>
          Ringkasan peta neraca beras Indonesia tahun {activeYear}:{" "}
          {formatAngka(statusCounts.surplus)} provinsi surplus,{" "}
          {formatAngka(statusCounts.balanced)} provinsi seimbang, dan{" "}
          {formatAngka(statusCounts.defisit)} provinsi defisit.
        </p>
        {topThreeFlows.length > 0 ? (
          <p>
            Tiga aliran beras potensial terbesar:{" "}
            {topThreeFlows
              .map((f) => `${f.dari} ke ${f.ke} sebesar ${formatTon(f.ton)}`)
              .join("; ")}
            .
          </p>
        ) : null}
      </div>

      {/* DESKTOP: Kanvas Peta 3D / Fallback SVG 2D membentang lapang di tengah layar */}
      {!isMobile ? (
        <div className="absolute inset-0 z-10 hidden md:block" data-stack-inner="">
          <div
            aria-hidden={!useStaticFallback}
            className={cn(
              "absolute inset-0 z-10 flex items-center justify-center px-6 pt-32 pb-28 transition-opacity duration-400 ease-out",
              !useStaticFallback && sceneReady ? "pointer-events-none opacity-0" : "opacity-100",
            )}
          >
            <div className="h-full max-h-[490px] w-full max-w-6xl">
              <StaticFlowMapSvg
                flows={flows}
                geoData={geoData}
                interactive={useStaticFallback}
                maxFlows={topFlowLimit}
                onSelectProvince={onSelectProvince}
                provincesByCode={provincesByCode}
                showFlows={useStaticFallback}
              />
            </div>
          </div>

          {!useStaticFallback ? (
            <div
              aria-hidden="true"
              className={cn(
                "absolute inset-0 z-20 transition-opacity duration-400 ease-out",
                sceneReady ? "opacity-100" : "opacity-0",
              )}
            >
              {shouldLoadScene && canRender3D && geoData ? (
                <Suspense fallback={null}>
                  <FlowMapScene
                    flows={flows}
                    geoData={geoData}
                    isDark={isDark}
                    isMobile={false}
                    onHoverProvince={setHovered}
                    onLowFps={handleLowFps}
                    onReady={handleSceneReady}
                    onSelectProvince={onSelectProvince}
                    provinces={provinces}
                    provincesByCode={provincesByCode}
                  />
                </Suspense>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Tooltip kaca interaktif saat hover provinsi di desktop */}
      {hoveredDetail && !isMobile ? (
        <div
          className="pointer-events-none absolute z-40 hidden w-64 rounded-2xl border border-(--line-strong) bg-(--bg) p-3.5 text-left shadow-[0_18px_44px_-14px_rgba(16,38,26,0.24)] md:block dark:border-(--hud-border) dark:bg-(--hud-bg)"
          style={{
            left: hoveredDetail.left,
            top: hoveredDetail.top,
            backdropFilter: "var(--hud-backdrop)",
          }}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold text-(--ink)">
                {hoveredDetail.record.provinsi}
              </p>
              <p className="text-[11px] text-(--muted-ink)">{hoveredDetail.record.pulau}</p>
            </div>
            <Badge
              className={cn("shrink-0 gap-1 px-2 py-0.5 text-[10px]", hoveredDetail.statusInfo.kelas)}
              variant="outline"
            >
              <StatusDirectionIcon className="size-3" status={hoveredDetail.record.status} />
              <span>{hoveredDetail.statusInfo.label}</span>
            </Badge>
          </div>

          <div className="mt-2.5 flex items-baseline justify-between gap-2 border-t border-(--line) pt-2">
            <span className="text-[11px] text-(--muted-ink)">Neraca Beras</span>
            <span
              className={cn(
                "text-sm font-bold tabular-nums",
                hoveredDetail.record.rice_balance_ton >= 0
                  ? "text-(--surplus-ink)"
                  : "text-(--defisit-ink)",
              )}
            >
              {hoveredDetail.record.rice_balance_ton > 0 ? "+" : ""}
              {formatTon(hoveredDetail.record.rice_balance_ton)}
            </span>
          </div>

          <p className="mt-1.5 text-[11px] leading-snug text-(--text)">
            {hoveredDetail.flowNote}
          </p>
          <p className="mt-1 text-[10px] font-medium text-(--primary)">Klik untuk membuka detail →</p>
        </div>
      ) : null}

      {/* LAYER KONTEN MINIMALIS: Fokus utama pada peta 3D di tengah layar */}
      <div
        className="pointer-events-none relative z-30 mx-auto flex h-full w-full max-w-7xl flex-col justify-between gap-4 px-4 pt-20 pb-8 sm:px-6 sm:pt-20 sm:pb-10 lg:px-8 lg:pb-12"
        data-stack-inner=""
      >
        {/* Atas-tengah: Badge SDG 2 + Judul RiceGuard + Deskripsi 1 kalimat polos tanpa kotak */}
        <div className="flex flex-col items-center text-center">
          <div
            className="pointer-events-auto inline-flex max-w-full items-center gap-1.5 rounded-full border border-(--line-strong) bg-(--bg) px-3 py-1 text-[11px] font-semibold text-(--primary-deep) shadow-xs dark:border-(--hud-border) dark:bg-(--hud-bg) dark:text-foreground"
            style={{ backdropFilter: "var(--hud-backdrop)" }}
          >
            <Sprout aria-hidden="true" className="size-3 shrink-0 text-(--primary)" />
            <span className="min-w-0 [overflow-wrap:anywhere]">{sdg2Title}</span>
          </div>

          <h1 className="mt-2 font-sans text-[clamp(2.85rem,7.2vw,5.25rem)] leading-[0.95] font-extrabold tracking-[-0.04em] text-(--primary-deep) dark:text-foreground">
            {title}
          </h1>

          <p className="mt-2.5 max-w-[56ch] text-sm leading-relaxed font-medium text-(--text) sm:text-[15px]">
            {oneLineSubtitle}
          </p>
        </div>

        {/* MOBILE ONLY (<768px): Kanvas peta 3D duduk lapang di tengah tanpa tertutup kotak */}
        {isMobile ? (
          <div className="pointer-events-auto relative h-[46svh] min-h-[290px] w-full md:hidden">
            <div
              aria-hidden={!useStaticFallback}
              className={cn(
                "absolute inset-0 flex items-center justify-center transition-opacity duration-400",
                !useStaticFallback && sceneReady ? "pointer-events-none opacity-0" : "opacity-100",
              )}
            >
              <StaticFlowMapSvg
                flows={flows}
                geoData={geoData}
                interactive={useStaticFallback}
                maxFlows={6}
                onSelectProvince={onSelectProvince}
                provincesByCode={provincesByCode}
                showFlows={useStaticFallback}
              />
            </div>

            {!useStaticFallback ? (
              <div
                aria-hidden="true"
                className={cn(
                  "absolute inset-0 transition-opacity duration-400",
                  sceneReady ? "opacity-100" : "opacity-0",
                )}
              >
                {shouldLoadScene && canRender3D && geoData ? (
                  <Suspense fallback={null}>
                    <FlowMapScene
                      flows={flows}
                      geoData={geoData}
                      isDark={isDark}
                      isMobile={true}
                      onLowFps={handleLowFps}
                      onReady={handleSceneReady}
                      onSelectProvince={onSelectProvince}
                      provinces={provinces}
                      provincesByCode={provincesByCode}
                    />
                  </Suspense>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Bawah Minimalis: 2 CTA pill bersih + keterangan kecil status & batasan di 1 baris */}
        <div className="flex flex-col items-center gap-3.5">
          <div className="pointer-events-auto flex w-full flex-col items-stretch justify-center gap-2.5 sm:w-auto sm:flex-row sm:items-center sm:gap-3">
            <Button
              asChild
              className="h-11 rounded-full bg-(--primary) px-6 text-sm font-semibold text-white shadow-(--hud-shadow) hover:bg-(--primary-deep)"
              size="lg"
            >
              <Link to={dashboardTo}>
                <span>Buka Dashboard</span>
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </Button>

            <Button
              asChild
              className="h-11 rounded-full border-(--line-strong) bg-(--bg) px-6 text-sm font-semibold text-(--ink) shadow-xs hover:bg-(--bg-muted)"
              size="lg"
              variant="outline"
            >
              <Link to={mapTo}>
                <MapIcon aria-hidden="true" className="size-4 text-(--primary)" />
                <span>Lihat Peta Beras</span>
              </Link>
            </Button>
          </div>

          {/* Keterangan kecil surplus/seimbang/defisit + info aliran & batasan dalam 1 baris tipis elegan */}
          <div className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-(--line) pt-2.5 text-[11px] text-(--muted-ink) sm:text-xs">
            <div className="pointer-events-auto flex flex-wrap items-center gap-x-3 gap-y-1 font-medium text-(--ink) tabular-nums">
              <span className="inline-flex items-center gap-1">
                <span
                  aria-hidden="true"
                  className="size-2 rounded-full"
                  style={{ backgroundColor: "var(--surplus)" }}
                />
                <ArrowUpRight aria-hidden="true" className="size-3 text-(--surplus-ink)" />
                <span>Surplus {formatAngka(statusCounts.surplus)}</span>
              </span>
              <span aria-hidden="true" className="text-(--line-strong)">
                ·
              </span>
              <span className="inline-flex items-center gap-1">
                <span
                  aria-hidden="true"
                  className="size-2 rounded-full"
                  style={{ backgroundColor: "var(--seimbang)" }}
                />
                <Minus aria-hidden="true" className="size-3 text-(--seimbang-ink)" />
                <span>Seimbang {formatAngka(statusCounts.balanced)}</span>
              </span>
              <span aria-hidden="true" className="text-(--line-strong)">
                ·
              </span>
              <span className="inline-flex items-center gap-1">
                <span
                  aria-hidden="true"
                  className="size-2 rounded-full"
                  style={{ backgroundColor: "var(--defisit)" }}
                />
                <ArrowDownRight aria-hidden="true" className="size-3 text-(--defisit-ink)" />
                <span>Defisit {formatAngka(statusCounts.defisit)}</span>
              </span>
              <span className="hidden text-(--muted-ink) lg:inline">
                — BPS &amp; Bapanas {activeYear}
              </span>
            </div>

            <p className="text-[11px] text-(--muted-ink) tabular-nums">
              Top {topFlowLimit} aliran potensial · Klik provinsi untuk detail · Bukan rencana
              logistik (jarak garis lurus)
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
