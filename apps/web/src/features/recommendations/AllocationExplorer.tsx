import { useMemo, useState } from "react"
import { AlertCircle, ChevronRight, Layers, Sparkles } from "lucide-react"

import {
  BaseMap,
  FlowDetailSheet,
  FlowLines,
  MapLegend,
  ProvinceLayer,
  type MapFocusTarget,
} from "@/components/map"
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
    <Card className="min-w-0 gap-1.5 shadow-none" density="compact">
      <CardHeader className="min-w-0">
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
      <CardContent className="min-w-0 space-y-2 text-xs text-muted-foreground tabular-nums [overflow-wrap:anywhere]">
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

      <Card className="shadow-none" density="compact">
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2 font-display text-base font-semibold tracking-[-0.015em]">
                <Layers aria-hidden="true" className="size-4 text-primary" />
                {mapTitle}
              </CardTitle>
              <CardDescription>{mapDescription}</CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2 text-xs">
                <span className="text-muted-foreground">Peta dasar:</span>
                <select
                  aria-label="Pilih peta dasar"
                  className="h-8 rounded-md border bg-background px-2 text-xs text-foreground focus-visible:outline-2 focus-visible:outline-ring"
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

        <CardContent className="space-y-3">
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

      <Card className="overflow-hidden shadow-none" density="flush">
        <CardHeader className="border-b">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="space-y-1">
              <CardTitle className="font-display text-base font-semibold tracking-[-0.015em]">
                {tableTitle}
              </CardTitle>
              <CardDescription>{tableDescription}</CardDescription>
            </div>
            <Badge className="tabular-nums" variant="outline">
              {formatAngka(items.length)} baris
            </Badge>
          </div>
        </CardHeader>

        <CardContent>
          {items.length === 0 ? (
            <div className="p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/35 p-4 text-xs text-muted-foreground">
                <span>{emptyMessage}</span>
                {emptyAction}
              </div>
            </div>
          ) : (
            <>
              <Table className="text-xs">
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-14 pl-4 sm:pl-5">Urutan</TableHead>
                    <TableHead>Pemasok</TableHead>
                    <TableHead>Penerima</TableHead>
                    <TableHead className="text-right">Volume (ton)</TableHead>
                    <TableHead className="text-right">Jarak Garis Lurus</TableHead>
                    <TableHead className="text-right">% Kebutuhan</TableHead>
                    <TableHead>Koneksi &amp; Alasan</TableHead>
                    <TableHead className="w-12 pr-4 text-right sm:pr-5">Detail</TableHead>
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
                        <TableCell className="pl-4 font-semibold tabular-nums sm:pl-5">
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
                        <TableCell className="pr-4 text-right text-muted-foreground sm:pr-5">
                          <ChevronRight aria-hidden="true" className="ml-auto size-4" />
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
              <TablePager
                {...tablePager}
                className="border-t px-4 py-3 sm:px-5"
                onPageChange={tablePager.setPage}
              />
            </>
          )}
        </CardContent>
      </Card>

      <FlowDetailSheet
        description="Rekomendasi potensial berbasis data tahunan {tahun}, bukan rencana logistik."
        flow={selectedItem ?? null}
        onClose={() => setSelectedUrutan(null)}
        provincesByCode={provincesByCode}
        tahun={tahun}
        tahunParam={tahunParam}
      />
    </div>
  )
}
