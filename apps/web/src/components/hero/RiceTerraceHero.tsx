import { lazy, Suspense, useCallback, useEffect, useState } from "react"
import { ArrowRight, Map as MapIcon, MoveHorizontal, Sprout } from "lucide-react"
import { Link } from "react-router-dom"

import { Button } from "@/components/ui/button"
import { useTema } from "@/hooks/useTema"
import { formatAngka } from "@/lib/format"
import { cn } from "@/lib/utils"

const TerraceScene = lazy(() =>
  import("@/components/hero/TerraceScene").then((m) => ({ default: m.TerraceScene })),
)

export interface TerraceSceneStats {
  calls: number
  triangles: number
}

export interface RiceTerraceHeroProps {
  title: string
  subtitle: string
  sdg2Title?: string
  dashboardTo: string
  mapTo: string
  provinceCount: number
  activeYear: number
}

interface NavigatorWithMemory extends Navigator {
  deviceMemory?: number
}

function detectStaticFallbackNeeded(): boolean {
  if (typeof window === "undefined") return true

  // 1. Preferensi aksesibilitas reduced-motion
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return true
  }

  // 2. Perangkat CPU / RAM rendah
  const nav = navigator as NavigatorWithMemory
  if (typeof nav.hardwareConcurrency === "number" && nav.hardwareConcurrency <= 2) {
    return true
  }
  if (typeof nav.deviceMemory === "number" && nav.deviceMemory <= 2) {
    return true
  }

  // 3. Cek ketersediaan WebGL
  try {
    const testCanvas = document.createElement("canvas")
    const gl = testCanvas.getContext("webgl2") ?? testCanvas.getContext("webgl")
    if (!gl) return true
  } catch {
    return true
  }

  return false
}

/** Siluet bukit & terasering CSS/SVG ringan sebagai lapisan awal sebelum WebGL siap. */
function SilhouetteBackdrop({ hidden }: { hidden: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-x-0 bottom-0 h-[62%] w-full transition-opacity duration-500",
        hidden ? "opacity-0" : "opacity-100",
      )}
      preserveAspectRatio="none"
      viewBox="0 0 1440 480"
    >
      <path
        d="M0 320 L210 175 L460 270 L740 155 L1035 255 L1270 165 L1440 285 L1440 480 L0 480 Z"
        style={{ fill: "color-mix(in oklch, var(--seq-3) 42%, var(--background))" }}
      />
      <path
        d="M0 355 Q360 285 720 335 T1440 315 L1440 480 L0 480 Z"
        style={{ fill: "color-mix(in oklch, var(--seq-4) 52%, var(--background))" }}
      />
      <path
        d="M0 405 Q410 345 820 390 T1440 370 L1440 480 L0 480 Z"
        style={{ fill: "color-mix(in oklch, var(--primary) 58%, var(--background))" }}
      />
    </svg>
  )
}

export function RiceTerraceHero({
  title,
  subtitle,
  sdg2Title = "SDG 2 — Tanpa Kelaparan",
  dashboardTo,
  mapTo,
  provinceCount,
  activeYear,
}: RiceTerraceHeroProps) {
  const { tema } = useTema()
  const isDark = tema === "gelap"

  const [useStaticFallback, setUseStaticFallback] = useState<boolean>(() =>
    detectStaticFallbackNeeded(),
  )
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 767px)").matches : false,
  )
  const [shouldLoadScene, setShouldLoadScene] = useState(false)
  const [sceneReady, setSceneReady] = useState(false)

  // Pantau perubahan viewport mobile (<768px) & preferensi reduced-motion secara reaktif
  useEffect(() => {
    const mobileMq = window.matchMedia("(max-width: 767px)")
    const motionMq = window.matchMedia("(prefers-reduced-motion: reduce)")

    const onMobileChange = (e: MediaQueryListEvent) => setIsMobile(e.matches)
    const onMotionChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        setUseStaticFallback(true)
        setSceneReady(false)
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

  // Lazy-load canvas 3D setelah browser idle agar LCP (HTML teks/CTA) tampil instan.
  useEffect(() => {
    if (useStaticFallback) return

    let cancelled = false
    const triggerLoad = () => {
      if (!cancelled) setShouldLoadScene(true)
    }

    if (typeof window !== "undefined" && "requestIdleCallback" in window) {
      const id = window.requestIdleCallback(triggerLoad, { timeout: 600 })
      return () => {
        cancelled = true
        window.cancelIdleCallback(id)
      }
    }

    const timer = globalThis.setTimeout(triggerLoad, 120)
    return () => {
      cancelled = true
      globalThis.clearTimeout(timer)
    }
  }, [useStaticFallback])

  const handleSceneReady = useCallback((_stats: TerraceSceneStats) => {
    setSceneReady(true)
  }, [])

  const handleLowFps = useCallback(() => {
    setUseStaticFallback(true)
    setSceneReady(false)
  }, [])

  const provinceCountText = formatAngka(provinceCount > 0 ? provinceCount : 38)

  return (
    <section
      aria-label="Pengantar RiceGuard"
      className="riceguard-hero-sky relative isolate -mt-[3.5rem] h-[100svh] min-h-[640px] w-full overflow-hidden border-b border-border/60 select-none"
      data-hero-mode={useStaticFallback ? "static-fallback" : "webgl-3d"}
    >
      {/* Layer 0: Fallback foto statis terasering (no-WebGL / reduced-motion / low-spec / FPS < 40) */}
      {useStaticFallback ? (
        <>
          <img
            alt="Hamparan sawah terasering hijau di Indonesia pada pagi hari"
            className="absolute inset-0 z-0 h-full w-full object-cover"
            fetchPriority="high"
            src="/images/hero-terasering.webp"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 z-10"
            style={{
              background: isDark
                ? "linear-gradient(180deg, oklch(0.14 0.03 160 / 0.80) 0%, oklch(0.15 0.03 190 / 0.58) 52%, oklch(0.14 0.025 155 / 0.84) 100%)"
                : "linear-gradient(180deg, oklch(0.18 0.04 150 / 0.62) 0%, oklch(0.18 0.04 150 / 0.34) 48%, oklch(0.16 0.04 150 / 0.72) 100%)",
            }}
          />
        </>
      ) : (
        /* Siluet bukit ringan selama 3D menunggu idle */
        <SilhouetteBackdrop hidden={sceneReady} />
      )}

      {/* Layer 1 (Desktop z-10 di belakang 3D; Mobile / mode statis z-30 di atas latar): Judul <h1> HTML asli */}
      <div
        className={cn(
          "pointer-events-none absolute inset-x-0 flex justify-center px-4 text-center",
          useStaticFallback
            ? "top-[7.75rem] z-30 md:top-[17%]"
            : "top-[7.5rem] z-30 md:top-[15.5%] md:z-10 lg:top-[14.5%]",
        )}
      >
        <h1
          className={cn(
            "font-hero text-[clamp(3.5rem,14vw,9.5rem)] leading-[0.88] font-extrabold tracking-[-0.04em] transition-colors duration-300",
            useStaticFallback
              ? "text-white drop-shadow-[0_6px_28px_rgba(0,0,0,0.45)]"
              : isDark
                ? "text-foreground/95"
                : "text-primary",
          )}
        >
          {title}
        </h1>
      </div>

      {/* Layer 2: Canvas WebGL 3D Terasering Low-Poly penuh hero (transparan, melapis di depan judul desktop) */}
      {!useStaticFallback ? (
        <div
          aria-hidden="true"
          className={cn(
            "absolute inset-0 z-20 transition-opacity duration-400 ease-out",
            sceneReady ? "opacity-100" : "opacity-0",
          )}
        >
          {shouldLoadScene ? (
            <Suspense fallback={null}>
              <TerraceScene
                isDark={isDark}
                isMobile={isMobile}
                onLowFps={handleLowFps}
                onReady={handleSceneReady}
              />
            </Suspense>
          ) : null}
        </div>
      ) : null}

      {/* Layer 3: Badge SDG 2, Subjudul, CTA, dan Chip HUD di atas scene (selaras max-w-7xl) */}
      <div className="pointer-events-none relative z-30 mx-auto flex h-full w-full max-w-7xl flex-col justify-between px-4 pt-20 pb-5 sm:px-6 sm:pt-24 sm:pb-7 lg:px-8">
        {/* Bagian atas: Badge SDG 2 */}
        <div className="flex flex-col items-center text-center">
          <div
            className="pointer-events-auto inline-flex max-w-full items-center gap-1.5 rounded-full border border-(--hud-border) bg-(--hud-bg) px-3.5 py-1.5 text-xs font-semibold text-foreground shadow-(--hud-shadow)"
            style={{ backdropFilter: "var(--hud-backdrop)" }}
          >
            <Sprout aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
            <span className="min-w-0 [overflow-wrap:anywhere]">{sdg2Title}</span>
          </div>
        </div>

        {/* Bagian bawah: Subjudul + CTA + 2 Chip HUD kaca */}
        <div className="flex flex-col items-center gap-4 sm:gap-5">
          <div className="flex w-full max-w-[560px] flex-col items-center gap-3.5 text-center sm:gap-4">
            <p
              className="pointer-events-auto rounded-2xl border border-(--hud-border) bg-(--hud-bg) px-4 py-2.5 text-sm leading-relaxed font-medium text-foreground shadow-(--hud-shadow) sm:px-5 sm:py-3 sm:text-[15px]"
              style={{ backdropFilter: "var(--hud-backdrop)" }}
            >
              {subtitle}
            </p>

            <div className="pointer-events-auto flex w-full flex-col items-stretch justify-center gap-2.5 sm:w-auto sm:flex-row sm:items-center sm:gap-3">
              <Button
                asChild
                className="h-11 rounded-full bg-accent-lime px-6 text-sm font-semibold text-accent-lime-foreground shadow-(--hud-shadow) hover:bg-accent-lime hover:brightness-95"
                size="lg"
              >
                <Link to={dashboardTo}>
                  <span>Buka Dashboard</span>
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </Button>

              <Button
                asChild
                className="h-11 rounded-full border-(--hud-border) bg-(--hud-bg) px-6 text-sm font-semibold text-foreground shadow-(--hud-shadow) hover:bg-card"
                size="lg"
                style={{ backdropFilter: "var(--hud-backdrop)" }}
                variant="outline"
              >
                <Link to={mapTo}>
                  <MapIcon aria-hidden="true" className="size-4 text-primary" />
                  <span>Lihat Peta Beras</span>
                </Link>
              </Button>
            </div>
          </div>

          {/* Dua chip HUD glass: kiri-bawah & kanan-bawah */}
          <div className="flex w-full flex-wrap items-end justify-between gap-2.5">
            <div
              className="pointer-events-auto inline-flex items-center gap-2.5 rounded-full border border-(--hud-border) bg-(--hud-bg) px-4 py-2 text-left shadow-(--hud-shadow)"
              style={{ backdropFilter: "var(--hud-backdrop)" }}
            >
              <span
                aria-hidden="true"
                className="size-2 shrink-0 rounded-full bg-status-surplus"
              />
              <div className="leading-tight">
                <p className="text-xs font-semibold text-foreground tabular-nums">
                  Indonesia · {provinceCountText} Provinsi
                </p>
                <p className="text-[11px] text-muted-foreground tabular-nums">
                  Data BPS &amp; Bapanas {activeYear}
                </p>
              </div>
            </div>

            {!useStaticFallback ? (
              <div
                className="riceguard-pointer-only pointer-events-auto hidden items-center gap-1.5 rounded-full border border-(--hud-border) bg-(--hud-bg) px-3.5 py-2 text-xs font-medium text-foreground shadow-(--hud-shadow) sm:inline-flex"
                style={{ backdropFilter: "var(--hud-backdrop)" }}
              >
                <MoveHorizontal aria-hidden="true" className="size-3.5 text-primary" />
                <span>Geser untuk menjelajah</span>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  )
}
