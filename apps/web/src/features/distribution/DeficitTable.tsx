import { AlertTriangle, ArrowDownRight, ExternalLink, Ruler } from "lucide-react"
import { Link } from "react-router-dom"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { TablePager, usePaginasi } from "@/components/ui/table-pager"
import type { DeficitProvinceItem } from "@/features/distribution/distributionData"
import { formatPersen, formatTon } from "@/lib/format"
import { cn } from "@/lib/utils"

function clampPct(nilai: number): number {
  if (!Number.isFinite(nilai)) return 0
  return Math.min(100, Math.max(0, nilai))
}

export interface DeficitTableProps {
  items: DeficitProvinceItem[]
  selectedDeficitCode: string
  onSelectDeficit: (kodeBps: string) => void
  onInspectSuppliers?: (kodeBps: string) => void
  totalDefisitTon: number
  totalTerpenuhiTon: number
  persenDefisitTertutup: number
  tahunParam?: number
}

export function DeficitTable({
  items,
  selectedDeficitCode,
  onSelectDeficit,
  onInspectSuppliers,
  totalDefisitTon,
  totalTerpenuhiTon,
  persenDefisitTertutup,
  tahunParam,
}: DeficitTableProps) {
  const tahunSuffix = tahunParam ? `?tahun=${tahunParam}` : ""
  const pager = usePaginasi(items, `${tahunParam ?? ""}-${items.length}-${items[0]?.kode_bps ?? ""}`)

  return (
    <Card className="overflow-hidden shadow-none" density="flush">
      <CardHeader className="border-b px-4 sm:px-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 space-y-1">
            <CardTitle className="flex items-center gap-2 font-display text-base font-bold">
              <ArrowDownRight aria-hidden="true" className="size-4 shrink-0 text-status-defisit-fg" />
              Provinsi Penerima (Defisit)
            </CardTitle>
            <CardDescription>
              Urut prioritas defisit terdalam. Pilih baris untuk menyorot di peta dan memeriksa
              kandidat pemasok pada matriks jarak garis lurus.
            </CardDescription>
          </div>
          <Badge
            className="rounded-full border-status-defisit/35 bg-status-defisit/12 text-status-defisit-fg tabular-nums"
            variant="outline"
          >
            {items.length} provinsi
          </Badge>
        </div>
      </CardHeader>

      <CardContent>
        {items.length === 0 ? (
          <div className="p-4 sm:p-5">
            <div className="rounded-xl bg-muted/45 p-4 text-xs text-muted-foreground">
              Tidak ada provinsi berstatus defisit pada versi dataset ini.
            </div>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <Table className="text-xs">
                <TableHeader className="bg-muted/45">
                  <TableRow>
                    <TableHead className="w-16 pl-4 sm:pl-5">Prioritas</TableHead>
                    <TableHead>Provinsi</TableHead>
                    <TableHead className="text-right">Defisit</TableHead>
                    <TableHead className="text-right">Rasio Swasembada</TableHead>
                    <TableHead className="pr-4 text-right sm:pr-5">Terpenuhi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pager.pageItems.map((row) => {
                    const isSelected = row.kode_bps === selectedDeficitCode
                    const rasioValid = Number.isFinite(row.rasio_swasembada)
                    const rasioPct = rasioValid ? row.rasio_swasembada * 100 : null
                    const isUltraLow = rasioValid && row.rasio_swasembada < 0.05
                    const isLow = rasioValid && row.rasio_swasembada < 0.3
                    const fillPct = clampPct(row.persen_terpenuhi)

                    return (
                      <TableRow
                        aria-selected={isSelected}
                        className={cn(
                          "cursor-pointer transition-colors hover:bg-accent/45",
                          isSelected && "bg-primary/8 hover:bg-primary/12",
                        )}
                        data-state={isSelected ? "selected" : undefined}
                        key={row.kode_bps}
                        onClick={() => onSelectDeficit(row.kode_bps)}
                        onKeyDown={(e) => {
                          if (e.target !== e.currentTarget) return
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault()
                            onSelectDeficit(row.kode_bps)
                          }
                        }}
                        tabIndex={0}
                      >
                        <TableCell className="pl-4 tabular-nums sm:pl-5">
                          <span
                            className={cn(
                              "inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-[11px] font-bold",
                              isSelected
                                ? "bg-accent-lime text-accent-lime-foreground"
                                : "bg-secondary text-foreground",
                            )}
                          >
                            {row.prioritas}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 max-w-[220px]">
                              <div className="flex flex-wrap items-center gap-1.5 font-semibold text-foreground">
                                <span
                                  className="line-clamp-2 min-w-0 max-w-[220px] whitespace-normal [overflow-wrap:anywhere]"
                                  title={row.provinsi}
                                >
                                  {row.provinsi}
                                </span>
                                {isSelected ? (
                                  <Badge
                                    className="rounded-full bg-accent-lime px-2 py-0 text-[10px] font-semibold text-accent-lime-foreground"
                                    variant="secondary"
                                  >
                                    Dipilih
                                  </Badge>
                                ) : null}
                              </div>
                              <div
                                className="line-clamp-2 min-w-0 max-w-[220px] whitespace-normal text-[11px] text-muted-foreground [overflow-wrap:anywhere]"
                                title={row.pulau}
                              >
                                {row.pulau} &middot;{" "}
                                <span className="font-mono">BPS {row.kode_bps}</span>
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              {onInspectSuppliers ? (
                                <Button
                                  aria-label={`Lihat kandidat pemasok untuk ${row.provinsi}`}
                                  className="rounded-full text-xs"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    onSelectDeficit(row.kode_bps)
                                    onInspectSuppliers(row.kode_bps)
                                  }}
                                  size="sm"
                                  title={`Periksa matriks pemasok ${row.provinsi}`}
                                  type="button"
                                  variant="ghost"
                                >
                                  <Ruler aria-hidden="true" className="size-3.5" />
                                  <span className="hidden sm:inline">Pemasok</span>
                                </Button>
                              ) : null}
                              <Button
                                asChild
                                className="rounded-md text-muted-foreground hover:text-foreground"
                                size="icon-sm"
                                variant="ghost"
                              >
                                <Link
                                  aria-label={`Buka analisis lengkap ${row.provinsi}`}
                                  onClick={(e) => e.stopPropagation()}
                                  title={`Buka analisis ${row.provinsi}`}
                                  to={`/analisis/${row.kode_bps}${tahunSuffix}`}
                                >
                                  <ExternalLink aria-hidden="true" className="size-4" />
                                </Link>
                              </Button>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-semibold text-status-defisit-fg tabular-nums">
                          {formatTon(row.defisit_ton)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {isUltraLow ? (
                            <Badge
                              className="ml-auto gap-1 border-status-defisit/45 bg-status-defisit/12 px-1.5 py-0.5 text-[11px] font-semibold text-status-defisit-fg"
                              variant="outline"
                            >
                              <AlertTriangle aria-hidden="true" className="size-3" />
                              {formatPersen(rasioPct, 1)}
                            </Badge>
                          ) : (
                            <span
                              className={cn(
                                "font-medium",
                                isLow ? "text-status-defisit-fg" : "text-foreground",
                              )}
                            >
                              {formatPersen(rasioPct, 1)}
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="pr-4 sm:pr-5">
                          <div className="flex flex-col items-end gap-1">
                            <div className="flex items-baseline gap-1.5 tabular-nums">
                              <span className="font-medium text-foreground">
                                {formatTon(row.terpenuhi_ton)}
                              </span>
                              <span className="text-[11px] text-muted-foreground">
                                ({formatPersen(row.persen_terpenuhi, 1)})
                              </span>
                            </div>
                            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-muted">
                              <div
                                className="h-full rounded-full bg-status-surplus transition-all"
                                style={{ width: `${fillPct}%` }}
                              />
                            </div>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
                <TableFooter>
                  <TableRow>
                    <TableCell className="pl-4 font-semibold sm:pl-5" colSpan={2}>
                      Total {items.length} Provinsi Defisit
                    </TableCell>
                    <TableCell className="text-right font-semibold text-status-defisit-fg tabular-nums">
                      {formatTon(totalDefisitTon)}
                    </TableCell>
                    <TableCell className="text-right text-[11px] text-muted-foreground">
                      &lt; 5% sangat rendah
                    </TableCell>
                    <TableCell className="pr-4 text-right font-semibold tabular-nums sm:pr-5">
                      {formatTon(totalTerpenuhiTon)} ({formatPersen(persenDefisitTertutup, 1)})
                    </TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
            </div>
            <TablePager {...pager} onPageChange={pager.setPage} />
          </>
        )}
      </CardContent>
    </Card>
  )
}
