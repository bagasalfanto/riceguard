import { useMemo } from "react"
import { AlertCircle, CheckCircle2, ExternalLink, Grid3X3, ListOrdered, Ruler } from "lucide-react"
import { Link } from "react-router-dom"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { TablePager, usePaginasi } from "@/components/ui/table-pager"
import {
  useDistanceMatrix,
  useDistributionSuppliers,
  type DeficitProvinceItem,
  type RecommendationItem,
  type SurplusProvinceItem,
} from "@/features/distribution/distributionData"
import { formatAngka, formatKm, formatTon } from "@/lib/format"
import { cn } from "@/lib/utils"

const MAX_MATRIX_SIZE = 40

export interface DistanceMatrixProps {
  defisitList: DeficitProvinceItem[]
  surplusList: SurplusProvinceItem[]
  selectedDeficitCode: string
  onSelectDeficit: (kodeBps: string) => void
  recommendations: RecommendationItem[]
  tahun?: number
}

function heatCellStyle(km: number, minKm: number, maxKm: number): React.CSSProperties {
  if (!Number.isFinite(km) || maxKm <= minKm) return {}
  const ratio = Math.min(1, Math.max(0, (km - minKm) / (maxKm - minKm)))
  if (ratio < 0.35) {
    const strength = Math.round((1 - ratio / 0.35) * 26 + 8)
    return {
      backgroundColor: `color-mix(in oklch, var(--status-surplus) ${strength}%, transparent)`,
    }
  }
  if (ratio < 0.7) {
    const strength = Math.round(((ratio - 0.35) / 0.35) * 18 + 6)
    return {
      backgroundColor: `color-mix(in oklch, var(--status-balanced) ${strength}%, transparent)`,
    }
  }
  const strength = Math.round(((ratio - 0.7) / 0.3) * 20 + 10)
  return {
    backgroundColor: `color-mix(in oklch, var(--status-defisit) ${strength}%, transparent)`,
  }
}

export function DistanceMatrix({
  defisitList,
  surplusList,
  selectedDeficitCode,
  onSelectDeficit,
  recommendations,
  tahun,
}: DistanceMatrixProps) {
  const tahunSuffix = tahun ? `?tahun=${tahun}` : ""

  const suppliersQuery = useDistributionSuppliers(selectedDeficitCode, tahun)
  const matrixQuery = useDistanceMatrix(tahun)

  const supplierItems = suppliersQuery.data?.items ?? []
  const supplierPager = usePaginasi(
    supplierItems,
    `${selectedDeficitCode}-${tahun ?? ""}-${supplierItems.length}`,
  )

  const deficitByCode = useMemo(() => {
    const map = new Map<string, DeficitProvinceItem>()
    for (const item of defisitList) map.set(item.kode_bps, item)
    return map
  }, [defisitList])

  const surplusByCode = useMemo(() => {
    const map = new Map<string, SurplusProvinceItem>()
    for (const item of surplusList) map.set(item.kode_bps, item)
    return map
  }, [surplusList])

  const recommendedPairs = useMemo(() => {
    const set = new Set<string>()
    for (const rec of recommendations) {
      set.add(`${rec.dari_kode}->${rec.ke_kode}`)
    }
    return set
  }, [recommendations])

  const { minKm, maxKm } = useMemo(() => {
    const data = matrixQuery.data
    if (!data) return { minKm: 0, maxKm: 0 }
    const rowLimit = Math.min(data.baris.length, MAX_MATRIX_SIZE)
    const colLimit = Math.min(data.kolom.length, MAX_MATRIX_SIZE)
    let min = Number.POSITIVE_INFINITY
    let max = Number.NEGATIVE_INFINITY
    for (let r = 0; r < rowLimit; r += 1) {
      const row = data.jarak_km[r] ?? []
      for (let c = 0; c < colLimit; c += 1) {
        const val = row[c]
        if (typeof val !== "number" || !Number.isFinite(val)) continue
        if (val < min) min = val
        if (val > max) max = val
      }
    }
    if (!Number.isFinite(min) || !Number.isFinite(max)) {
      return { minKm: 0, maxKm: 0 }
    }
    return { minKm: min, maxKm: max }
  }, [matrixQuery.data])

  if (defisitList.length === 0 || surplusList.length === 0) {
    return (
      <Card className="shadow-none" density="compact" id="matriks-jarak">
        <CardHeader>
          <CardTitle className="font-display text-base font-bold">
            Matriks Jarak Garis Lurus &amp; Kandidat Pemasok
          </CardTitle>
          <CardDescription>
            Tidak ada pasangan provinsi surplus dan defisit untuk disusun ke matriks jarak garis
            lurus.
          </CardDescription>
        </CardHeader>
      </Card>
    )
  }

  const suppliersData = suppliersQuery.data
  const matrixData = matrixQuery.data
  const visibleBaris = matrixData ? matrixData.baris.slice(0, MAX_MATRIX_SIZE) : []
  const visibleKolom = matrixData ? matrixData.kolom.slice(0, MAX_MATRIX_SIZE) : []
  const isMatrixTruncated =
    Boolean(matrixData) &&
    (matrixData!.baris.length > MAX_MATRIX_SIZE || matrixData!.kolom.length > MAX_MATRIX_SIZE)
  const showHeatmapLegend =
    !matrixQuery.isLoading &&
    !matrixQuery.error &&
    Boolean(matrixData) &&
    visibleBaris.length > 0 &&
    visibleKolom.length > 0

  return (
    <section
      aria-label="Matriks jarak garis lurus dan peringkat pemasok"
      className="space-y-4"
      id="matriks-jarak"
    >
      {/* 1. Selector Defisit + Peringkat Pemasok Terurut Jarak */}
      <Card className="overflow-hidden shadow-none" density="flush">
        <CardHeader className="border-b px-4 sm:px-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0 space-y-1">
              <CardTitle className="flex items-center gap-2 font-display text-base font-bold">
                <ListOrdered aria-hidden="true" className="size-4 shrink-0 text-primary" />
                Kandidat Pemasok Terurut Jarak Garis Lurus
              </CardTitle>
              <CardDescription>
                Daftar seluruh {surplusList.length} provinsi surplus diurutkan dari jarak garis
                lurus terdekat menuju provinsi defisit terpilih (bukan jarak jalan atau laut).
              </CardDescription>
            </div>

            <label className="flex min-w-0 max-w-full flex-col gap-1 text-xs sm:flex-row sm:items-center sm:gap-2">
              <span className="shrink-0 font-medium text-muted-foreground">Provinsi defisit:</span>
              <select
                aria-label="Pilih provinsi defisit untuk melihat peringkat pemasok"
                className="h-9 w-full min-w-0 max-w-full rounded-lg border bg-background px-2.5 text-xs font-medium text-foreground focus-visible:outline-2 focus-visible:outline-ring sm:w-auto sm:min-w-[240px] sm:max-w-[360px]"
                onChange={(e) => onSelectDeficit(e.target.value)}
                value={selectedDeficitCode}
              >
                {defisitList.map((d) => (
                  <option key={d.kode_bps} value={d.kode_bps}>
                    #{d.prioritas} {d.provinsi} (defisit {formatTon(d.defisit_ton)})
                  </option>
                ))}
              </select>
            </label>
          </div>

          {suppliersData?.penerima ? (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted/45 px-4 py-3 text-xs [overflow-wrap:anywhere]">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <span className="font-semibold text-foreground [overflow-wrap:anywhere]">
                  {suppliersData.penerima.provinsi}
                </span>
                <span className="text-muted-foreground [overflow-wrap:anywhere]">
                  {suppliersData.penerima.pulau} &middot;{" "}
                  <span className="font-mono">BPS {suppliersData.penerima.kode_bps}</span>
                </span>
                <Badge
                  className="border-status-defisit/35 bg-status-defisit/12 text-status-defisit-fg tabular-nums"
                  variant="outline"
                >
                  Defisit {formatTon(suppliersData.penerima.defisit_ton, 2)}
                </Badge>
                <Badge className="tabular-nums" variant="secondary">
                  Terpenuhi {formatTon(suppliersData.penerima.terpenuhi_ton, 2)}
                </Badge>
              </div>
              <Link
                className="inline-flex shrink-0 items-center gap-1 font-medium text-primary hover:underline"
                to={`/analisis/${suppliersData.penerima.kode_bps}${tahunSuffix}`}
              >
                Buka detail provinsi
                <ExternalLink aria-hidden="true" className="size-3" />
              </Link>
            </div>
          ) : null}
        </CardHeader>

        <CardContent className="px-0">
          {suppliersQuery.error ? (
            <div className="px-4 sm:px-5">
              <Alert variant="destructive">
                <AlertCircle aria-hidden="true" />
                <AlertTitle>Gagal memuat daftar pemasok</AlertTitle>
                <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    {suppliersQuery.error instanceof Error
                      ? suppliersQuery.error.message
                      : "Terjadi kesalahan saat mengambil kandidat pemasok."}
                  </span>
                  <Button
                    onClick={() => void suppliersQuery.refetch()}
                    size="sm"
                    type="button"
                    variant="outline"
                  >
                    Coba lagi
                  </Button>
                </AlertDescription>
              </Alert>
            </div>
          ) : suppliersQuery.isLoading || !suppliersData ? (
            <div className="space-y-2 px-4 sm:px-5">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-64 w-full" />
            </div>
          ) : suppliersData.items.length === 0 ? (
            <div className="mx-4 rounded-xl bg-muted/45 p-4 text-xs text-muted-foreground sm:mx-5">
              Tidak ada kandidat pemasok surplus yang tersedia untuk provinsi ini.
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table className="text-xs">
                  <TableHeader className="bg-muted/45">
                    <TableRow>
                      <TableHead className="w-10 pl-4 sm:pl-5">#</TableHead>
                      <TableHead>Pemasok (Surplus)</TableHead>
                      <TableHead className="text-right">Jarak Garis Lurus</TableHead>
                      <TableHead>Koneksi</TableHead>
                      <TableHead className="text-right">Total Surplus</TableHead>
                      <TableHead className="text-right">Sisa Surplus</TableHead>
                      <TableHead className="pr-4 text-right sm:pr-5">Status di Rekomendasi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {supplierPager.pageItems.map((item, idx) => (
                      <TableRow
                        className={cn(
                          "transition-colors hover:bg-accent/45",
                          item.dipakai_di_rekomendasi && "bg-primary/6 hover:bg-primary/10",
                        )}
                        key={item.kode_bps}
                      >
                        <TableCell className="pl-4 text-muted-foreground tabular-nums sm:pl-5">
                          {supplierPager.offset + idx + 1}
                        </TableCell>
                        <TableCell>
                          <Link
                            className="group inline-flex min-w-0 max-w-[220px] flex-col hover:underline"
                            title={`${item.provinsi} (${item.pulau})`}
                            to={`/analisis/${item.kode_bps}${tahunSuffix}`}
                          >
                            <span
                              className="line-clamp-2 min-w-0 max-w-[220px] whitespace-normal font-semibold text-foreground [overflow-wrap:anywhere] group-hover:text-primary"
                              title={item.provinsi}
                            >
                              {item.provinsi}
                            </span>
                            <span
                              className="line-clamp-2 min-w-0 max-w-[220px] whitespace-normal text-[11px] text-muted-foreground [overflow-wrap:anywhere]"
                              title={item.pulau}
                            >
                              {item.pulau} &middot;{" "}
                              <span className="font-mono">BPS {item.kode_bps}</span>
                            </span>
                          </Link>
                        </TableCell>
                        <TableCell className="text-right font-semibold tabular-nums">
                          {formatKm(item.jarak_km, 1)}
                        </TableCell>
                        <TableCell>
                          <Badge variant={item.satu_pulau ? "secondary" : "outline"}>
                            {item.satu_pulau ? "Satu pulau" : "Lintas pulau"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatTon(item.surplus_ton)}
                        </TableCell>
                        <TableCell
                          className={cn(
                            "text-right tabular-nums",
                            Number.isFinite(item.sisa_ton) && item.sisa_ton <= 0.01
                              ? "text-muted-foreground"
                              : "font-medium text-status-surplus-fg",
                          )}
                        >
                          {formatTon(item.sisa_ton)}
                        </TableCell>
                        <TableCell className="pr-4 text-right sm:pr-5">
                          {item.dipakai_di_rekomendasi ? (
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <Badge
                                className="gap-1 border-status-surplus/35 bg-status-surplus/12 text-status-surplus-fg tabular-nums"
                                variant="outline"
                              >
                                <CheckCircle2 aria-hidden="true" className="size-3" />
                                Dipakai ({formatTon(item.alokasi_ton)})
                              </Badge>
                            </div>
                          ) : (
                            <span className="text-[11px] text-muted-foreground">Tidak dipakai</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <TablePager {...supplierPager} onPageChange={supplierPager.setPage} />
            </>
          )}
        </CardContent>
      </Card>

      {/* 2. Heatmap Matriks Jarak */}
      <Card className="shadow-none" density="compact">
        <CardHeader className="px-4 sm:px-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 space-y-1">
              <CardTitle className="flex items-center gap-2 font-display text-base font-bold">
                <Grid3X3 aria-hidden="true" className="size-4 shrink-0 text-primary" />
                Matriks Jarak Garis Lurus ({defisitList.length} Defisit &times;{" "}
                {surplusList.length} Surplus)
              </CardTitle>
              <CardDescription>
                Satuan km (1 desimal, bukan jarak jalan atau laut). Klik baris provinsi defisit
                untuk memuat peringkat pemasok di atas. Sel berbingkai menandakan pasangan alokasi
                resmi.
              </CardDescription>
            </div>

            {showHeatmapLegend ? (
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <span
                    aria-hidden="true"
                    className="size-3 rounded-xs border"
                    style={heatCellStyle(minKm, minKm, maxKm)}
                  />
                  Dekat ({formatKm(minKm, 1)})
                </span>
                <span className="inline-flex items-center gap-1">
                  <span
                    aria-hidden="true"
                    className="size-3 rounded-xs border"
                    style={heatCellStyle((minKm + maxKm) / 2, minKm, maxKm)}
                  />
                  Sedang
                </span>
                <span className="inline-flex items-center gap-1">
                  <span
                    aria-hidden="true"
                    className="size-3 rounded-xs border"
                    style={heatCellStyle(maxKm, minKm, maxKm)}
                  />
                  Jauh ({formatKm(maxKm, 1)})
                </span>
                <span className="inline-flex items-center gap-1">
                  <span
                    aria-hidden="true"
                    className="size-3 rounded-xs border-2 border-primary bg-primary/15"
                  />
                  Pasangan resmi
                </span>
              </div>
            ) : null}
          </div>
        </CardHeader>

        <CardContent className="px-4 sm:px-5">
          {matrixQuery.error ? (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertTitle>Gagal memuat matriks jarak</AlertTitle>
              <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  {matrixQuery.error instanceof Error
                    ? matrixQuery.error.message
                    : "Terjadi kesalahan saat mengambil matriks jarak."}
                </span>
                <Button
                  onClick={() => void matrixQuery.refetch()}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  Coba lagi
                </Button>
              </AlertDescription>
            </Alert>
          ) : matrixQuery.isLoading || !matrixData ? (
            <Skeleton className="h-80 w-full rounded-xl" />
          ) : visibleBaris.length === 0 || visibleKolom.length === 0 ? (
            <div className="rounded-xl bg-muted/45 p-4 text-xs text-muted-foreground">
              Matriks jarak belum tersedia untuk tahun ini.
            </div>
          ) : (
            <div className="space-y-2">
              <div className="relative isolate z-0 max-h-[460px] w-full overflow-auto rounded-xl border">
                <table
                  aria-label={`Matriks jarak garis lurus ${visibleBaris.length} provinsi defisit terhadap ${visibleKolom.length} provinsi surplus`}
                  className="w-full border-collapse text-[11px]"
                >
                  <thead className="sticky top-0 z-20 bg-muted">
                    <tr className="border-b bg-muted">
                      <th
                        className="sticky top-0 left-0 z-30 min-w-[120px] max-w-[140px] border-r bg-muted px-2.5 py-2 text-left font-semibold text-foreground sm:min-w-[190px] sm:max-w-[220px]"
                        scope="col"
                      >
                        <span className="inline-flex items-center gap-1">
                          <Ruler aria-hidden="true" className="size-3 shrink-0 text-primary" />
                          <span>
                            Defisit &darr; / Surplus &rarr; ({matrixData.satuan})
                          </span>
                        </span>
                      </th>
                      {visibleKolom.map((surplusKode) => {
                        const sup = surplusByCode.get(surplusKode)
                        return (
                          <th
                            className="sticky top-0 z-20 min-w-[82px] border-r bg-muted px-1.5 py-2 text-right font-medium text-foreground last:border-r-0"
                            key={surplusKode}
                            scope="col"
                            title={
                              sup
                                ? `${sup.provinsi} (Surplus ${formatTon(sup.rice_balance_ton)})`
                                : surplusKode
                            }
                          >
                            <div className="max-w-[82px] truncate">
                              {sup?.provinsi ?? surplusKode}
                            </div>
                            <div className="font-mono text-[10px] font-normal text-muted-foreground">
                              BPS {surplusKode}
                            </div>
                          </th>
                        )
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {visibleBaris.map((defisitKode, rowIdx) => {
                      const def = deficitByCode.get(defisitKode)
                      const isSelected = defisitKode === selectedDeficitCode
                      const rowDistances = matrixData.jarak_km[rowIdx] ?? []
                      const defName = def?.provinsi ?? defisitKode

                      return (
                        <tr
                          aria-selected={isSelected}
                          className={cn(
                            "cursor-pointer border-b transition-colors last:border-b-0 hover:bg-accent/50",
                            isSelected && "ring-1 ring-inset ring-primary/60",
                          )}
                          key={defisitKode}
                          onClick={() => onSelectDeficit(defisitKode)}
                          onKeyDown={(e) => {
                            if (e.target !== e.currentTarget) return
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault()
                              onSelectDeficit(defisitKode)
                            }
                          }}
                          tabIndex={0}
                        >
                          <th
                            className={cn(
                              "sticky left-0 z-10 min-w-[120px] max-w-[140px] border-r bg-card px-2.5 py-1.5 text-left font-medium text-foreground sm:min-w-[190px] sm:max-w-[220px]",
                              isSelected && "font-semibold shadow-[inset_3px_0_0_var(--primary)]",
                            )}
                            scope="row"
                          >
                            <div className="flex min-w-0 items-center gap-1.5">
                              <span
                                className={cn(
                                  "inline-flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full px-1 text-[10px] font-bold tabular-nums",
                                  isSelected
                                    ? "bg-accent-lime text-accent-lime-foreground"
                                    : "bg-secondary text-muted-foreground",
                                )}
                              >
                                {def?.prioritas ?? rowIdx + 1}
                              </span>
                              <span className="min-w-0 truncate" title={defName}>
                                {defName}
                              </span>
                            </div>
                          </th>

                          {visibleKolom.map((surplusKode, colIdx) => {
                            const km = rowDistances[colIdx]
                            const isKmFinite = typeof km === "number" && Number.isFinite(km)
                            const isOfficialPair = recommendedPairs.has(
                              `${surplusKode}->${defisitKode}`,
                            )
                            const supName = surplusByCode.get(surplusKode)?.provinsi ?? surplusKode

                            return (
                              <td
                                className={cn(
                                  "border-r px-1.5 py-1.5 text-right tabular-nums last:border-r-0",
                                  isOfficialPair &&
                                    "font-semibold text-foreground ring-2 ring-inset ring-primary",
                                  isSelected && !isOfficialPair && "font-medium",
                                )}
                                key={`${defisitKode}-${surplusKode}`}
                                style={isKmFinite ? heatCellStyle(km, minKm, maxKm) : undefined}
                                title={`${supName} → ${defName}: ${formatKm(km, 1)} (jarak garis lurus)${isOfficialPair ? " · Pasangan alokasi resmi" : ""}`}
                              >
                                {isKmFinite ? formatAngka(km, 1) : "—"}
                              </td>
                            )
                          })}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              <p className="text-[11px] text-muted-foreground">
                {isMatrixTruncated
                  ? `Menampilkan ${visibleBaris.length} × ${visibleKolom.length} dari total ${matrixData.baris.length} × ${matrixData.kolom.length} provinsi agar tabel tetap responsif. Geser tabel untuk melihat seluruh baris dan kolom yang ditampilkan.`
                  : `Geser tabel ke samping atau bawah untuk melihat seluruh ${visibleBaris.length} × ${visibleKolom.length} sel jarak.`}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  )
}
