import { ArrowRight, Compass, ExternalLink, Ruler } from "lucide-react"
import { Link } from "react-router-dom"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import type { ProvinceRecord } from "@/features/map/mapData"
import { formatKm, formatPersen, formatTon } from "@/lib/format"

export interface FlowDetailItem {
  urutan: number
  dari_kode: string
  dari: string
  ke_kode: string
  ke: string
  ton: number
  jarak_km: number
  persen_kebutuhan_penerima?: number | null
  satu_pulau: boolean
  explanation?: string | null
}

export interface FlowDetailSheetProps {
  flow: FlowDetailItem | null
  onClose: () => void
  tahun: number
  tahunParam?: number
  provincesByCode: Map<string, ProvinceRecord>
  description: string
  actionLabel?: string
  onAction?: (flow: FlowDetailItem, receiverProvince?: ProvinceRecord) => void
}

/**
 * Panel detail geser untuk alur alokasi terpilih pada Peta Distribusi dan Eksplorasi Rekomendasi.
 */
export function FlowDetailSheet({
  flow,
  onClose,
  tahun,
  tahunParam,
  provincesByCode,
  description,
  actionLabel,
  onAction,
}: FlowDetailSheetProps) {
  const tahunSuffix = tahunParam ? `?tahun=${tahunParam}` : ""
  const senderProvince = flow ? provincesByCode.get(flow.dari_kode) : undefined
  const receiverProvince = flow ? provincesByCode.get(flow.ke_kode) : undefined

  return (
    <Sheet
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      open={Boolean(flow)}
    >
      <SheetContent
        className="flex flex-col gap-0 overflow-y-auto p-0 sm:max-w-md"
        side="right"
      >
        {flow ? (
          <>
            <SheetHeader className="border-b p-5 pr-12">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="rounded-full tabular-nums" variant="secondary">
                  Alur #{flow.urutan}
                </Badge>
                <Badge variant={flow.satu_pulau ? "secondary" : "outline"}>
                  {flow.satu_pulau ? "Satu pulau" : "Lintas pulau"}
                </Badge>
              </div>
              <SheetTitle className="mt-1 flex flex-wrap items-center gap-1.5 font-display text-lg font-bold [overflow-wrap:anywhere]">
                <span className="min-w-0 [overflow-wrap:anywhere]">{flow.dari}</span>
                <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-primary" />
                <span className="min-w-0 [overflow-wrap:anywhere]">{flow.ke}</span>
              </SheetTitle>
              <SheetDescription>{description.replace("{tahun}", String(tahun))}</SheetDescription>
            </SheetHeader>

            <div className="flex-1 space-y-4 p-5">
              <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                <div className="min-w-0 rounded-xl bg-status-surplus/10 p-3">
                  <div className="text-[11px] font-semibold text-status-surplus-fg">
                    Pemasok (Surplus)
                  </div>
                  <div className="mt-1 text-sm font-bold text-foreground [overflow-wrap:anywhere]">
                    {flow.dari}
                  </div>
                  <div className="mt-0.5 text-[11px] text-muted-foreground [overflow-wrap:anywhere]">
                    <span className="font-mono">BPS {flow.dari_kode}</span>
                    {senderProvince ? ` · ${senderProvince.pulau}` : ""}
                  </div>
                </div>

                <div className="min-w-0 rounded-xl bg-status-defisit/10 p-3">
                  <div className="text-[11px] font-semibold text-status-defisit-fg">
                    Penerima (Defisit)
                  </div>
                  <div className="mt-1 text-sm font-bold text-foreground [overflow-wrap:anywhere]">
                    {flow.ke}
                  </div>
                  <div className="mt-0.5 text-[11px] text-muted-foreground [overflow-wrap:anywhere]">
                    <span className="font-mono">BPS {flow.ke_kode}</span>
                    {receiverProvince ? ` · ${receiverProvince.pulau}` : ""}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 border-t pt-4 text-xs sm:grid-cols-2">
                <div className="min-w-0">
                  <div className="text-muted-foreground">Volume Alokasi</div>
                  <div className="mt-1 text-base font-bold text-foreground [overflow-wrap:anywhere] tabular-nums">
                    {formatTon(flow.ton, 2)}
                  </div>
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Ruler aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
                    <span>Jarak Garis Lurus</span>
                  </div>
                  <div className="mt-1 text-base font-bold text-foreground [overflow-wrap:anywhere] tabular-nums">
                    {formatKm(flow.jarak_km, 1)}
                  </div>
                </div>

                <div className="space-y-2 border-t pt-3 sm:col-span-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-muted-foreground">Kontribusi Kebutuhan Penerima</span>
                    <span className="font-semibold text-foreground tabular-nums">
                      {formatPersen(flow.persen_kebutuhan_penerima, 2)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-muted-foreground">Klasifikasi Koneksi</span>
                    <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                      <Compass aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
                      {flow.satu_pulau
                        ? "Satu pulau (klaster sama)"
                        : "Lintas pulau (antar-pulau)"}
                    </span>
                  </div>
                </div>
              </div>

              {flow.explanation ? (
                <div className="space-y-1 rounded-xl bg-muted/45 p-3">
                  <div className="text-xs font-semibold text-foreground">Penjelasan Alokasi</div>
                  <p className="text-xs leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">
                    {flow.explanation}
                  </p>
                </div>
              ) : null}

              {actionLabel && onAction ? (
                <Button
                  className="h-auto min-h-9 w-full py-2 text-center whitespace-normal [overflow-wrap:anywhere]"
                  onClick={() => onAction(flow, receiverProvince)}
                  type="button"
                  variant="secondary"
                >
                  {actionLabel}
                </Button>
              ) : null}
            </div>

            <SheetFooter className="border-t p-4">
              <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-2">
                <Button asChild className="min-w-0" size="sm" variant="outline">
                  <Link
                    title={`Analisis ${flow.dari}`}
                    to={`/analisis/${flow.dari_kode}${tahunSuffix}`}
                  >
                    <span className="min-w-0 truncate">Analisis {flow.dari}</span>
                    <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
                  </Link>
                </Button>
                <Button asChild className="min-w-0" size="sm" variant="default">
                  <Link
                    title={`Analisis ${flow.ke}`}
                    to={`/analisis/${flow.ke_kode}${tahunSuffix}`}
                  >
                    <span className="min-w-0 truncate">Analisis {flow.ke}</span>
                    <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
                  </Link>
                </Button>
              </div>
            </SheetFooter>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  )
}
