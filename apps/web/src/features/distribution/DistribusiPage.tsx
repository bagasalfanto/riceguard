import { useCallback, useMemo, useState } from "react"
import { AlertCircle } from "lucide-react"
import { useSearchParams } from "react-router-dom"

import { LimitationBanner } from "@/components/layout/LimitationBanner"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ConnectivityPanel } from "@/features/distribution/ConnectivityPanel"
import { DeficitTable } from "@/features/distribution/DeficitTable"
import { DistanceMatrix } from "@/features/distribution/DistanceMatrix"
import {
  useDistributionOverview,
  useDistributionRecommendations,
  useMapProvinces,
  useProvincesGeoJSON,
} from "@/features/distribution/distributionData"
import { SupplyDemandMap } from "@/features/distribution/SupplyDemandMap"
import { SurplusTable } from "@/features/distribution/SurplusTable"
import { useTahun } from "@/hooks/useTahun"
import { formatAngka, formatPersen, formatTon } from "@/lib/format"
import { cn } from "@/lib/utils"

function clampPct(nilai: number): number {
  if (!Number.isFinite(nilai)) return 0
  return Math.min(100, Math.max(0, nilai))
}

function KpiItem({
  label,
  value,
  hint,
  accentClass,
}: {
  label: string
  value: string
  hint: string
  accentClass?: string
}) {
  return (
    <div className="min-w-0 rounded-xl border bg-background/60 px-4 py-3">
      <div className="text-[11px] font-medium text-muted-foreground">{label}</div>
      <div
        className={cn(
          "mt-0.5 text-base font-bold tracking-tight [overflow-wrap:anywhere] tabular-nums sm:text-lg",
          accentClass,
        )}
      >
        {value}
      </div>
      <div
        className="mt-0.5 truncate text-[11px] text-muted-foreground tabular-nums"
        title={hint}
      >
        {hint}
      </div>
    </div>
  )
}

export function DistribusiPage() {
  const { tahun } = useTahun()
  const [searchParams, setSearchParams] = useSearchParams()
  const [deckTab, setDeckTab] = useState<"surplus" | "defisit" | "matriks">("surplus")

  const overviewQuery = useDistributionOverview(tahun)
  const activeYear = overviewQuery.data?.tahun ?? tahun ?? 2025

  const recommendationsQuery = useDistributionRecommendations(activeYear)
  const geoQuery = useProvincesGeoJSON()
  const mapProvincesQuery = useMapProvinces(activeYear)

  const overview = overviewQuery.data
  const recommendations = recommendationsQuery.data?.items ?? []
  const recSummary = recommendationsQuery.data?.ringkasan

  const deficitCodes = useMemo(() => {
    const set = new Set<string>()
    for (const d of overview?.defisit ?? []) set.add(d.kode_bps)
    return set
  }, [overview?.defisit])

  const urlDeficit = searchParams.get("defisit")
  const selectedDeficitCode = useMemo(() => {
    const list = overview?.defisit ?? []
    if (list.length === 0) return ""
    if (urlDeficit && deficitCodes.has(urlDeficit)) return urlDeficit
    return list[0].kode_bps
  }, [overview?.defisit, urlDeficit, deficitCodes])

  const handleSelectDeficit = useCallback(
    (kodeBps: string) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          if (!kodeBps) next.delete("defisit")
          else next.set("defisit", kodeBps)
          return next
        },
        { replace: true },
      )
    },
    [setSearchParams],
  )

  const handleInspectSuppliers = useCallback(
    (kodeBps: string) => {
      handleSelectDeficit(kodeBps)
      setDeckTab("matriks")
      window.setTimeout(() => {
        document.getElementById("dek-analitik")?.scrollIntoView({ behavior: "smooth" })
      }, 60)
    },
    [handleSelectDeficit],
  )

  const connectivityCounts = useMemo(() => {
    let satu = 0
    let lintas = 0
    for (const item of recommendations) {
      if (item.satu_pulau) satu += 1
      else lintas += 1
    }
    return { satu, lintas }
  }, [recommendations])

  if (overviewQuery.error) {
    return (
      <div className="flex flex-1 flex-col">
        <LimitationBanner />
        <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertTitle>Gagal memuat analisis distribusi</AlertTitle>
            <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
              <span>
                {overviewQuery.error instanceof Error
                  ? overviewQuery.error.message
                  : "Terjadi kesalahan saat menghubungi API distribusi."}
              </span>
              <Button
                onClick={() => void overviewQuery.refetch()}
                size="sm"
                type="button"
                variant="outline"
              >
                Coba lagi
              </Button>
            </AlertDescription>
          </Alert>
        </div>
      </div>
    )
  }

  if (overviewQuery.isLoading || !overview) {
    return (
      <div className="flex flex-1 flex-col">
        <LimitationBanner />
        <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6">
          <div className="space-y-2">
            <Skeleton className="h-8 w-72" />
            <Skeleton className="h-4 w-full max-w-xl" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {[0, 1, 2, 3, 4].map((idx) => (
              <Skeleton className="h-20 w-full rounded-xl" key={idx} />
            ))}
          </div>
          <Skeleton className="h-[520px] w-full rounded-2xl" />
          <Skeleton className="h-96 w-full rounded-xl" />
        </div>
      </div>
    )
  }

  const { ringkasan, surplus, defisit, version } = overview
  const surplusUsedPct = clampPct(
    Number.isFinite(ringkasan.total_surplus_ton) &&
      ringkasan.total_surplus_ton > 0 &&
      Number.isFinite(ringkasan.total_terpakai_ton)
      ? (ringkasan.total_terpakai_ton / ringkasan.total_surplus_ton) * 100
      : 0,
  )
  const surplusRemainingPct = clampPct(
    Number.isFinite(ringkasan.total_surplus_ton) &&
      ringkasan.total_surplus_ton > 0 &&
      Number.isFinite(ringkasan.total_sisa_ton)
      ? (ringkasan.total_sisa_ton / ringkasan.total_surplus_ton) * 100
      : 0,
  )

  const mapError = geoQuery.error ?? mapProvincesQuery.error
  const mapLoading = geoQuery.isLoading || mapProvincesQuery.isLoading

  return (
    <div className="flex flex-1 flex-col">
      <LimitationBanner />

      {/* Header & Ringkasan KPI 5 Kolom */}
      <section aria-label="Ringkasan analisis pasokan dan distribusi" className="border-b bg-card px-4 py-6 sm:px-6">
        <div className="mx-auto w-full max-w-7xl space-y-5">
          <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0 space-y-1">
              <h1 className="font-display text-2xl leading-[1.2] font-bold tracking-[-0.02em] sm:text-[1.75rem]">
                Analisis Pasokan &amp; Distribusi
              </h1>
              <p className="text-sm text-muted-foreground">
                Pemetaan alur alokasi potensial dari {surplus.length} provinsi surplus ke{" "}
                {defisit.length} provinsi defisit tahun {activeYear} berdasarkan jarak garis lurus
                (provinsi berstatus Seimbang dikecualikan).
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <Badge className="rounded-full text-xs tabular-nums" variant="secondary">
                Tahun {activeYear} &middot; v{version.version_no}
              </Badge>
              <Badge className="rounded-full text-xs tabular-nums" variant="outline">
                {surplus.length} surplus &middot; {defisit.length} defisit
              </Badge>
            </div>
          </header>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <KpiItem
              accentClass="text-status-surplus-fg"
              hint={`Dari ${surplus.length} provinsi surplus`}
              label="Total Surplus"
              value={formatTon(ringkasan.total_surplus_ton)}
            />
            <KpiItem
              hint={`${formatPersen(surplusUsedPct, 1)} dari total surplus`}
              label="Dialokasikan"
              value={formatTon(ringkasan.total_terpakai_ton)}
            />
            <KpiItem
              hint={`${formatPersen(surplusRemainingPct, 1)} cadangan surplus`}
              label="Sisa Surplus"
              value={formatTon(ringkasan.total_sisa_ton)}
            />
            <KpiItem
              accentClass={
                Number.isFinite(ringkasan.persen_defisit_tertutup) &&
                ringkasan.persen_defisit_tertutup >= 100
                  ? "text-status-surplus-fg"
                  : "text-status-balanced-fg"
              }
              hint={`${formatTon(ringkasan.total_terpenuhi_ton)} / ${formatTon(ringkasan.total_defisit_ton)}`}
              label="Defisit Tertutup"
              value={formatPersen(ringkasan.persen_defisit_tertutup, 1)}
            />
            <KpiItem
              hint={
                recommendations.length > 0
                  ? `${connectivityCounts.satu} satu pulau · ${connectivityCounts.lintas} lintas pulau`
                  : `${defisit.length} provinsi penerima`
              }
              label="Pasangan Alur"
              value={`${formatAngka(ringkasan.jumlah_pasangan)} alur`}
            />
          </div>
        </div>
      </section>

      {/* Kanvas Peta Alur Alokasi Penuh + Overlay Frosted HUD Konektivitas (lg+) */}
      <section aria-label="Peta alur alokasi dan konektivitas pulau">
        {recommendationsQuery.error && !mapError ? (
          <div className="border-b bg-card px-4 py-3 sm:px-6">
            <div className="mx-auto w-full max-w-7xl">
              <Alert variant="destructive">
                <AlertCircle aria-hidden="true" />
                <AlertTitle>Alur rekomendasi distribusi gagal dimuat</AlertTitle>
                <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    {recommendationsQuery.error instanceof Error
                      ? recommendationsQuery.error.message
                      : "Peta provinsi tetap ditampilkan, namun alur alokasi gagal dimuat."}
                  </span>
                  <Button
                    onClick={() => void recommendationsQuery.refetch()}
                    size="sm"
                    type="button"
                    variant="outline"
                  >
                    Coba lagi
                  </Button>
                </AlertDescription>
              </Alert>
            </div>
          </div>
        ) : null}

        <div className="mx-auto grid w-full max-w-7xl gap-4 px-4 py-6 sm:px-6 lg:grid-cols-3 lg:items-start">
          <div className="min-w-0 overflow-hidden rounded-xl border bg-card lg:col-span-2">
            <SupplyDemandMap
              deficitCodes={deficitCodes}
              error={mapError}
              flows={recommendations}
              geoData={geoQuery.data}
              isLoading={mapLoading}
              onInspectSuppliers={handleInspectSuppliers}
              onRetry={() => {
                void geoQuery.refetch()
                void mapProvincesQuery.refetch()
                if (recommendationsQuery.error) {
                  void recommendationsQuery.refetch()
                }
              }}
              onSelectDeficitProvince={handleSelectDeficit}
              provinces={mapProvincesQuery.data ?? []}
              provincesByCode={mapProvincesQuery.byCode}
              selectedDeficitCode={selectedDeficitCode || null}
              tahun={activeYear}
              tahunParam={tahun}
            />
          </div>

          <aside aria-label="Ringkasan konektivitas pulau" className="min-w-0 lg:col-span-1">
            <div className="lg:max-h-[560px] lg:overflow-y-auto">
              <ConnectivityPanel
                error={recommendationsQuery.error}
                isLoading={recommendationsQuery.isLoading}
                items={recommendations}
                onRetry={() => void recommendationsQuery.refetch()}
                summary={recSummary}
              />
            </div>
          </aside>
        </div>
      </section>

      {/* Dek Analitik Bertab: Provinsi Surplus | Provinsi Defisit | Matriks Jarak Garis Lurus */}
      <section
        aria-label="Dek analitik tabel pasokan dan matriks jarak"
        className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6"
        id="dek-analitik"
      >
        <Tabs
          className="gap-4"
          onValueChange={(val) => setDeckTab(val as "surplus" | "defisit" | "matriks")}
          value={deckTab}
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <TabsList className="h-auto w-fit max-w-full flex-wrap rounded-full bg-secondary p-1">
              <TabsTrigger
                className="rounded-full px-4 text-xs font-medium data-[state=active]:bg-primary dark:data-[state=active]:border-transparent dark:data-[state=active]:bg-primary dark:data-[state=active]:text-primary-foreground data-[state=active]:font-semibold data-[state=active]:text-primary-foreground data-[state=active]:shadow-none"
                value="surplus"
              >
                Provinsi Surplus ({surplus.length})
              </TabsTrigger>
              <TabsTrigger
                className="rounded-full px-4 text-xs font-medium data-[state=active]:bg-primary dark:data-[state=active]:border-transparent dark:data-[state=active]:bg-primary dark:data-[state=active]:text-primary-foreground data-[state=active]:font-semibold data-[state=active]:text-primary-foreground data-[state=active]:shadow-none"
                value="defisit"
              >
                Provinsi Defisit ({defisit.length})
              </TabsTrigger>
              <TabsTrigger
                className="rounded-full px-4 text-xs font-medium data-[state=active]:bg-primary dark:data-[state=active]:border-transparent dark:data-[state=active]:bg-primary dark:data-[state=active]:text-primary-foreground data-[state=active]:font-semibold data-[state=active]:text-primary-foreground data-[state=active]:shadow-none"
                value="matriks"
              >
                Matriks Jarak Garis Lurus
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="surplus">
            <SurplusTable
              items={surplus}
              tahunParam={tahun}
              totalSisaTon={ringkasan.total_sisa_ton}
              totalSurplusTon={ringkasan.total_surplus_ton}
              totalTerpakaiTon={ringkasan.total_terpakai_ton}
            />
          </TabsContent>

          <TabsContent value="defisit">
            <DeficitTable
              items={defisit}
              onInspectSuppliers={handleInspectSuppliers}
              onSelectDeficit={handleSelectDeficit}
              persenDefisitTertutup={ringkasan.persen_defisit_tertutup}
              selectedDeficitCode={selectedDeficitCode}
              tahunParam={tahun}
              totalDefisitTon={ringkasan.total_defisit_ton}
              totalTerpenuhiTon={ringkasan.total_terpenuhi_ton}
            />
          </TabsContent>

          <TabsContent value="matriks">
            <DistanceMatrix
              defisitList={defisit}
              onSelectDeficit={handleSelectDeficit}
              recommendations={recommendations}
              selectedDeficitCode={selectedDeficitCode}
              surplusList={surplus}
              tahun={tahun}
            />
          </TabsContent>
        </Tabs>
      </section>
    </div>
  )
}
