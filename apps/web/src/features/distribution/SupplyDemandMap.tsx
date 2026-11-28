import { useMemo, useState, type ReactNode } from "react"
import { AlertCircle, ArrowRight, Compass, ExternalLink, Ruler } from "lucide-react"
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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import type { RecommendationItem } from "@/features/distribution/distributionData"
import {
  buildLayerFromProvinces,
  type ProvinceGeoJSON,
  type ProvinceRecord,
} from "@/features/map/mapData"
import { formatAngka, formatKm, formatPersen, formatTon } from "@/lib/format"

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

  const tahunSuffix = tahunParam ? `?tahun=${tahunParam}` : ""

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
  const senderProvince = selectedFlow ? provincesByCode.get(selectedFlow.dari_kode) : undefined
  const receiverProvince = selectedFlow ? provincesByCode.get(selectedFlow.ke_kode) : undefined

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
                  <div className="pointer-events-auto absolute inset-x-3 top-3 z-[460] max-w-[calc(100%-4.25rem)] rounded-2xl border border-(--hud-border) bg-(--hud-bg) px-3.5 py-2.5 shadow-(--hud-shadow) backdrop-blur-md sm:right-auto sm:max-w-[310px]">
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

            <div className="flex flex-wrap items-center justify-between gap-2 border-t bg-card px-4 py-2 text-xs text-muted-foreground sm:px-6">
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
          </>
        )}
      </div>

      {/* Sheet Detail Alur Terpilih */}
      <Sheet
        onOpenChange={(open) => {
          if (!open) setSelectedFlowKey(null)
        }}
        open={Boolean(selectedFlow)}
      >
        <SheetContent className="flex flex-col overflow-y-auto sm:max-w-md" side="right">
          {selectedFlow ? (
            <>
              <SheetHeader className="border-b pb-4">
                <div className="flex flex-wrap items-center gap-2 pr-6">
                  <Badge className="rounded-full tabular-nums" variant="secondary">
                    Alur #{selectedFlow.urutan}
                  </Badge>
                  <Badge variant={selectedFlow.satu_pulau ? "secondary" : "outline"}>
                    {selectedFlow.satu_pulau ? "Satu pulau" : "Lintas pulau"}
                  </Badge>
                </div>
                <SheetTitle className="mt-1 flex flex-wrap items-center gap-1.5 font-display text-lg font-bold [overflow-wrap:anywhere]">
                  <span className="min-w-0 [overflow-wrap:anywhere]">{selectedFlow.dari}</span>
                  <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-primary" />
                  <span className="min-w-0 [overflow-wrap:anywhere]">{selectedFlow.ke}</span>
                </SheetTitle>
                <SheetDescription>
                  Detail alokasi potensial tahun {tahun}. Rekomendasi bersifat analitis, bukan
                  rencana logistik operasional.
                </SheetDescription>
              </SheetHeader>

              <div className="flex-1 space-y-4 px-4 py-3">
                {/* Pengirim -> Penerima */}
                <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                  <div className="min-w-0 rounded-xl bg-status-surplus/10 p-3">
                    <div className="text-[11px] font-semibold text-status-surplus-fg">
                      Pemasok (Surplus)
                    </div>
                    <div className="mt-1 text-sm font-bold text-foreground [overflow-wrap:anywhere]">
                      {selectedFlow.dari}
                    </div>
                    <div className="mt-0.5 text-[11px] text-muted-foreground [overflow-wrap:anywhere]">
                      <span className="font-mono">BPS {selectedFlow.dari_kode}</span>
                      {senderProvince ? ` · ${senderProvince.pulau}` : ""}
                    </div>
                  </div>

                  <div className="min-w-0 rounded-xl bg-status-defisit/10 p-3">
                    <div className="text-[11px] font-semibold text-status-defisit-fg">
                      Penerima (Defisit)
                    </div>
                    <div className="mt-1 text-sm font-bold text-foreground [overflow-wrap:anywhere]">
                      {selectedFlow.ke}
                    </div>
                    <div className="mt-0.5 text-[11px] text-muted-foreground [overflow-wrap:anywhere]">
                      <span className="font-mono">BPS {selectedFlow.ke_kode}</span>
                      {receiverProvince ? ` · ${receiverProvince.pulau}` : ""}
                    </div>
                  </div>
                </div>

                {/* Metrik Utama Alur */}
                <div className="grid grid-cols-1 gap-3 border-t pt-3.5 text-xs sm:grid-cols-2">
                  <div className="min-w-0">
                    <div className="text-muted-foreground">Volume Alokasi</div>
                    <div className="mt-0.5 text-base font-bold text-foreground [overflow-wrap:anywhere] tabular-nums">
                      {formatTon(selectedFlow.ton, 2)}
                    </div>
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <Ruler aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
                      <span>Jarak Garis Lurus</span>
                    </div>
                    <div className="mt-0.5 text-base font-bold text-foreground [overflow-wrap:anywhere] tabular-nums">
                      {formatKm(selectedFlow.jarak_km, 1)}
                    </div>
                  </div>

                  <div className="space-y-1.5 border-t pt-3 sm:col-span-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-muted-foreground">Kontribusi Kebutuhan Penerima</span>
                      <span className="font-semibold text-foreground tabular-nums">
                        {formatPersen(selectedFlow.persen_kebutuhan_penerima, 2)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-muted-foreground">Klasifikasi Koneksi</span>
                      <span className="inline-flex items-center gap-1 font-medium text-foreground">
                        <Compass aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
                        {selectedFlow.satu_pulau
                          ? "Satu pulau (klaster sama)"
                          : "Lintas pulau (antar-pulau)"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Penjelasan */}
                {selectedFlow.explanation ? (
                  <div className="space-y-1 rounded-xl bg-muted/45 p-3.5">
                    <div className="text-xs font-semibold text-foreground">Penjelasan Alokasi</div>
                    <p className="text-xs leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">
                      {selectedFlow.explanation}
                    </p>
                  </div>
                ) : null}

                {/* Aksi fokus ke matriks pemasok */}
                {deficitCodes.has(selectedFlow.ke_kode) ? (
                  <Button
                    className="h-auto min-h-9 w-full py-2 text-center whitespace-normal [overflow-wrap:anywhere]"
                    onClick={() => {
                      onSelectDeficitProvince(selectedFlow.ke_kode)
                      onInspectSuppliers?.(selectedFlow.ke_kode)
                      if (
                        receiverProvince &&
                        Number.isFinite(receiverProvince.lat) &&
                        Number.isFinite(receiverProvince.lng)
                      ) {
                        setFocusTarget({
                          lat: receiverProvince.lat,
                          lng: receiverProvince.lng,
                          zoom: 6,
                          nonce: Date.now(),
                        })
                      }
                      setSelectedFlowKey(null)
                    }}
                    type="button"
                    variant="secondary"
                  >
                    Lihat semua kandidat pemasok untuk {selectedFlow.ke}
                  </Button>
                ) : null}
              </div>

              <SheetFooter className="border-t pt-4">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <Button asChild className="min-w-0" size="sm" variant="outline">
                    <Link
                      title={`Analisis ${selectedFlow.dari}`}
                      to={`/analisis/${selectedFlow.dari_kode}${tahunSuffix}`}
                    >
                      <span className="min-w-0 truncate">Analisis {selectedFlow.dari}</span>
                      <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
                    </Link>
                  </Button>
                  <Button asChild className="min-w-0" size="sm" variant="default">
                    <Link
                      title={`Analisis ${selectedFlow.ke}`}
                      to={`/analisis/${selectedFlow.ke_kode}${tahunSuffix}`}
                    >
                      <span className="min-w-0 truncate">Analisis {selectedFlow.ke}</span>
                      <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
                    </Link>
                  </Button>
                </div>
              </SheetFooter>
            </>
          ) : null}
        </SheetContent>
      </Sheet>
    </>
  )
}
