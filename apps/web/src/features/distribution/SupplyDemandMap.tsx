import { useMemo, useState, type ReactNode } from "react"
import { AlertCircle } from "lucide-react"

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
import { Skeleton } from "@/components/ui/skeleton"
import type { RecommendationItem } from "@/features/distribution/distributionData"
import {
  buildLayerFromProvinces,
  type ProvinceGeoJSON,
  type ProvinceRecord,
} from "@/features/map/mapData"
import { formatAngka } from "@/lib/format"

const MAX_MAP_FLOWS = 300

function getFlowKey(
  flow: { urutan: number; dari_kode: string; ke_kode: string },
  index: number,
): string {
  return `${flow.urutan}-${flow.dari_kode}-${flow.ke_kode}-${index}`
}

export interface SupplyDemandMapProps {
  geoData?: ProvinceGeoJSON
  provinces: ProvinceRecord[]
  provincesByCode: Map<string, ProvinceRecord>
  flows: RecommendationItem[]
  deficitCodes: Set<string>
  selectedDeficitCode: string | null
  tahun: number
  tahunParam?: number
  isLoading: boolean
  error?: unknown
  onRetry: () => void
  onSelectDeficitProvince: (kodeBps: string) => void
  onInspectSuppliers?: (kodeBps: string) => void
  rightHudOverlay?: ReactNode
}

export function SupplyDemandMap({
  geoData,
  provinces,
  provincesByCode,
  flows,
  deficitCodes,
  selectedDeficitCode,
  tahun,
  tahunParam,
  isLoading,
  error,
  onRetry,
  onSelectDeficitProvince,
  onInspectSuppliers,
  rightHudOverlay,
}: SupplyDemandMapProps) {
  const [selectedFlowKey, setSelectedFlowKey] = useState<string | null>(null)
  const [focusTarget, setFocusTarget] = useState<MapFocusTarget | null>(null)

  const visibleFlows = useMemo(() => flows.slice(0, MAX_MAP_FLOWS), [flows])
  const isFlowsTruncated = flows.length > MAX_MAP_FLOWS

  const statusLayerData = useMemo(
    () => buildLayerFromProvinces(provinces, "status", tahun),
    [provinces, tahun],
  )

  const matchingCodes = useMemo(() => {
    const set = new Set<string>()
    for (const p of provinces) {
      set.add(p.kode_bps)
    }
    return set
  }, [provinces])

  const selectedFlowIndex = useMemo(() => {
    if (selectedFlowKey === null) return null
    const idx = visibleFlows.findIndex((item, i) => getFlowKey(item, i) === selectedFlowKey)
    return idx >= 0 ? idx : null
  }, [visibleFlows, selectedFlowKey])

  const selectedFlow = selectedFlowIndex !== null ? visibleFlows[selectedFlowIndex] : null

  return (
    <>
      <div className="relative w-full border-b bg-muted/30">
        {error ? (
          <div className="mx-auto max-w-4xl px-4 py-8">
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertTitle>Gagal memuat peta alur distribusi</AlertTitle>
              <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  {error instanceof Error
                    ? error.message
                    : "Terjadi kesalahan saat memuat lapisan peta atau daftar alur."}
                </span>
                <Button onClick={onRetry} size="sm" type="button" variant="outline">
                  Coba lagi
                </Button>
              </AlertDescription>
            </Alert>
          </div>
        ) : isLoading || !geoData ? (
          <div className="p-4">
            <Skeleton className="h-[460px] w-full rounded-2xl lg:h-[560px]" />
          </div>
        ) : (
          <>
            <BaseMap
              ariaLabel="Peta alur alokasi surplus ke defisit antar provinsi Indonesia"
              basemap="auto"
              className="h-[460px] w-full lg:h-[580px]"
              focusTarget={focusTarget}
              hideDefaultBorder
              onResetView={() => setFocusTarget(null)}
              overlay={
                <>
                  {/* Frosted HUD Kiri-Atas: Ringkasan Peta Alur */}
                  <div className="pointer-events-auto absolute inset-x-3 top-3 z-[460] max-w-[calc(100%-4.25rem)] rounded-2xl border border-(--hud-border) bg-(--hud-bg) px-4 py-3 shadow-(--hud-shadow) backdrop-blur-md sm:right-auto sm:max-w-[310px]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="min-w-0 font-display text-xs font-bold tracking-tight text-foreground">
                        Peta Alur Alokasi Surplus ke Defisit
                      </span>
                      <Badge
                        className="shrink-0 rounded-full px-2 py-0 text-[10px] tabular-nums"
                        variant="secondary"
                      >
                        {isFlowsTruncated
                          ? `${formatAngka(visibleFlows.length)}/${formatAngka(flows.length)} alur`
                          : `${formatAngka(flows.length)} alur`}
                      </Badge>
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-muted-foreground">
                      Kurva menghubungkan pusat provinsi pemasok &rarr; penerima (tebal &prop;
                      &radic;ton). Klik garis alur untuk rincian alokasi.
                    </p>
                  </div>

                  <MapLegend layerData={statusLayerData} />

                  {rightHudOverlay}
                </>
              }
            >
              <ProvinceLayer
                geoData={geoData}
                layerData={statusLayerData}
                matchingCodes={matchingCodes}
                onSelectProvince={(kode) => {
                  if (deficitCodes.has(kode)) {
                    onSelectDeficitProvince(kode)
                  }
                }}
                provincesByCode={provincesByCode}
                selectedCode={selectedDeficitCode}
              />
              {visibleFlows.length > 0 ? (
                <FlowLines
                  flows={visibleFlows}
                  onSelectFlow={(flow, idx) => setSelectedFlowKey(getFlowKey(flow, idx))}
                  provincesByCode={provincesByCode}
                  selectedIndex={selectedFlowIndex}
                />
              ) : null}
            </BaseMap>

            <div className="border-t bg-card px-4 py-3 text-xs text-muted-foreground sm:px-6">
              <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-2">
                {flows.length === 0 ? (
                  <span>Belum ada pasangan alur alokasi yang tersedia untuk tahun {tahun}.</span>
                ) : (
                  <>
                    <span>
                      {isFlowsTruncated
                        ? `Menampilkan ${formatAngka(visibleFlows.length)} alur prioritas teratas dari ${formatAngka(flows.length)} total alur di peta.`
                        : "Arah panah menunjukkan alokasi potensial dari pemasok surplus menuju penerima defisit."}
                    </span>
                    <span>
                      Jarak memakai garis lurus antar pusat provinsi (bukan jarak jalan atau laut).
                    </span>
                  </>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Sheet Detail Alur Terpilih */}
      <FlowDetailSheet
        actionLabel={
          selectedFlow && deficitCodes.has(selectedFlow.ke_kode)
            ? `Lihat semua kandidat pemasok untuk ${selectedFlow.ke}`
            : undefined
        }
        description="Detail alokasi potensial tahun {tahun}. Rekomendasi bersifat analitis, bukan rencana logistik operasional."
        flow={selectedFlow}
        onAction={(flowItem, receiver) => {
          onSelectDeficitProvince(flowItem.ke_kode)
          onInspectSuppliers?.(flowItem.ke_kode)
          if (receiver && Number.isFinite(receiver.lat) && Number.isFinite(receiver.lng)) {
            setFocusTarget({
              lat: receiver.lat,
              lng: receiver.lng,
              zoom: 6,
              nonce: Date.now(),
            })
          }
          setSelectedFlowKey(null)
        }}
        onClose={() => setSelectedFlowKey(null)}
        provincesByCode={provincesByCode}
        tahun={tahun}
        tahunParam={tahunParam}
      />
    </>
  )
}
