import { useMemo } from "react"
import { AlertCircle, Anchor, Compass, MapPin } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import type {
  RecommendationItem,
  RecommendationSummary,
} from "@/features/distribution/distributionData"
import { formatAngka, formatKm, formatPersen, formatTon } from "@/lib/format"
import { cn } from "@/lib/utils"

function clampPct(nilai: number): number {
  if (!Number.isFinite(nilai)) return 0
  return Math.min(100, Math.max(0, nilai))
}

export interface ConnectivityPanelProps {
  items: RecommendationItem[]
  summary?: RecommendationSummary
  isLoading: boolean
  error?: unknown
  onRetry: () => void
  floating?: boolean
}

export function ConnectivityPanel({
  items,
  summary,
  isLoading,
  error,
  onRetry,
  floating = false,
}: ConnectivityPanelProps) {
  const stats = useMemo(() => {
    let satuCount = 0
    let satuTon = 0
    let lintasCount = 0
    let lintasTon = 0

    for (const item of items) {
      const ton = Number.isFinite(item.ton) ? Math.max(0, item.ton) : 0
      if (item.satu_pulau) {
        satuCount += 1
        satuTon += ton
      } else {
        lintasCount += 1
        lintasTon += ton
      }
    }

    const totalCount = items.length
    const totalTon = satuTon + lintasTon
    const satuTonShare = clampPct(totalTon > 0 ? (satuTon / totalTon) * 100 : 0)
    const lintasTonShare = clampPct(totalTon > 0 ? (lintasTon / totalTon) * 100 : 0)
    const satuCountShare = clampPct(totalCount > 0 ? (satuCount / totalCount) * 100 : 0)
    const lintasCountShare = clampPct(totalCount > 0 ? (lintasCount / totalCount) * 100 : 0)

    const lintasPreview = items
      .filter((item) => !item.satu_pulau)
      .slice()
      .sort((a, b) => (Number.isFinite(b.ton) ? b.ton : 0) - (Number.isFinite(a.ton) ? a.ton : 0))
      .slice(0, 4)

    return {
      satuCount,
      satuTon,
      satuTonShare,
      satuCountShare,
      lintasCount,
      lintasTon,
      lintasTonShare,
      lintasCountShare,
      totalCount,
      totalTon,
      lintasPreview,
    }
  }, [items])

  const dividerBorder = floating ? "border-(--hud-border)" : "border-border"
  const dividerDivide = floating ? "divide-(--hud-border)" : "divide-border"

  return (
    <div
      className={cn(
        "flex flex-col gap-4 text-card-foreground",
        floating
          ? "rounded-2xl border border-(--hud-border) bg-(--hud-bg) p-4 shadow-(--hud-shadow) backdrop-blur-md"
          : "rounded-xl border bg-card p-5",
      )}
    >
      <div className="space-y-1">
        <h2 className="flex items-center gap-2 font-display text-sm font-bold tracking-tight text-foreground">
          <Compass aria-hidden="true" className="size-4 shrink-0 text-primary" />
          <span>Konektivitas Pulau</span>
        </h2>
        <p className="text-xs text-muted-foreground">
          Proporsi alur alokasi dalam klaster pulau sama vs lintas pulau.
        </p>
      </div>

      {error ? (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>Gagal memuat ringkasan konektivitas</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>
              {error instanceof Error
                ? error.message
                : "Terjadi kesalahan saat mengambil daftar rekomendasi."}
            </span>
            <Button onClick={onRetry} size="sm" type="button" variant="outline">
              Coba lagi
            </Button>
          </AlertDescription>
        </Alert>
      ) : isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-20 w-full rounded-xl" />
        </div>
      ) : stats.totalCount === 0 ? (
        <div className="rounded-xl bg-muted/45 p-3 text-xs text-muted-foreground">
          Belum ada pasangan rekomendasi distribusi untuk dianalisis konektivitasnya.
        </div>
      ) : (
        <>
          {/* Proporsi volume ton 100% bertumpuk */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs">
              <span className="font-medium text-foreground">Porsi Volume Alokasi</span>
              <span className="text-muted-foreground [overflow-wrap:anywhere] tabular-nums">
                {formatTon(stats.totalTon)}
              </span>
            </div>
            <div
              aria-label={`Satu pulau ${formatPersen(stats.satuTonShare, 1)}, Lintas pulau ${formatPersen(stats.lintasTonShare, 1)}`}
              className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted"
              role="img"
            >
              <div
                className="h-full bg-status-surplus transition-all"
                style={{ width: `${stats.satuTonShare}%` }}
              />
              <div
                className="h-full bg-status-balanced transition-all"
                style={{ width: `${stats.lintasTonShare}%` }}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] text-muted-foreground tabular-nums">
              <span>Satu pulau {formatPersen(stats.satuTonShare, 1)}</span>
              <span>Lintas pulau {formatPersen(stats.lintasTonShare, 1)}</span>
            </div>
          </div>

          {/* Ringkasan Satu Pulau & Lintas Pulau (tanpa nested bordered card) */}
          <div className={cn("grid grid-cols-1 gap-3 border-t pt-3 sm:grid-cols-2 lg:grid-cols-1", dividerBorder)}>
            <div className="min-w-0 rounded-xl bg-status-surplus/10 p-3">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-status-surplus-fg">
                  <MapPin aria-hidden="true" className="size-3.5 shrink-0" />
                  Satu Pulau
                </span>
                <Badge className="rounded-full text-[10px] tabular-nums" variant="secondary">
                  {formatAngka(stats.satuCount)} alur ({formatPersen(stats.satuCountShare, 1)})
                </Badge>
              </div>
              <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-1.5">
                <span className="text-[11px] text-muted-foreground">Total volume</span>
                <span className="text-sm font-bold text-foreground [overflow-wrap:anywhere] tabular-nums">
                  {formatTon(stats.satuTon)}
                </span>
              </div>
            </div>

            <div className="min-w-0 rounded-xl bg-status-balanced/14 p-3">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-status-balanced-fg">
                  <Anchor aria-hidden="true" className="size-3.5 shrink-0" />
                  Lintas Pulau
                </span>
                <Badge className="rounded-full text-[10px] tabular-nums" variant="outline">
                  {formatAngka(stats.lintasCount)} alur ({formatPersen(stats.lintasCountShare, 1)})
                </Badge>
              </div>
              <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-1.5">
                <span className="text-[11px] text-muted-foreground">Total volume</span>
                <span className="text-sm font-bold text-foreground [overflow-wrap:anywhere] tabular-nums">
                  {formatTon(stats.lintasTon)}
                </span>
              </div>
            </div>
          </div>

          {/* Alur Lintas Pulau Terbesar */}
          {stats.lintasPreview.length > 0 ? (
            <div className={cn("space-y-1.5 border-t pt-3", dividerBorder)}>
              <div className="text-xs font-semibold text-foreground">
                Alur Lintas Pulau Terbesar
              </div>
              <ul className={cn("divide-y text-xs", dividerDivide)}>
                {stats.lintasPreview.map((item, idx) => (
                  <li
                    className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 py-1.5"
                    key={`${item.urutan}-${idx}`}
                  >
                    <span
                      className="min-w-[120px] max-w-full flex-1 truncate font-medium text-foreground"
                      title={`${item.dari} → ${item.ke}`}
                    >
                      {item.dari} &rarr; {item.ke}
                    </span>
                    <span className="shrink-0 max-w-full text-[11px] text-muted-foreground [overflow-wrap:anywhere] tabular-nums">
                      {formatTon(item.ton)} &middot; {formatKm(item.jarak_km)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {summary?.rata_jarak_tertimbang_ton !== null &&
          summary?.rata_jarak_tertimbang_ton !== undefined ? (
            <div className={cn("border-t pt-3 text-xs text-muted-foreground", dividerBorder)}>
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span>Rata-rata jarak tertimbang</span>
                <strong className="font-semibold text-foreground tabular-nums">
                  {formatKm(summary.rata_jarak_tertimbang_ton)}
                </strong>
              </div>
              <p className="mt-1 text-[11px] leading-snug">
                Jarak dihitung sebagai jarak garis lurus antar pusat provinsi.
              </p>
            </div>
          ) : null}
        </>
      )}
    </div>
  )
}
