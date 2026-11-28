import { useMemo, useState } from "react"
import {
  AlertCircle,
  ArrowRight,
  ChevronRight,
  Compass,
  ExternalLink,
  Layers,
  Ruler,
  Sparkles,
} from "lucide-react"
import { Link } from "react-router-dom"

import {
  BaseMap,
  FlowLines,
  MapLegend,
  ProvinceLayer,
  type MapFocusTarget,
} from "@/components/map"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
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
  buildLayerFromProvinces,
  type BasemapId,
  type ProvinceGeoJSON,
  type ProvinceRecord,
} from "@/features/map/mapData"
import type {
  RecommendationItem,
  RecommendationSummary,
} from "@/features/recommendations/recommendationsData"
import { formatAngka, formatKm, formatPersen, formatTon } from "@/lib/format"
import { cn } from "@/lib/utils"

const BASEMAP_OPTIONS: Array<{ id: BasemapId; label: string }> = [
  { id: "esri-light", label: "Esri Terang" },
  { id: "auto", label: "Otomatis" },
  { id: "satellite", label: "Satelit" },
  { id: "esri-dark", label: "Esri Gelap" },
  { id: "osm", label: "OpenStreetMap" },
  { id: "minimal", label: "Minimal" },
]

const MAX_MAP_FLOWS = 300

function KpiCard({
  label,
  value,
  hint,
  accentClass,
  progress,
}: {
  label: string
  value: string
  hint: string
  accentClass?: string
  progress?: {
    clampedPct: number
    tone: "surplus" | "balanced" | "defisit"
    ariaLabel: string
  }
}) {
  return (
    <Card className="min-w-0 gap-1.5 py-4 shadow-none">
      <CardHeader className="min-w-0 px-4">
        <CardDescription className="text-xs font-medium text-muted-foreground">
          {label}
        </CardDescription>
        <CardTitle
          className={cn(
            "min-w-0 font-sans text-xl font-bold tabular-nums [overflow-wrap:anywhere]",
            accentClass,
          )}
        >
          {value}
        </CardTitle>
      </CardHeader>
      <CardContent className="min-w-0 space-y-2 px-4 text-xs text-muted-foreground tabular-nums [overflow-wrap:anywhere]">
        {progress ? (
          <div
            aria-label={progress.ariaLabel}
            className={cn(
              "h-1.5 w-full overflow-hidden rounded-full",
              progress.tone === "defisit" ? "bg-status-defisit/20" : "bg-muted",
            )}
            role="img"
          >
            <div
              className={cn(
                "h-full rounded-full transition-all",
                progress.tone === "surplus"
                  ? "bg-status-surplus"
                  : progress.tone === "defisit"
                    ? "bg-status-defisit"
                    : "bg-status-balanced",
              )}
              style={{ width: `${progress.clampedPct}%` }}
            />
          </div>
        ) : null}
        <div>{hint}</div>
      </CardContent>
    </Card>
  )
}

export interface AllocationExplorerProps {
  items: RecommendationItem[]
  summary: RecommendationSummary
  tahun: number
  tahunParam?: number
  geoData?: ProvinceGeoJSON
  provinces: ProvinceRecord[]
  provincesByCode: Map<string, ProvinceRecord>
  matchingCodes?: Set<string>
  mapLoading: boolean
  mapError?: unknown
  onRetryMap: () => void
  mapTitle: string
  mapDescription: string
  tableTitle: string
  tableDescription: string
  emptyMessage: string
  emptyAction?: React.ReactNode
}

export function AllocationExplorer({
  items,
  summary,
  tahun,
  tahunParam,
  geoData,
  provinces,
  provincesByCode,
  matchingCodes,
  mapLoading,
  mapError,
  onRetryMap,
  mapTitle,
  mapDescription,
  tableTitle,
  tableDescription,
  emptyMessage,
  emptyAction,
}: AllocationExplorerProps) {
  const [selectedUrutan, setSelectedUrutan] = useState<number | null>(null)
  const [selectedProvinceCode, setSelectedProvinceCode] = useState<string | null>(null)
  const [focusTarget, setFocusTarget] = useState<MapFocusTarget | null>(null)
  const [basemap, setBasemap] = useState<BasemapId>("esri-light")

  const tahunSuffix = tahunParam ? `?tahun=${tahunParam}` : ""

  const statusLayerData = useMemo(
    () => buildLayerFromProvinces(provinces, "status", tahun),
    [provinces, tahun],
  )

  const effectiveMatchingCodes = useMemo(() => {
    if (matchingCodes) return matchingCodes
    const all = new Set<string>()
    for (const p of provinces) all.add(p.kode_bps)
    return all
  }, [matchingCodes, provinces])

  const islandCounts = useMemo(() => {
    let satu = 0
    let lintas = 0
    for (const item of items) {
      if (item.satu_pulau) satu += 1
      else lintas += 1
    }
    return { satu, lintas }
  }, [items])

  const mapFlows = useMemo(() => items.slice(0, MAX_MAP_FLOWS), [items])
  const isFlowsTruncated = items.length > MAX_MAP_FLOWS

  const paginationResetKey = useMemo(() => {
    const first = items[0]
    const last = items[items.length - 1]
    return `${tahun}-${items.length}-${first?.urutan ?? ""}-${first?.dari_kode ?? ""}-${first?.ke_kode ?? ""}-${last?.urutan ?? ""}-${summary.total_dialokasikan_ton}-${summary.total_ton_km}-${matchingCodes?.size ?? ""}`
  }, [items, tahun, summary.total_dialokasikan_ton, summary.total_ton_km, matchingCodes])

  const tablePager = usePaginasi(items, paginationResetKey)

  const selectedIndex = useMemo(() => {
    if (selectedUrutan === null) return null
    const idx = items.findIndex((item) => item.urutan === selectedUrutan)
    return idx >= 0 ? idx : null
  }, [items, selectedUrutan])

  const selectedMapFlowIndex = useMemo(() => {
    if (selectedUrutan === null) return null
    const idx = mapFlows.findIndex((item) => item.urutan === selectedUrutan)
    return idx >= 0 ? idx : null
  }, [mapFlows, selectedUrutan])

  const selectedItem = selectedIndex !== null ? items[selectedIndex] : null
  const senderProvince = selectedItem ? provincesByCode.get(selectedItem.dari_kode) : undefined
  const receiverProvince = selectedItem ? provincesByCode.get(selectedItem.ke_kode) : undefined

  const handleSelectAllocation = (item: RecommendationItem) => {
    setSelectedUrutan(item.urutan)
    setSelectedProvinceCode(item.ke_kode)

    const origin = provincesByCode.get(item.dari_kode)
    const dest = provincesByCode.get(item.ke_kode)
    if (origin && dest) {
      setFocusTarget({
        lat: (origin.lat + dest.lat) / 2,
        lng: (origin.lng + dest.lng) / 2,
        zoom: 5.5,
        nonce: Date.now(),
      })
    }
  }

  const coveredPct = summary.persen_defisit_tertutup
  const hasCoveredPct =
    coveredPct !== null && coveredPct !== undefined && Number.isFinite(coveredPct)
  const clampedCoveredPct = hasCoveredPct ? Math.min(100, Math.max(0, coveredPct)) : 0
  const coveredTone: "surplus" | "balanced" | "defisit" | null = !hasCoveredPct
    ? null
    : coveredPct >= 100
      ? "surplus"
      : coveredPct <= 0
        ? "defisit"
        : "balanced"
  const coveredAccentClass =
    coveredTone === "surplus"
      ? "text-status-surplus-fg"
      : coveredTone === "defisit"
        ? "text-status-defisit-fg"
        : coveredTone === "balanced"
          ? "text-status-balanced-fg"
          : "text-muted-foreground"
  const weightedDistance = summary.rata_jarak_tertimbang_ton

  return (
    <div className="space-y-6">
      <section
        aria-label="Ringkasan KPI rekomendasi distribusi"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <KpiCard
          accentClass="text-status-surplus-fg"
          hint={`Total ton·km: ${formatAngka(summary.total_ton_km)} ton·km`}
          label="Total Alokasi"
          value={formatTon(summary.total_dialokasikan_ton)}
        />
        <KpiCard
          accentClass={coveredAccentClass}
          hint="Porsi kebutuhan defisit penerima yang terpenuhi"
          label="Defisit Terpenuhi"
          progress={
            hasCoveredPct && coveredTone
              ? {
                  clampedPct: clampedCoveredPct,
                  tone: coveredTone,
                  ariaLabel: `Defisit terpenuhi ${formatPersen(coveredPct, 1)}`,
                }
              : undefined
          }
          value={hasCoveredPct ? formatPersen(coveredPct, 1) : "—"}
        />
        <KpiCard
          hint={`${islandCounts.satu} satu pulau · ${islandCounts.lintas} lintas pulau`}
          label="Jumlah Alur Alokasi"
          value={`${formatAngka(summary.jumlah_pasangan)} alur`}
        />
        <KpiCard
          hint="Jarak garis lurus antar centroid tertimbang ton"
          label="Rata-Rata Jarak Garis Lurus"
          value={
            weightedDistance !== null && weightedDistance !== undefined
              ? formatKm(weightedDistance, 1)
              : "—"
          }
        />
      </section>

      <Card className="gap-3 py-4 shadow-none">
        <CardHeader className="px-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 font-display text-base font-semibold tracking-[-0.015em]">
                <Layers aria-hidden="true" className="size-4 text-primary" />
                {mapTitle}
              </CardTitle>
              <CardDescription className="mt-1">{mapDescription}</CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-1.5 text-xs">
                <span className="text-muted-foreground">Peta dasar:</span>
                <select
                  aria-label="Pilih peta dasar"
                  className="h-7 rounded-md border bg-background px-2 text-xs text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                  onChange={(e) => setBasemap(e.target.value as BasemapId)}
                  value={basemap}
                >
                  {BASEMAP_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
              <Badge className="shrink-0 text-xs tabular-nums" variant="secondary">
                {formatAngka(items.length)} alur alokasi
              </Badge>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-2.5 px-4">
          {mapError ? (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertTitle>Gagal memuat peta alur alokasi</AlertTitle>
              <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
                <span className="min-w-0 [overflow-wrap:anywhere]">
                  {mapError instanceof Error
                    ? mapError.message
                    : "Terjadi kesalahan saat memuat lapisan peta provinsi."}
                </span>
                <Button onClick={onRetryMap} size="sm" type="button" variant="outline">
                  Coba lagi
                </Button>
              </AlertDescription>
            </Alert>
          ) : mapLoading || !geoData ? (
            <Skeleton className="h-[440px] w-full rounded-xl" />
          ) : (
            <>
              <BaseMap
                ariaLabel={mapTitle}
                basemap={basemap}
                className="h-[380px] w-full lg:h-[460px]"
                focusTarget={focusTarget}
                onResetView={() => {
                  setFocusTarget(null)
                  setSelectedProvinceCode(null)
                }}
                overlay={<MapLegend layerData={statusLayerData} />}
              >
                <ProvinceLayer
                  geoData={geoData}
                  layerData={statusLayerData}
                  matchingCodes={effectiveMatchingCodes}
                  onSelectProvince={(kode) => setSelectedProvinceCode(kode)}
                  provincesByCode={provincesByCode}
                  selectedCode={selectedItem?.ke_kode ?? selectedProvinceCode}
                />
                {mapFlows.length > 0 ? (
                  <FlowLines
                    flows={mapFlows}
                    onSelectFlow={(flow) => {
                      const matched = mapFlows.find((it) => it.urutan === flow.urutan)
                      if (matched) handleSelectAllocation(matched)
                    }}
                    provincesByCode={provincesByCode}
                    selectedIndex={selectedMapFlowIndex}
                  />
                ) : null}
              </BaseMap>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>
                  {isFlowsTruncated
                    ? `Menampilkan ${formatAngka(MAX_MAP_FLOWS)} alur alokasi teratas dari ${formatAngka(items.length)} alur di peta agar tetap responsif; daftar lengkap tersedia pada tabel di bawah.`
                    : "Klik baris tabel atau garis di peta untuk membuka penjelasan lengkap alokasi."}
                </span>
                <span className="tabular-nums">
                  Jarak dihitung dengan garis lurus antar centroid provinsi.
                </span>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Card className="gap-3 overflow-hidden py-4 shadow-none">
        <CardHeader className="px-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <CardTitle className="font-display text-base font-semibold tracking-[-0.015em]">
                {tableTitle}
              </CardTitle>
              <CardDescription className="mt-1">{tableDescription}</CardDescription>
            </div>
            <Badge className="tabular-nums" variant="outline">
              {formatAngka(items.length)} baris
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="px-0">
          {items.length === 0 ? (
            <div className="mx-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/35 p-4 text-xs text-muted-foreground">
              <span>{emptyMessage}</span>
              {emptyAction}
            </div>
          ) : (
            <>
              <Table className="text-xs">
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-14 pl-4">Urutan</TableHead>
                    <TableHead>Pemasok</TableHead>
                    <TableHead>Penerima</TableHead>
                    <TableHead className="text-right">Volume (ton)</TableHead>
                    <TableHead className="text-right">Jarak Garis Lurus</TableHead>
                    <TableHead className="text-right">% Kebutuhan</TableHead>
                    <TableHead>Koneksi &amp; Alasan</TableHead>
                    <TableHead className="w-12 pr-4 text-right">Detail</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tablePager.pageItems.map((item) => {
                    const isSelected = selectedUrutan === item.urutan
                    const origin = provincesByCode.get(item.dari_kode)
                    const dest = provincesByCode.get(item.ke_kode)
                    const originSub = origin ? `${origin.pulau} · ${item.dari_kode}` : item.dari_kode
                    const destSub = dest ? `${dest.pulau} · ${item.ke_kode}` : item.ke_kode

                    return (
                      <TableRow
                        aria-selected={isSelected}
                        className={cn(
                          "cursor-pointer transition-colors",
                          isSelected && "bg-primary/10 hover:bg-primary/15",
                        )}
                        data-state={isSelected ? "selected" : undefined}
                        key={`${item.urutan}-${item.dari_kode}-${item.ke_kode}`}
                        onClick={() => handleSelectAllocation(item)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault()
                            handleSelectAllocation(item)
                          }
                        }}
                        tabIndex={0}
                      >
                        <TableCell className="pl-4 font-semibold tabular-nums">
                          #{item.urutan}
                        </TableCell>
                        <TableCell className="max-w-[200px] whitespace-normal">
                          <div
                            className="line-clamp-2 font-medium text-foreground [overflow-wrap:anywhere]"
                            title={item.dari}
                          >
                            {item.dari}
                          </div>
                          <div
                            className="truncate text-[11px] text-muted-foreground"
                            title={originSub}
                          >
                            {origin ? `${origin.pulau} · ` : ""}
                            <span className="font-mono">{item.dari_kode}</span>
                          </div>
                        </TableCell>
                        <TableCell className="max-w-[200px] whitespace-normal">
                          <div
                            className="line-clamp-2 font-medium text-foreground [overflow-wrap:anywhere]"
                            title={item.ke}
                          >
                            {item.ke}
                          </div>
                          <div
                            className="truncate text-[11px] text-muted-foreground"
                            title={destSub}
                          >
                            {dest ? `${dest.pulau} · ` : ""}
                            <span className="font-mono">{item.ke_kode}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-semibold tabular-nums">
                          {formatTon(item.ton, 2)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatKm(item.jarak_km, 1)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {item.persen_kebutuhan_penerima !== null &&
                          item.persen_kebutuhan_penerima !== undefined
                            ? formatPersen(item.persen_kebutuhan_penerima, 2)
                            : "—"}
                        </TableCell>
                        <TableCell className="max-w-[260px]">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge
                              className="text-[10px]"
                              variant={item.satu_pulau ? "secondary" : "outline"}
                            >
                              {item.satu_pulau ? "Satu pulau" : "Lintas pulau"}
                            </Badge>
                            {item.explanation?.trim() ? (
                              <span
                                className="inline-flex max-w-[220px] items-center gap-1 truncate rounded-full border border-border/80 bg-muted/40 px-2 py-0.5 text-[10px] text-muted-foreground"
                                title={item.explanation}
                              >
                                <Sparkles aria-hidden="true" className="size-2.5 shrink-0 text-primary" />
                                <span className="truncate">{item.explanation}</span>
                              </span>
                            ) : null}
                          </div>
                        </TableCell>
                        <TableCell className="pr-4 text-right text-muted-foreground">
                          <ChevronRight aria-hidden="true" className="ml-auto size-4" />
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
              <TablePager
                {...tablePager}
                onPageChange={tablePager.setPage}
              />
            </>
          )}
        </CardContent>
      </Card>

      <Sheet
        onOpenChange={(open) => {
          if (!open) setSelectedUrutan(null)
        }}
        open={Boolean(selectedItem)}
      >
        <SheetContent className="flex flex-col overflow-y-auto sm:max-w-md" side="right">
          {selectedItem ? (
            <>
              <SheetHeader className="border-b pb-4">
                <div className="flex flex-wrap items-center gap-2 pr-6">
                  <Badge className="tabular-nums" variant="secondary">
                    Alur #{selectedItem.urutan}
                  </Badge>
                  <Badge variant={selectedItem.satu_pulau ? "secondary" : "outline"}>
                    {selectedItem.satu_pulau ? "Satu pulau" : "Lintas pulau"}
                  </Badge>
                </div>
                <SheetTitle className="mt-1 flex min-w-0 flex-wrap items-center gap-1.5 font-display text-lg font-semibold">
                  <span className="min-w-0 [overflow-wrap:anywhere]">{selectedItem.dari}</span>
                  <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-primary" />
                  <span className="min-w-0 [overflow-wrap:anywhere]">{selectedItem.ke}</span>
                </SheetTitle>
                <SheetDescription>
                  Rekomendasi potensial berbasis data tahunan {tahun}, bukan rencana logistik.
                </SheetDescription>
              </SheetHeader>

              <div className="flex-1 space-y-4 px-4 py-2">
                <div className="grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
                  <div className="min-w-0 rounded-lg border border-status-surplus/30 bg-status-surplus/8 p-3">
                    <div className="text-[11px] font-medium text-status-surplus-fg">Pemasok</div>
                    <div className="mt-1 min-w-0 text-sm font-semibold text-foreground [overflow-wrap:anywhere]">
                      {selectedItem.dari}
                    </div>
                    <div className="mt-0.5 min-w-0 text-[11px] text-muted-foreground [overflow-wrap:anywhere]">
                      BPS <span className="font-mono">{selectedItem.dari_kode}</span>
                      {senderProvince ? ` · ${senderProvince.pulau}` : ""}
                    </div>
                  </div>

                  <div className="min-w-0 rounded-lg border border-status-defisit/30 bg-status-defisit/8 p-3">
                    <div className="text-[11px] font-medium text-status-defisit-fg">Penerima</div>
                    <div className="mt-1 min-w-0 text-sm font-semibold text-foreground [overflow-wrap:anywhere]">
                      {selectedItem.ke}
                    </div>
                    <div className="mt-0.5 min-w-0 text-[11px] text-muted-foreground [overflow-wrap:anywhere]">
                      BPS <span className="font-mono">{selectedItem.ke_kode}</span>
                      {receiverProvince ? ` · ${receiverProvince.pulau}` : ""}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div className="rounded-lg border bg-muted/35 p-3">
                    <div className="text-xs text-muted-foreground">Volume Alokasi</div>
                    <div className="mt-1 text-lg font-semibold text-foreground tabular-nums">
                      {formatTon(selectedItem.ton, 2)}
                    </div>
                  </div>

                  <div className="rounded-lg border bg-muted/35 p-3">
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Ruler aria-hidden="true" className="size-3.5 text-primary" />
                      Jarak Garis Lurus
                    </div>
                    <div className="mt-1 text-lg font-semibold text-foreground tabular-nums">
                      {formatKm(selectedItem.jarak_km, 1)}
                    </div>
                  </div>

                  <div className="rounded-lg border bg-muted/35 p-3 sm:col-span-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-muted-foreground">Kontribusi Kebutuhan Penerima</span>
                      <span className="font-semibold text-foreground tabular-nums">
                        {selectedItem.persen_kebutuhan_penerima !== null &&
                        selectedItem.persen_kebutuhan_penerima !== undefined
                          ? formatPersen(selectedItem.persen_kebutuhan_penerima, 2)
                          : "—"}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
                      <span className="text-muted-foreground">Klasifikasi Koneksi</span>
                      <span className="inline-flex items-center gap-1 font-medium text-foreground">
                        <Compass aria-hidden="true" className="size-3.5 text-primary" />
                        {selectedItem.satu_pulau ? "Satu pulau" : "Lintas pulau"}
                      </span>
                    </div>
                  </div>
                </div>

                {selectedItem.explanation?.trim() ? (
                  <div className="space-y-1.5 rounded-lg border bg-muted/25 p-3.5">
                    <div className="text-xs font-semibold text-foreground">Penjelasan Alokasi</div>
                    <p className="text-xs leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">
                      {selectedItem.explanation}
                    </p>
                  </div>
                ) : null}
              </div>

              <SheetFooter className="border-t pt-4">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <Button asChild className="min-w-0" size="sm" variant="outline">
                    <Link
                      title={`Analisis ${selectedItem.dari}`}
                      to={`/analisis/${selectedItem.dari_kode}${tahunSuffix}`}
                    >
                      <span className="min-w-0 truncate">Analisis {selectedItem.dari}</span>
                      <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
                    </Link>
                  </Button>
                  <Button asChild className="min-w-0" size="sm" variant="default">
                    <Link
                      title={`Analisis ${selectedItem.ke}`}
                      to={`/analisis/${selectedItem.ke_kode}${tahunSuffix}`}
                    >
                      <span className="min-w-0 truncate">Analisis {selectedItem.ke}</span>
                      <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
                    </Link>
                  </Button>
                </div>
              </SheetFooter>
            </>
          ) : null}
        </SheetContent>
      </Sheet>
    </div>
  )
}
