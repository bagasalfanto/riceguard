import { useCallback, useEffect, useMemo, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import {
  AlertCircle,
  Columns2,
  MousePointerClick,
  RotateCcw,
  SlidersHorizontal,
  Tag,
} from "lucide-react"
import { useSearchParams } from "react-router-dom"

import { LimitationBanner } from "@/components/layout/LimitationBanner"
import {
  BaseMap,
  BASEMAP_DEFAULT,
  MapLegend,
  ProvinceLayer,
  ProvinceSearch,
  type MapFocusTarget,
} from "@/components/map"
import type { MapViewState } from "@/components/map/BaseMap"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { useHetProvinces } from "@/features/analysis/analysisData"
import {
  useMapLayer,
  useMapProvinces,
  useProvincesGeoJSON,
  type BasemapId,
  type MapLayerId,
  type ProvinceGeoJSON,
  type ProvinceRecord,
} from "@/features/map/mapData"
import { ProvinceDetailPanel } from "@/features/map/ProvinceDetailPanel"
import { useTahun } from "@/hooks/useTahun"
import { apiGet } from "@/lib/api"
import { SEMUA_STATUS, tampilanStatus, type StatusProvinsi } from "@/lib/status"
import type { HetProvinceItem, MetaYears } from "@/lib/tipe-api"
import { cn } from "@/lib/utils"

const LAYER_OPTIONS: Array<{ id: Exclude<MapLayerId, "kepadatan">; label: string }> = [
  { id: "status", label: "Status Neraca" },
  { id: "produksi", label: "Produksi Beras" },
  { id: "kebutuhan", label: "Kebutuhan Beras" },
  { id: "zona_het", label: "Zona HET" },
]

function parseLayerParam(raw: string | null): MapLayerId {
  if (raw === "produksi" || raw === "kebutuhan" || raw === "zona_het") return raw
  return "status"
}

function parseStatusParam(raw: string | null): StatusProvinsi | "" {
  if (raw === "surplus" || raw === "balanced" || raw === "defisit") return raw
  return ""
}

function parseCompareYear(
  raw: string | null,
  availableYears: number[],
  fallback: number,
): number {
  if (raw && /^\d{4}$/.test(raw)) {
    const num = Number(raw)
    if (availableYears.includes(num)) return num
  }
  return fallback
}

function buildMatchingCodes(
  provinces: ProvinceRecord[],
  statusFilter: StatusProvinsi | "",
  pulauFilter: string,
): Set<string> {
  const set = new Set<string>()
  for (const p of provinces) {
    if (statusFilter && p.status !== statusFilter) continue
    if (pulauFilter && p.pulau !== pulauFilter) continue
    set.add(p.kode_bps)
  }
  return set
}

function countByStatus(provinces: ProvinceRecord[]) {
  const counts = { surplus: 0, balanced: 0, defisit: 0 }
  for (const p of provinces) {
    if (p.status === "surplus" || p.status === "balanced" || p.status === "defisit") {
      counts[p.status] += 1
    }
  }
  return counts
}

function useIsMdUp(): boolean {
  const [isMd, setIsMd] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(min-width: 768px)").matches : true,
  )

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)")
    const onChange = (e: MediaQueryListEvent) => setIsMd(e.matches)
    mq.addEventListener("change", onChange)
    return () => mq.removeEventListener("change", onChange)
  }, [])

  return isMd
}

function LayerSegmenControl({
  activeLayer,
  onSelectLayer,
  canCompare,
  compareMode,
  onToggleCompare,
}: {
  activeLayer: MapLayerId
  onSelectLayer: (layer: Exclude<MapLayerId, "kepadatan">) => void
  canCompare?: boolean
  compareMode?: boolean
  onToggleCompare?: () => void
}) {
  return (
    <div
      aria-label="Pilih layer peta"
      className="flex items-center gap-1"
      role="radiogroup"
    >
      {LAYER_OPTIONS.map((opt) => {
        const active = activeLayer === opt.id
        return (
          <button
            aria-checked={active}
            className={cn(
              "rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors duration-150",
              active
                ? "bg-accent-lime font-semibold text-accent-lime-foreground"
                : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
            )}
            key={opt.id}
            onClick={() => onSelectLayer(opt.id)}
            role="radio"
            type="button"
          >
            {opt.label}
          </button>
        )
      })}

      {canCompare && onToggleCompare ? (
        <button
          aria-pressed={compareMode}
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors duration-150",
            compareMode
              ? "bg-accent-lime font-semibold text-accent-lime-foreground"
              : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
          )}
          onClick={onToggleCompare}
          type="button"
        >
          <Columns2 aria-hidden="true" className="size-3.5" />
          <span>Bandingkan</span>
        </button>
      ) : null}
    </div>
  )
}

interface CompareMapPanelProps {
  panelId: "a" | "b"
  label: string
  year: number
  availableYears: number[]
  activeLayer: MapLayerId
  basemap: BasemapId
  statusFilter: StatusProvinsi | ""
  pulauFilter: string
  selectedCode: string | null
  showCentroidLabels: boolean
  geoData: ProvinceGeoJSON | undefined
  geoLoading: boolean
  geoError: unknown
  hetByCode?: Map<string, HetProvinceItem>
  focusTarget: MapFocusTarget | null
  syncView: MapViewState | null
  onViewChange: (view: MapViewState) => void
  onChangeYear: (tahun: number) => void
  onSelectProvince: (kodeBps: string, year: number, panelProvinces: ProvinceRecord[]) => void
  onResetView: () => void
  onRetryGeo: () => void
  onBasemapChange: (val: BasemapId) => void
}

function CompareMapPanel({
  panelId,
  label,
  year,
  availableYears,
  activeLayer,
  basemap,
  statusFilter,
  pulauFilter,
  selectedCode,
  showCentroidLabels,
  geoData,
  geoLoading,
  geoError,
  hetByCode,
  focusTarget,
  syncView,
  onViewChange,
  onChangeYear,
  onSelectProvince,
  onResetView,
  onRetryGeo,
  onBasemapChange,
}: CompareMapPanelProps) {
  const provincesQuery = useMapProvinces(year)
  const layerQuery = useMapLayer(activeLayer, year, provincesQuery.data, hetByCode)

  const provinces = provincesQuery.data ?? []
  const { byCode } = provincesQuery

  const matchingCodes = useMemo(
    () => buildMatchingCodes(provinces, statusFilter, pulauFilter),
    [provinces, statusFilter, pulauFilter],
  )
  const counts = useMemo(() => countByStatus(provinces), [provinces])

  const panelError = geoError || provincesQuery.error || layerQuery.error

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
        <div className="flex items-center gap-2">
          <Badge className="text-xs" variant={panelId === "a" ? "secondary" : "default"}>
            {label}
          </Badge>
          <label className="flex items-center gap-1.5 text-xs">
            <span className="sr-only">Pilih {label}</span>
            <select
              aria-label={`Pilih tahun untuk peta ${label}`}
              className="h-8 rounded-lg border bg-background px-2.5 text-xs font-medium text-foreground"
              onChange={(e) => onChangeYear(Number(e.target.value))}
              value={year}
            >
              {availableYears.map((t) => (
                <option key={t} value={t}>
                  Tahun {t}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px] tabular-nums">
          <Badge className={tampilanStatus("surplus").kelas} variant="outline">
            Surplus {counts.surplus}
          </Badge>
          <Badge className={tampilanStatus("balanced").kelas} variant="outline">
            Seimbang {counts.balanced}
          </Badge>
          <Badge className={tampilanStatus("defisit").kelas} variant="outline">
            Defisit {counts.defisit}
          </Badge>
        </div>
      </div>

      <div className="p-3">
        {panelError ? (
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertTitle>Gagal memuat peta {label}</AlertTitle>
            <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
              <span>
                {panelError instanceof Error
                  ? panelError.message
                  : "Terjadi kesalahan saat memuat peta."}
              </span>
              <Button
                onClick={() => {
                  onRetryGeo()
                  void provincesQuery.refetch()
                  void layerQuery.refetch()
                }}
                size="sm"
                type="button"
                variant="outline"
              >
                Coba lagi
              </Button>
            </AlertDescription>
          </Alert>
        ) : geoLoading || provincesQuery.isLoading || !geoData ? (
          <Skeleton className="h-[440px] w-full rounded-xl" />
        ) : (
          <BaseMap
            ariaLabel={`Peta ${label} tahun ${year}`}
            basemap={basemap}
            className="h-[440px] w-full lg:h-[520px]"
            focusTarget={focusTarget}
            onBasemapChange={onBasemapChange}
            onResetView={onResetView}
            onViewChange={onViewChange}
            overlay={<MapLegend layerData={layerQuery.data} />}
            showBasemapSelector={panelId === "b"}
            syncView={syncView}
          >
            <ProvinceLayer
              geoData={geoData}
              hetByCode={hetByCode}
              layerData={layerQuery.data}
              matchingCodes={matchingCodes}
              onSelectProvince={(kode) => onSelectProvince(kode, year, provinces)}
              provincesByCode={byCode}
              selectedCode={selectedCode}
              showCentroidLabels={showCentroidLabels}
            />
          </BaseMap>
        )}
      </div>
    </div>
  )
}

export function PetaPage() {
  const { tahun } = useTahun()
  const [searchParams, setSearchParams] = useSearchParams()
  const isMdUp = useIsMdUp()

  const metaYearsQuery = useQuery({
    queryKey: ["meta-years"],
    queryFn: () => apiGet<MetaYears>("/meta/years"),
    staleTime: 5 * 60 * 1000,
  })

  const availableYears = useMemo(
    () => (metaYearsQuery.data?.tahun ?? []).map((t) => t.tahun).sort((a, b) => a - b),
    [metaYearsQuery.data],
  )
  const canCompare = metaYearsQuery.data?.butuh_minimal_2_tahun === false
  const compareMode = canCompare && searchParams.get("compare") === "1"

  const activeYear = tahun ?? metaYearsQuery.data?.tahun_terbaru ?? 2025
  const activeLayer = parseLayerParam(searchParams.get("layer"))
  const selectedCode = searchParams.get("prov")
  const statusFilter = parseStatusParam(searchParams.get("status"))
  const pulauFilter = searchParams.get("pulau") ?? ""

  const defaultTahunA =
    availableYears.length >= 2 ? availableYears[availableYears.length - 2] : activeYear
  const defaultTahunB =
    availableYears.length >= 2 ? availableYears[availableYears.length - 1] : activeYear

  const tahunA = parseCompareYear(searchParams.get("tahun_a"), availableYears, defaultTahunA)
  const tahunB = parseCompareYear(searchParams.get("tahun_b"), availableYears, defaultTahunB)

  const [basemap, setBasemap] = useState<BasemapId>(BASEMAP_DEFAULT)
  const [showCentroidLabels, setShowCentroidLabels] = useState(false)
  const [hasInteracted, setHasInteracted] = useState(false)
  const [filterOpen, setFilterOpen] = useState(false)
  const [focusTarget, setFocusTarget] = useState<MapFocusTarget | null>(null)
  const [viewSync, setViewSync] = useState<{
    source: "a" | "b"
    view: MapViewState
  } | null>(null)
  const [compareDetailYear, setCompareDetailYear] = useState<number | null>(null)

  const geoQuery = useProvincesGeoJSON()
  const hetQuery = useHetProvinces()
  const provincesQuery = useMapProvinces(activeYear)
  const layerQuery = useMapLayer(activeLayer, activeYear, provincesQuery.data, hetQuery.byCode)

  const detailProvincesQuery = useMapProvinces(
    compareMode ? (compareDetailYear ?? tahunB) : activeYear,
  )

  const provinces = provincesQuery.data ?? []
  const { byCode, pulauList } = provincesQuery

  const updateParam = useCallback(
    (updates: Record<string, string | null>) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          for (const [k, v] of Object.entries(updates)) {
            if (!v) next.delete(k)
            else next.set(k, v)
          }
          return next
        },
        { replace: true },
      )
    },
    [setSearchParams],
  )

  const handleToggleCompare = () => {
    if (!canCompare) return
    if (compareMode) {
      setViewSync(null)
      setCompareDetailYear(null)
      updateParam({ compare: null, tahun_a: null, tahun_b: null })
    } else {
      updateParam({
        compare: "1",
        tahun_a: String(defaultTahunA),
        tahun_b: String(defaultTahunB),
      })
    }
  }

  const handleSelectProvince = useCallback(
    (kodeBps: string | null, shouldFocus = false) => {
      if (kodeBps) setHasInteracted(true)
      updateParam({ prov: kodeBps })
      if (kodeBps && shouldFocus) {
        const rec = byCode.get(kodeBps)
        if (rec) {
          setFocusTarget({ lat: rec.lat, lng: rec.lng, zoom: 6.5, nonce: Date.now() })
        }
      }
    },
    [byCode, updateParam],
  )

  const handleCompareSelectProvince = useCallback(
    (kodeBps: string, year: number, panelProvinces: ProvinceRecord[]) => {
      setHasInteracted(true)
      setCompareDetailYear(year)
      updateParam({ prov: kodeBps })
      const rec = panelProvinces.find((p) => p.kode_bps === kodeBps) ?? byCode.get(kodeBps)
      if (rec) {
        setFocusTarget({ lat: rec.lat, lng: rec.lng, zoom: 6.5, nonce: Date.now() })
      }
    },
    [byCode, updateParam],
  )

  const handleSearchSelect = useCallback(
    (province: ProvinceRecord) => {
      handleSelectProvince(province.kode_bps, true)
      setFilterOpen(false)
    },
    [handleSelectProvince],
  )

  const matchingCodes = useMemo(
    () => buildMatchingCodes(provinces, statusFilter, pulauFilter),
    [provinces, statusFilter, pulauFilter],
  )

  const summaryCounts = useMemo(() => countByStatus(provinces), [provinces])

  const detailSource = compareMode ? detailProvincesQuery : provincesQuery
  const selectedProvince = selectedCode ? detailSource.byCode.get(selectedCode) ?? null : null
  const selectedHetInfo = selectedProvince ? hetQuery.byCode.get(selectedProvince.kode_bps) : undefined
  const detailSummaryCounts = useMemo(
    () => (compareMode ? countByStatus(detailSource.data ?? []) : summaryCounts),
    [compareMode, detailSource.data, summaryCounts],
  )
  const detailYear = compareMode ? (compareDetailYear ?? tahunB) : tahun

  const hasFilter = Boolean(statusFilter || pulauFilter)
  const isLoading = geoQuery.isLoading || provincesQuery.isLoading
  const error = geoQuery.error || provincesQuery.error || layerQuery.error

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <LimitationBanner />

      {/* Bar Kontrol: 1 baris di atas peta pada >= 900px, tombol Filter pada < 900px */}
      <div className="border-b bg-card px-4 py-2.5 sm:px-6">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2">
          {/* Desktop (>= 900px): 1 baris kontrol penuh */}
          <div className="hidden min-[900px]:flex w-full items-center justify-between gap-3">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <ProvinceSearch
                className="w-52 shrink-0"
                onSelect={handleSearchSelect}
                provinces={provinces}
                selectedCode={selectedCode}
              />

              <select
                aria-label="Filter status provinsi"
                className="h-9 rounded-full border bg-background px-3 text-xs font-medium text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                onChange={(e) => updateParam({ status: e.target.value || null })}
                value={statusFilter}
              >
                <option value="">Semua status</option>
                {SEMUA_STATUS.map((st) => (
                  <option key={st} value={st}>
                    {tampilanStatus(st).label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter pulau"
                className="h-9 max-w-[160px] rounded-full border bg-background px-3 text-xs font-medium text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                onChange={(e) => updateParam({ pulau: e.target.value || null })}
                value={pulauFilter}
              >
                <option value="">Semua pulau</option>
                {pulauList.map((pulau) => (
                  <option key={pulau} value={pulau}>
                    {pulau}
                  </option>
                ))}
              </select>

              {hasFilter ? (
                <Button
                  aria-label="Reset filter peta"
                  className="h-9 gap-1 rounded-full px-2.5 text-xs"
                  onClick={() => updateParam({ status: null, pulau: null })}
                  size="sm"
                  type="button"
                  variant="ghost"
                >
                  <RotateCcw aria-hidden="true" className="size-3" />
                  Reset
                </Button>
              ) : null}
            </div>

            <div aria-hidden="true" className="h-5 w-px shrink-0 bg-border" />

            <div className="flex shrink-0 items-center gap-2">
              <LayerSegmenControl
                activeLayer={activeLayer}
                canCompare={canCompare}
                compareMode={compareMode}
                onSelectLayer={(id) => updateParam({ layer: id === "status" ? null : id })}
                onToggleCompare={handleToggleCompare}
              />

              <button
                aria-checked={showCentroidLabels}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium whitespace-nowrap transition-colors duration-150",
                  showCentroidLabels
                    ? "border-transparent bg-accent-lime font-semibold text-accent-lime-foreground"
                    : "border-border bg-background text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                )}
                onClick={() => setShowCentroidLabels((v) => !v)}
                role="switch"
                type="button"
              >
                <Tag aria-hidden="true" className="size-3.5" />
                <span>Label Nilai</span>
              </button>
            </div>
          </div>

          {/* Mobile / Tablet (< 900px): Pencarian + Tombol Filter */}
          <div className="flex min-[900px]:hidden w-full items-center gap-2">
            <ProvinceSearch
              className="min-w-0 flex-1"
              onSelect={handleSearchSelect}
              provinces={provinces}
              selectedCode={selectedCode}
            />

            <Sheet onOpenChange={setFilterOpen} open={filterOpen}>
              <SheetTrigger asChild>
                <Button className="h-9 shrink-0 gap-1.5 rounded-full" size="sm" variant="outline">
                  <SlidersHorizontal aria-hidden="true" className="size-3.5" />
                  <span>Filter</span>
                  {hasFilter || activeLayer !== "status" ? (
                    <Badge className="ml-0.5 size-4 justify-center rounded-full p-0 text-[10px]">
                      •
                    </Badge>
                  ) : null}
                </Button>
              </SheetTrigger>
              <SheetContent className="overflow-y-auto" side="bottom">
                <SheetHeader>
                  <SheetTitle>Filter &amp; Layer Peta</SheetTitle>
                  <SheetDescription>Atur status, pulau, dan layer data peta.</SheetDescription>
                </SheetHeader>
                <div className="mt-4 space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="space-y-1 text-xs">
                      <span className="font-medium text-muted-foreground">Status Neraca</span>
                      <select
                        className="h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground"
                        onChange={(e) => updateParam({ status: e.target.value || null })}
                        value={statusFilter}
                      >
                        <option value="">Semua status</option>
                        {SEMUA_STATUS.map((st) => (
                          <option key={st} value={st}>
                            {tampilanStatus(st).label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="space-y-1 text-xs">
                      <span className="font-medium text-muted-foreground">Pulau</span>
                      <select
                        className="h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground"
                        onChange={(e) => updateParam({ pulau: e.target.value || null })}
                        value={pulauFilter}
                      >
                        <option value="">Semua pulau</option>
                        {pulauList.map((pulau) => (
                          <option key={pulau} value={pulau}>
                            {pulau}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-xs font-medium text-muted-foreground">Layer Data</span>
                    <div className="flex flex-wrap gap-2">
                      {LAYER_OPTIONS.map((opt) => (
                        <Button
                          key={opt.id}
                          onClick={() =>
                            updateParam({ layer: opt.id === "status" ? null : opt.id })
                          }
                          size="sm"
                          type="button"
                          variant={activeLayer === opt.id ? "default" : "outline"}
                        >
                          {opt.label}
                        </Button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 border-t pt-3">
                    <Button
                      aria-pressed={showCentroidLabels}
                      onClick={() => setShowCentroidLabels((v) => !v)}
                      size="sm"
                      type="button"
                      variant={showCentroidLabels ? "default" : "outline"}
                    >
                      <Tag aria-hidden="true" className="mr-1.5 size-3.5" />
                      Label Nilai
                    </Button>
                    {hasFilter ? (
                      <Button
                        onClick={() => updateParam({ status: null, pulau: null })}
                        size="sm"
                        type="button"
                        variant="ghost"
                      >
                        Reset Filter
                      </Button>
                    ) : null}
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>

      {/* Mode Banding 2 Tahun (?compare=1) */}
      {compareMode ? (
        <div className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 sm:px-6">
          <div className="grid gap-4 lg:grid-cols-2">
            <CompareMapPanel
              activeLayer={activeLayer}
              availableYears={availableYears}
              basemap={basemap}
              focusTarget={focusTarget}
              geoData={geoQuery.data}
              geoError={geoQuery.error}
              geoLoading={geoQuery.isLoading}
              hetByCode={hetQuery.byCode}
              label="Tahun A"
              onBasemapChange={setBasemap}
              onChangeYear={(nextA) => updateParam({ tahun_a: String(nextA) })}
              onResetView={() => setFocusTarget(null)}
              onRetryGeo={() => void geoQuery.refetch()}
              onSelectProvince={handleCompareSelectProvince}
              onViewChange={(view) => setViewSync({ source: "a", view })}
              panelId="a"
              pulauFilter={pulauFilter}
              selectedCode={selectedCode}
              showCentroidLabels={showCentroidLabels}
              statusFilter={statusFilter}
              syncView={viewSync?.source === "b" ? viewSync.view : null}
              year={tahunA}
            />

            <CompareMapPanel
              activeLayer={activeLayer}
              availableYears={availableYears}
              basemap={basemap}
              focusTarget={null}
              geoData={geoQuery.data}
              geoError={geoQuery.error}
              geoLoading={geoQuery.isLoading}
              hetByCode={hetQuery.byCode}
              label="Tahun B"
              onBasemapChange={setBasemap}
              onChangeYear={(nextB) => updateParam({ tahun_b: String(nextB) })}
              onResetView={() => setFocusTarget(null)}
              onRetryGeo={() => void geoQuery.refetch()}
              onSelectProvince={handleCompareSelectProvince}
              onViewChange={(view) => setViewSync({ source: "b", view })}
              panelId="b"
              pulauFilter={pulauFilter}
              selectedCode={selectedCode}
              showCentroidLabels={showCentroidLabels}
              statusFilter={statusFilter}
              syncView={viewSync?.source === "a" ? viewSync.view : null}
              year={tahunB}
            />
          </div>

          {selectedProvince && isMdUp ? (
            <ProvinceDetailPanel
              hetInfo={selectedHetInfo}
              onClose={() => handleSelectProvince(null)}
              province={selectedProvince}
              summaryCounts={detailSummaryCounts}
              tahun={detailYear}
              totalProvinces={(detailSource.data ?? []).length}
            />
          ) : null}
        </div>
      ) : error ? (
        <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertTitle>Gagal memuat data peta</AlertTitle>
            <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
              <span>
                {error instanceof Error ? error.message : "Terjadi kesalahan saat memuat peta."}
              </span>
              <Button
                onClick={() => {
                  void geoQuery.refetch()
                  void provincesQuery.refetch()
                  void layerQuery.refetch()
                }}
                size="sm"
                type="button"
                variant="outline"
              >
                Coba lagi
              </Button>
            </AlertDescription>
          </Alert>
        </div>
      ) : isLoading || !geoQuery.data ? (
        <div className="relative flex flex-1 p-4 sm:p-6">
          <Skeleton className="h-[72svh] w-full flex-1 rounded-2xl lg:h-full lg:min-h-[480px]" />
        </div>
      ) : (
        /* Kanvas Penuh — Peta memakai seluruh lebar, panel detail hanya muncul saat diklik */
        <div className="relative flex min-h-0 flex-1 flex-col">
          <div className="relative h-[74svh] min-h-[480px] w-full flex-1 overflow-hidden lg:h-full">
            <BaseMap
              ariaLabel={`Peta sebaran surplus, seimbang, dan defisit beras ${provinces.length} provinsi tahun ${activeYear}`}
              basemap={basemap}
              className="h-full w-full"
              focusTarget={focusTarget}
              hideDefaultBorder
              onBasemapChange={setBasemap}
              onResetView={() => setFocusTarget(null)}
              showBasemapSelector
              overlay={
                <>
                  {/* Chip instruksi kecil: hilang setelah klik pertama */}
                  {!hasInteracted && !selectedProvince ? (
                    <div className="pointer-events-none absolute top-3 left-1/2 z-[450] -translate-x-1/2">
                      <div className="inline-flex items-center gap-1.5 rounded-full border border-(--hud-border) bg-(--hud-bg) px-3 py-1.5 text-xs font-medium text-foreground shadow-(--hud-shadow) backdrop-blur-md">
                        <MousePointerClick aria-hidden="true" className="size-3.5 text-primary" />
                        <span>Klik provinsi di peta untuk melihat detail</span>
                      </div>
                    </div>
                  ) : null}

                  {/* Legenda kecil kiri bawah */}
                  <MapLegend layerData={layerQuery.data} />

                  {/* Panel detail kanan: HANYA muncul saat provinsi diklik (desktop >= 768px) */}
                  {selectedProvince && isMdUp ? (
                    <aside
                      aria-label="Detail provinsi terpilih"
                      className="pointer-events-auto absolute top-14 right-3 bottom-16 z-[460] w-[360px] max-w-[calc(100%-1.5rem)] overflow-y-auto rounded-2xl"
                    >
                      <ProvinceDetailPanel
                        floating
                        hetInfo={selectedHetInfo}
                        onClose={() => handleSelectProvince(null)}
                        province={selectedProvince}
                        summaryCounts={summaryCounts}
                        tahun={tahun}
                        totalProvinces={provinces.length}
                      />
                    </aside>
                  ) : null}
                </>
              }
            >
              <ProvinceLayer
                geoData={geoQuery.data}
                hetByCode={hetQuery.byCode}
                layerData={layerQuery.data}
                matchingCodes={matchingCodes}
                onSelectProvince={(kode) => handleSelectProvince(kode, true)}
                provincesByCode={byCode}
                selectedCode={selectedCode}
                showCentroidLabels={showCentroidLabels}
              />
            </BaseMap>
          </div>
        </div>
      )}

      {/* Bottom sheet detail provinsi untuk layar < 768 px */}
      <Sheet
        onOpenChange={(open) => {
          if (!open) handleSelectProvince(null)
        }}
        open={!isMdUp && Boolean(selectedProvince)}
      >
        <SheetContent className="max-h-[82svh] overflow-y-auto rounded-t-2xl p-0" side="bottom">
          <SheetHeader className="sr-only">
            <SheetTitle>{selectedProvince?.provinsi ?? "Detail Provinsi"}</SheetTitle>
            <SheetDescription>Ringkasan neraca beras provinsi terpilih</SheetDescription>
          </SheetHeader>
          <ProvinceDetailPanel
            hetInfo={selectedHetInfo}
            inDrawer
            onClose={() => handleSelectProvince(null)}
            province={selectedProvince}
            summaryCounts={detailSummaryCounts}
            tahun={detailYear}
            totalProvinces={(detailSource.data ?? []).length}
          />
        </SheetContent>
      </Sheet>
    </div>
  )
}
