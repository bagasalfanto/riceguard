import { useMemo, useState } from "react"
import { ArrowDownRight, ArrowUpRight, ChevronDown, ChevronUp, Info, Minus } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import type { MapLayerResponse } from "@/features/map/mapData"
import { tampilanStatus, type StatusProvinsi } from "@/lib/status"
import { cn } from "@/lib/utils"

function StatusPatternIcon({ status }: { status?: StatusProvinsi }) {
  if (status === "surplus") {
    return <ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0 text-status-surplus-fg" />
  }
  if (status === "balanced") {
    return <Minus aria-hidden="true" className="size-3.5 shrink-0 text-status-balanced-fg" />
  }
  return <ArrowDownRight aria-hidden="true" className="size-3.5 shrink-0 text-status-defisit-fg" />
}

function swatchPatternClass(pola?: "solid" | "garis" | "titik"): string {
  if (pola === "garis") return "riceguard-pattern-garis"
  if (pola === "titik") return "riceguard-pattern-titik"
  return "riceguard-pattern-solid"
}

export function MapLegend({
  layerData,
  inline = false,
  className,
}: {
  layerData?: MapLayerResponse
  inline?: boolean
  className?: string
}) {
  const [collapsed, setCollapsed] = useState(false)

  const statusCounts = useMemo(() => {
    const counts: Record<StatusProvinsi, number> = { surplus: 0, balanced: 0, defisit: 0 }
    if (!layerData || layerData.layer !== "status") return counts
    for (const val of Object.values(layerData.values)) {
      if (val === "surplus" || val === "balanced" || val === "defisit") {
        counts[val] += 1
      }
    }
    return counts
  }, [layerData])

  const zonaCounts = useMemo(() => {
    const counts: Record<"I" | "II" | "III", number> = { I: 0, II: 0, III: 0 }
    if (!layerData || layerData.layer !== "zona_het") return counts
    for (const val of Object.values(layerData.values)) {
      if (val === "I" || val === "II" || val === "III") {
        counts[val] += 1
      }
    }
    return counts
  }, [layerData])

  if (!layerData || layerData.classes.length === 0) return null

  const title =
    layerData.layer === "status"
      ? "Legenda Status Neraca"
      : layerData.layer === "zona_het"
        ? "Legenda Zona HET"
        : layerData.layer === "produksi"
          ? "Legenda Produksi (Kuantil)"
          : "Legenda Kebutuhan (Kuantil)"

  return (
    <div
      className={cn(
        "pointer-events-auto w-64 max-w-[calc(100%-3rem)] overflow-hidden rounded-2xl border border-(--hud-border) bg-(--hud-bg) text-card-foreground shadow-(--hud-shadow) backdrop-blur-md",
        !inline && "absolute bottom-3 left-3 z-[450] max-w-[calc(100%-5rem)]",
        className,
      )}
    >
      <button
        aria-expanded={!collapsed}
        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs font-semibold transition-colors hover:bg-accent/60"
        onClick={() => setCollapsed((c) => !c)}
        type="button"
      >
        <span className="flex min-w-0 items-center gap-2">
          <Info aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
          <span className="min-w-0 truncate" title={title}>
            {title}
          </span>
        </span>
        {collapsed ? (
          <ChevronUp aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
        ) : (
          <ChevronDown aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
        )}
      </button>

      {!collapsed ? (
        <div className="max-h-52 space-y-2 overflow-y-auto border-t border-(--hud-border) p-3 text-xs">
          {layerData.classes.map((cls, idx) => {
            const statusKey =
              cls.key === "surplus" || cls.key === "balanced" || cls.key === "defisit"
                ? cls.key
                : undefined
            const statusLabel =
              layerData.layer === "status" && statusKey
                ? tampilanStatus(statusKey).label
                : cls.label

            return (
              <div
                className="flex items-center justify-between gap-2"
                key={`${cls.color_token}-${cls.label}-${idx}`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "size-3.5 shrink-0 rounded-xs border border-border/80",
                      swatchPatternClass(cls.pola),
                    )}
                    style={{ backgroundColor: `var(${cls.color_token})` }}
                  />
                  {layerData.layer === "status" ? (
                    <span className="flex min-w-0 items-center gap-1 font-medium" title={cls.label}>
                      <StatusPatternIcon status={statusKey} />
                      <span className="truncate">{statusLabel}</span>
                    </span>
                  ) : layerData.layer === "zona_het" ? (
                    <span className="min-w-0 truncate font-medium tabular-nums" title={cls.label}>
                      {cls.label}
                    </span>
                  ) : (
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span className="inline-flex size-4 shrink-0 items-center justify-center rounded bg-secondary text-[10px] font-semibold tabular-nums">
                        {idx + 1}
                      </span>
                      <span className="truncate tabular-nums" title={cls.label}>
                        {cls.label}
                      </span>
                    </span>
                  )}
                </div>

                {layerData.layer === "status" && statusKey ? (
                  <Badge
                    className="shrink-0 px-1.5 py-0 text-[10px] tabular-nums"
                    variant="secondary"
                  >
                    {statusCounts[statusKey]}
                  </Badge>
                ) : layerData.layer === "zona_het" &&
                  (cls.key === "I" || cls.key === "II" || cls.key === "III") ? (
                  <Badge
                    className="shrink-0 px-1.5 py-0 text-[10px] tabular-nums"
                    variant="secondary"
                  >
                    {zonaCounts[cls.key]}
                  </Badge>
                ) : null}
              </div>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}
