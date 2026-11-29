import { useCallback, useEffect, useMemo, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { AlertCircle, Columns2, Layers, RotateCcw, Tag } from "lucide-react"
import { useSearchParams } from "react-router-dom"

import { LimitationBanner } from "@/components/layout/LimitationBanner"
import {
  BaseMap,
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
} from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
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

function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(min-width: 1024px)").matches : true,
  )

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)")
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches)
    mq.addEventListener("change", onChange)
    return () => mq.removeEventListener("change", onChange)
  }, [])

  return isDesktop
}

function LayerRadioPills({
  activeLayer,
  onSelectLayer,
  compact = false,
}: {
  activeLayer: MapLayerId
  onSelectLayer: (layer: Exclude<MapLayerId, "kepadatan">) => void
  compact?: boolean
}) {
  return (
    <div
      aria-label="Pilih layer peta"
      className="flex flex-wrap items-center gap-2"
      role="radiogroup"
    >
      {!compact ? (
        <span className="inline-flex items-center gap-1.5 pl-1 text-[11px] font-medium text-muted-foreground">
          <Layers aria-hidden="true" className="size-3.5 text-primary" />
          Layer
        </span>
      ) : null}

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

      <TooltipProvider delayDuration={150}>
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="inline-flex" tabIndex={0}>
              <button
                aria-checked={false}
                aria-disabled="true"
                className="pointer-events-none rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap text-muted-foreground/50"
                disabled
                role="radio"
                type="button"
              >
                Kepadatan Penduduk
              </button>
            </span>
          </TooltipTrigger>
          <TooltipContent>
            Data luas wilayah (km&sup2;) belum tersedia di dataset
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  )
}

function BasemapAndLabelControls({
  basemap,
  onChangeBasemap,
  showCentroidLabels,
  onToggleLabels,
}: {
  basemap: BasemapId
  onChangeBasemap: (val: BasemapId) => void
  showCentroidLabels: boolean
  onToggleLabels: () => void
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <label className="flex items-center gap-1.5">
        <span className="sr-only">Pilih gaya basemap</span>
        <select
          aria-label="Pilih gaya basemap"
          className="h-9 rounded-full border border-(--hud-border) bg-card px-3 text-xs font-medium text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          onChange={(e) => onChangeBasemap(e.target.value as BasemapId)}
          value={basemap}
        >
          <option value="esri-light">Esri Light Gray</option>
          <option value="auto">Otomatis</option>
          <option value="satellite">Esri Satelit</option>
          <option value="esri-dark">Esri Dark Gray</option>
          <option value="osm">OSM</option>
          <option value="minimal">Canvas Polos</option>
        </select>
      </label>

      <button
        aria-checked={showCentroidLabels}
        className={cn(
          "inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors duration-150",
          showCentroidLabels
            ? "border-transparent bg-accent-lime font-semibold text-accent-lime-foreground"
            : "border-(--hud-border) bg-card text-muted-foreground hover:bg-accent hover:text-accent-foreground",
        )}
        onClick={onToggleLabels}
        role="switch"
        type="button"
      >
        <Tag aria-hidden="true" className="size-3.5" />
        <span>Label Nilai</span>
      </button>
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
            onResetView={onResetView}
            onViewChange={onViewChange}
            overlay={<MapLegend layerData={layerQuery.data} />}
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
  const isDesktop = useIsDesktop()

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

  const [basemap, setBasemap] = useState<BasemapId>("esri-light")
  const [showCentroidLabels, setShowCentroidLabels] = useState(false)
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

      {/* Mode Banding 2 Tahun (?compare=1) */}
      {compareMode ? (
        <div className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 sm:px-6">
          <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
            <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0 space-y-1">
                <h1 className="font-display text-2xl leading-[1.2] font-bold tracking-[-0.02em] sm:text-[1.75rem]">
                  Peta Interaktif Keseimbangan Beras
                </h1>
                <p className="text-xs text-muted-foreground sm:text-sm">
                  Perbandingan peta neraca beras tahun {tahunA} dan {tahunB} dengan sinkronisasi
                  zoom &amp; geser.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  aria-pressed={compareMode}
                  className="gap-1.5 rounded-full bg-accent-lime font-semibold text-accent-lime-foreground hover:bg-accent-lime hover:brightness-95"
                  onClick={handleToggleCompare}
                  size="sm"
                  type="button"
                >
                  <Columns2 aria-hidden="true" className="size-3.5" />
                  Mode Banding Tahun
                </Button>
                <Badge className="rounded-full text-xs tabular-nums" variant="secondary">
                  {matchingCodes.size}/{provinces.length} provinsi
                </Badge>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
              <LayerRadioPills
                activeLayer={activeLayer}
                onSelectLayer={(id) => updateParam({ layer: id === "status" ? null : id })}
              />

              <div className="flex flex-wrap items-center gap-2">
                <ProvinceSearch
                  className="w-full sm:w-64"
                  onSelect={handleSearchSelect}
                  provinces={provinces}
                  selectedCode={selectedCode}
                />

                <select
                  aria-label="Filter status provinsi"
                  className="h-8 rounded-full border bg-background px-3 text-xs text-foreground"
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
                  className="h-8 rounded-full border bg-background px-3 text-xs text-foreground"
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
                    className="h-8 gap-1 rounded-full text-xs"
                    onClick={() => updateParam({ status: null, pulau: null })}
                    size="sm"
                    type="button"
                    variant="ghost"
                  >
                    <RotateCcw aria-hidden="true" className="size-3" />
                    Reset filter
                  </Button>
                ) : null}

                <BasemapAndLabelControls
                  basemap={basemap}
                  onChangeBasemap={setBasemap}
                  onToggleLabels={() => setShowCentroidLabels((v) => !v)}
                  showCentroidLabels={showCentroidLabels}
                />
              </div>
            </div>
          </div>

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

          {selectedProvince ? (
            <div className="hidden lg:block">
              <ProvinceDetailPanel
                hetInfo={selectedHetInfo}
                onClose={() => handleSelectProvince(null)}
                province={selectedProvince}
                summaryCounts={detailSummaryCounts}
                tahun={detailYear}
                totalProvinces={(detailSource.data ?? []).length}
              />
            </div>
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
        /* Mode Kanvas Penuh dengan 4 Zona Frosted-Light HUD */
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="relative h-[72svh] min-h-[480px] w-full flex-1 overflow-hidden lg:h-full">
            <BaseMap
              ariaLabel={`Peta sebaran surplus, seimbang, dan defisit beras ${provinces.length} provinsi tahun ${activeYear}`}
              basemap={basemap}
              className="h-full w-full"
              focusTarget={focusTarget}
              hideDefaultBorder
              onResetView={() => setFocusTarget(null)}
              overlay={
                <>
                  {/* Zona 1: Top-Left HUD — Judul, Pencarian, Filter Status/Pulau & Mode Banding */}
                  <div className="pointer-events-auto absolute top-3 left-3 z-[460] w-[calc(100%-4.25rem)] max-w-[356px] space-y-2 rounded-2xl border border-(--hud-border) bg-(--hud-bg) p-3 shadow-(--hud-shadow) backdrop-blur-md lg:w-[min(356px,calc(58%-1.5rem))]">
                    <div className="flex min-w-0 items-center justify-between gap-2">
                      <h1
                        className="min-w-0 truncate font-display text-sm font-bold tracking-tight text-foreground"
                        title="Peta Interaktif Keseimbangan Beras"
                      >
                        Peta Interaktif Keseimbangan Beras
                      </h1>
                      <Badge
                        className="shrink-0 rounded-full px-2 py-0.5 text-[11px] tabular-nums"
                        variant="secondary"
                      >
                        {matchingCodes.size}/{provinces.length}
                      </Badge>
                    </div>

                    <ProvinceSearch
                      className="w-full"
                      onSelect={handleSearchSelect}
                      provinces={provinces}
                      selectedCode={selectedCode}
                    />

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label="Filter status provinsi"
                        className="h-9 min-w-0 flex-1 rounded-lg border border-(--hud-border) bg-card px-2.5 text-xs font-medium text-foreground focus-visible:outline-2 focus-visible:outline-ring lg:h-8"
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
                        className="h-9 min-w-0 flex-1 rounded-lg border border-(--hud-border) bg-card px-2.5 text-xs font-medium text-foreground focus-visible:outline-2 focus-visible:outline-ring lg:h-8"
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
                          className="gap-1 rounded-lg px-2 text-xs"
                          onClick={() => updateParam({ status: null, pulau: null })}
                          size="sm"
                          type="button"
                          variant="ghost"
                        >
                          <RotateCcw aria-hidden="true" className="size-3" />
                          <span className="hidden sm:inline">Reset</span>
                        </Button>
                      ) : null}
                    </div>

                    {canCompare ? (
                      <Button
                        aria-pressed={compareMode}
                        className="w-full justify-center gap-1.5 rounded-xl text-xs"
                        onClick={handleToggleCompare}
                        size="sm"
                        type="button"
                        variant="outline"
                      >
                        <Columns2 aria-hidden="true" className="size-3.5 text-primary" />
                        Mode Banding Tahun
                      </Button>
                    ) : null}
                  </div>

                  {/* Zona 2: Top-Right HUD (Desktop xl+) — Basemap & Label Nilai di kiri tombol Seluruh Indonesia */}
                  <div className="pointer-events-auto absolute top-3 right-44 z-[460] hidden rounded-2xl border border-(--hud-border) bg-(--hud-bg) p-1.5 shadow-(--hud-shadow) backdrop-blur-md xl:flex">
                    <BasemapAndLabelControls
                      basemap={basemap}
                      onChangeBasemap={setBasemap}
                      onToggleLabels={() => setShowCentroidLabels((v) => !v)}
                      showCentroidLabels={showCentroidLabels}
                    />
                  </div>

                  {/* Zona 3: Bottom HUD — MapLegend + Pil Layer dalam flex anti-tabrakan */}
                  <div className="pointer-events-none absolute inset-x-3 bottom-3 z-[460] flex items-end justify-between gap-3 pr-12">
                    <MapLegend inline layerData={layerQuery.data} />

                    <div className="pointer-events-auto hidden rounded-2xl border border-(--hud-border) bg-(--hud-bg) p-1.5 shadow-(--hud-shadow) backdrop-blur-md xl:flex">
                      <LayerRadioPills
                        activeLayer={activeLayer}
                        onSelectLayer={(id) => updateParam({ layer: id === "status" ? null : id })}
                      />
                    </div>
                  </div>

                  {/* Zona 4: Right Floating Inspector Card (Desktop lg+, aman di atas ZoomControl & bar bawah) */}
                  <aside
                    aria-label="Detail provinsi terpilih"
                    className="pointer-events-auto absolute top-14 right-3 bottom-24 z-[460] hidden w-[clamp(280px,36%,360px)] overflow-y-auto rounded-2xl lg:block"
                  >
                    <ProvinceDetailPanel
                      floating
                      hetInfo={selectedHetInfo}
                      onClose={selectedProvince ? () => handleSelectProvince(null) : undefined}
                      province={selectedProvince}
                      summaryCounts={summaryCounts}
                      tahun={tahun}
                      totalProvinces={provinces.length}
                    />
                  </aside>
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

          {/* Kontrol Layer & Basemap untuk layar < lg agar kanvas peta mobile tetap lega */}
          <div className="space-y-2.5 border-t bg-card px-4 py-3 xl:hidden">
            <div className="overflow-x-auto pb-0.5">
              <LayerRadioPills
                activeLayer={activeLayer}
                compact
                onSelectLayer={(id) => updateParam({ layer: id === "status" ? null : id })}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-2.5">
              <BasemapAndLabelControls
                basemap={basemap}
                onChangeBasemap={setBasemap}
                onToggleLabels={() => setShowCentroidLabels((v) => !v)}
                showCentroidLabels={showCentroidLabels}
              />
            </div>
          </div>
        </div>
      )}

      {/* Drawer Bawah (Mobile & Tablet < 1024px) */}
      <Sheet
        onOpenChange={(open) => {
          if (!open) handleSelectProvince(null)
        }}
        open={!isDesktop && Boolean(selectedProvince)}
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
