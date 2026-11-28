import { ArrowUpRight } from "lucide-react"
import { Link } from "react-router-dom"

import { Badge } from "@/components/ui/badge"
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
import type { SurplusProvinceItem } from "@/features/distribution/distributionData"
import { formatPersen, formatTon } from "@/lib/format"
import { cn } from "@/lib/utils"

function clampPct(nilai: number): number {
  if (!Number.isFinite(nilai)) return 0
  return Math.min(100, Math.max(0, nilai))
}

export interface SurplusTableProps {
  items: SurplusProvinceItem[]
  totalSurplusTon: number
  totalTerpakaiTon: number
  totalSisaTon: number
  tahunParam?: number
}

export function SurplusTable({
  items,
  totalSurplusTon,
  totalTerpakaiTon,
  totalSisaTon,
  tahunParam,
}: SurplusTableProps) {
  const tahunSuffix = tahunParam ? `?tahun=${tahunParam}` : ""
  const pager = usePaginasi(items, `${tahunParam ?? ""}-${items.length}-${items[0]?.kode_bps ?? ""}`)
  const totalSurplusPrefix =
    Number.isFinite(totalSurplusTon) && totalSurplusTon > 0 ? "+" : ""
  const footerUtilPct = clampPct(
    Number.isFinite(totalSurplusTon) &&
      totalSurplusTon > 0 &&
      Number.isFinite(totalTerpakaiTon)
      ? (totalTerpakaiTon / totalSurplusTon) * 100
      : 0,
  )

  return (
    <Card className="overflow-hidden shadow-none" density="flush">
      <CardHeader className="border-b px-4 sm:px-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 space-y-1">
            <CardTitle className="flex items-center gap-2 font-display text-base font-bold">
              <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-status-surplus-fg" />
              Provinsi Pemasok (Surplus)
            </CardTitle>
            <CardDescription>
              Urut neraca beras surplus terbesar. Menunjukkan porsi surplus terpakai dibanding sisa
              cadangan.
            </CardDescription>
          </div>
          <Badge
            className="rounded-full border-status-surplus/35 bg-status-surplus/12 text-status-surplus-fg tabular-nums"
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
              Tidak ada provinsi berstatus surplus pada versi dataset ini.
            </div>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <Table className="text-xs">
                <TableHeader className="bg-muted/45">
                  <TableRow>
                    <TableHead className="w-10 pl-4 sm:pl-5">#</TableHead>
                    <TableHead>Provinsi</TableHead>
                    <TableHead className="text-right">Neraca Beras (Surplus)</TableHead>
                    <TableHead className="text-right">Terpakai</TableHead>
                    <TableHead className="text-right">Sisa</TableHead>
                    <TableHead className="w-28 pr-4 text-right sm:pr-5">Utilisasi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pager.pageItems.map((row, idx) => {
                    const utilPct = clampPct(
                      Number.isFinite(row.rice_balance_ton) &&
                        row.rice_balance_ton > 0 &&
                        Number.isFinite(row.terpakai_ton)
                        ? (row.terpakai_ton / row.rice_balance_ton) * 100
                        : 0,
                    )
                    const fullyUsed = Number.isFinite(row.sisa_ton) && row.sisa_ton <= 0.01
                    const balancePrefix =
                      Number.isFinite(row.rice_balance_ton) && row.rice_balance_ton > 0 ? "+" : ""

                    return (
                      <TableRow className="transition-colors hover:bg-accent/45" key={row.kode_bps}>
                        <TableCell className="pl-4 text-muted-foreground tabular-nums sm:pl-5">
                          {pager.offset + idx + 1}
                        </TableCell>
                        <TableCell>
                          <Link
                            className="group inline-flex min-w-0 max-w-[220px] flex-col hover:underline"
                            title={`${row.provinsi} (${row.pulau})`}
                            to={`/analisis/${row.kode_bps}${tahunSuffix}`}
                          >
                            <span
                              className="line-clamp-2 min-w-0 max-w-[220px] whitespace-normal font-semibold text-foreground [overflow-wrap:anywhere] group-hover:text-primary"
                              title={row.provinsi}
                            >
                              {row.provinsi}
                            </span>
                            <span
                              className="line-clamp-2 min-w-0 max-w-[220px] whitespace-normal text-[11px] text-muted-foreground [overflow-wrap:anywhere]"
                              title={row.pulau}
                            >
                              {row.pulau} &middot;{" "}
                              <span className="font-mono">BPS {row.kode_bps}</span>
                            </span>
                          </Link>
                        </TableCell>
                        <TableCell className="text-right font-semibold text-status-surplus-fg tabular-nums">
                          {balancePrefix}
                          {formatTon(row.rice_balance_ton)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatTon(row.terpakai_ton)}
                        </TableCell>
                        <TableCell
                          className={cn(
                            "text-right tabular-nums",
                            fullyUsed ? "text-muted-foreground" : "font-medium text-foreground",
                          )}
                        >
                          {formatTon(row.sisa_ton)}
                        </TableCell>
                        <TableCell className="pr-4 sm:pr-5">
                          <div className="flex flex-col items-end gap-1">
                            <span className="text-[11px] font-medium tabular-nums">
                              {formatPersen(utilPct, 1)}
                            </span>
                            <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted">
                              <div
                                className={cn(
                                  "h-full rounded-full transition-all",
                                  utilPct >= 99.5
                                    ? "bg-status-surplus"
                                    : utilPct > 0
                                      ? "bg-primary"
                                      : "bg-muted-foreground/30",
                                )}
                                style={{ width: `${utilPct}%` }}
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
                      Total {items.length} Provinsi Surplus
                    </TableCell>
                    <TableCell className="text-right font-semibold text-status-surplus-fg tabular-nums">
                      {totalSurplusPrefix}
                      {formatTon(totalSurplusTon)}
                    </TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">
                      {formatTon(totalTerpakaiTon)}
                    </TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">
                      {formatTon(totalSisaTon)}
                    </TableCell>
                    <TableCell className="pr-4 text-right font-semibold tabular-nums sm:pr-5">
                      {formatPersen(footerUtilPct, 1)}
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
