import { useMemo } from "react"
import {
  AlertCircle,
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Calculator,
  ChevronRight,
  Info,
  MapPin,
  Minus,
  Network,
  Scale,
  Sprout,
  Users,
} from "lucide-react"
import { Link, useNavigate } from "react-router-dom"
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

import { ChartContainer } from "@/components/charts/ChartContainer"
import { BaseMap, ProvinceLayer } from "@/components/map"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Tooltip as UiTooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  useAnalysisRankings,
  useMetricsDictionary,
  useProvinceDetail,
  type MetricGlossaryItem,
} from "@/features/analysis/analysisData"
import {
  buildLayerFromProvinces,
  useMapProvinces,
  useProvincesGeoJSON,
} from "@/features/map/mapData"
import { useTahun } from "@/hooks/useTahun"
import { ApiError } from "@/lib/api"
import { formatAngka, formatJiwa, formatKm, formatPersen, formatTon } from "@/lib/format"
import { tampilanStatus } from "@/lib/status"
import { cn } from "@/lib/utils"

const TOOLTIP_STYLE = {
  backgroundColor: "var(--popover)",
  borderColor: "var(--border)",
  borderRadius: "var(--radius-md)",
  color: "var(--popover-foreground)",
  fontSize: "12px",
}

function StatusIcon({ status }: { status: string }) {
  if (status === "surplus") return <ArrowUpRight aria-hidden="true" className="size-3.5" />
  if (status === "balanced") return <Minus aria-hidden="true" className="size-3.5" />
  return <ArrowDownRight aria-hidden="true" className="size-3.5" />
}

function MetricInfo({ item }: { item?: MetricGlossaryItem }) {
  if (!item) return null
  return (
    <TooltipProvider delayDuration={150}>
      <UiTooltip>
        <TooltipTrigger asChild>
          <button
            aria-label={`Penjelasan ${item.label}`}
            className="inline-flex size-5 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            type="button"
          >
            <Info aria-hidden="true" className="size-3.5" />
          </button>
        </TooltipTrigger>
        <TooltipContent className="max-w-xs space-y-1 text-left">
          <div className="font-semibold">{item.label}</div>
          <p>{item.penjelasan}</p>
          {item.sumber ? <p className="text-[11px] opacity-80">Sumber: {item.sumber}</p> : null}
        </TooltipContent>
      </UiTooltip>
    </TooltipProvider>
  )
}

export function AnalisisDetailView({ kode }: { kode: string }) {
  const navigate = useNavigate()
  const { tahun } = useTahun()
  const tahunSuffix = tahun ? `?tahun=${tahun}` : ""

  const detailQuery = useProvinceDetail(kode, tahun)
  const detail = detailQuery.data
  const metricsQuery = useMetricsDictionary()

  const activeYear = detail?.tahun ?? tahun ?? 2025
  const geoQuery = useProvincesGeoJSON()
  const mapProvincesQuery = useMapProvinces(activeYear)
  const balanceRankingsQuery = useAnalysisRankings("balance", activeYear, 38)

  const nationalRank = useMemo(() => {
    if (!detail || !balanceRankingsQuery.data) return null
    const found = balanceRankingsQuery.data.items.find((item) => item.kode_bps === detail.kode_bps)
    return found ? { rank: found.peringkat, total: balanceRankingsQuery.data.items.length } : null
  }, [detail, balanceRankingsQuery.data])

  const miniLayerData = useMemo(() => {
    if (!mapProvincesQuery.data) return undefined
    return buildLayerFromProvinces(mapProvincesQuery.data, "status", activeYear)
  }, [mapProvincesQuery.data, activeYear])

  const allCodes = useMemo(() => {
    const set = new Set<string>()
    for (const p of mapProvincesQuery.data ?? []) set.add(p.kode_bps)
    return set
  }, [mapProvincesQuery.data])

  const focusTarget = useMemo(() => {
    if (!detail) return null
    return { lat: detail.lat, lng: detail.lng, zoom: 6.2, nonce: 1 }
  }, [detail])

  if (detailQuery.isLoading) {
    return (
      <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-6 sm:px-6">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-44 w-full rounded-xl" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton className="h-24 w-full rounded-xl" key={i} />
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-64 w-full rounded-xl lg:col-span-2" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      </div>
    )
  }

  if (detailQuery.error) {
    const is404 = detailQuery.error instanceof ApiError && detailQuery.error.status === 404
    if (is404) {
      return (
        <div className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
          <Card className="shadow-none">
            <CardHeader>
              <CardTitle className="font-display text-xl font-bold">
                Provinsi tidak ditemukan (404)
              </CardTitle>
              <CardDescription>
                Kode provinsi <code className="font-mono">{kode}</code> tidak terdaftar pada dataset
                tahun {tahun ?? "terbaru"}.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild>
                <Link to={`/analisis${tahunSuffix}`}>
                  <ArrowLeft aria-hidden="true" className="size-4" />
                  Kembali ke Analisis Wilayah
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      )
    }

    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>Gagal memuat analisis provinsi</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>
              {detailQuery.error instanceof Error
                ? detailQuery.error.message
                : "Terjadi kesalahan saat mengambil data provinsi."}
            </span>
            <Button
              onClick={() => void detailQuery.refetch()}
              size="sm"
              type="button"
              variant="outline"
            >
              Coba lagi
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  if (!detail) return null

  const statusInfo = tampilanStatus(detail.status)
  const balanceSign = detail.rice_balance_ton > 0 ? "+" : ""
  const rasioPersen = detail.rasio_swasembada * 100
  // Skala progress 0..200% agar garis ambang FAO 0,90 (45%) & 1,00 (50%) terlihat jelas
  const progressValue = Math.max(0, Math.min(100, (detail.rasio_swasembada / 2) * 100))

  const kebutuhanStep = detail.perhitungan.find((s) => s.langkah === "kebutuhan")
  const balanceStep = detail.perhitungan.find((s) => s.langkah === "balance")
  const klasifikasiStep = detail.perhitungan.find((s) => s.langkah === "klasifikasi")

  const metricsByField = new Map(
    (metricsQuery.data?.metrik ?? []).map((item) => [item.field, item]),
  )
  const rawTemplate =
    metricsQuery.data?.template_ringkasan[
      detail.status as "surplus" | "balanced" | "defisit"
    ]
  const narasiRingkasan = rawTemplate
    ? rawTemplate
        .replaceAll("{provinsi}", detail.provinsi)
        .replaceAll("{produksi_beras_ton}", formatAngka(detail.produksi_beras_ton, 0))
        .replaceAll("{kebutuhan_beras_ton}", formatAngka(detail.kebutuhan_beras_ton, 0))
        .replaceAll("{rice_balance_ton_abs}", formatAngka(Math.abs(detail.rice_balance_ton), 0))
        .replaceAll("{rasio_persen}", formatPersen(rasioPersen, 1))
    : null

  const distribusiLink =
    detail.status === "defisit"
      ? `/distribusi?defisit=${detail.kode_bps}${tahun ? `&tahun=${tahun}` : ""}`
      : `/distribusi${tahunSuffix}`

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {/* Breadcrumb & Aksi Cepat */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Link
            className="inline-flex items-center gap-1 font-medium text-foreground transition-colors hover:text-primary"
            to={`/analisis${tahunSuffix}`}
          >
            <ArrowLeft aria-hidden="true" className="size-3.5" />
            Daftar 38 Provinsi
          </Link>
          <ChevronRight aria-hidden="true" className="size-3.5 opacity-60" />
          <span className="font-medium text-muted-foreground">{detail.provinsi}</span>
        </nav>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild size="sm" variant="outline">
            <Link to={`/peta?prov=${detail.kode_bps}${tahun ? `&tahun=${tahun}` : ""}`}>
              <MapPin aria-hidden="true" className="size-3.5" />
              Buka di Peta Beras
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link to={distribusiLink}>
              <Network aria-hidden="true" className="size-3.5" />
              Lihat Distribusi
            </Link>
          </Button>
        </div>
      </div>

      {/* Kartu Ringkasan Provinsi + Pengukur Rasio Swasembada FAO */}
      <Card className="shadow-none">
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h1 className="font-display text-2xl font-bold tracking-[-0.02em] sm:text-3xl">
                {detail.provinsi}
              </h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span className="font-mono">Kode BPS {detail.kode_bps}</span>
                <span>&middot;</span>
                <span>{detail.pulau}</span>
                <span>&middot;</span>
                <span className="tabular-nums">
                  Tahun {detail.tahun} (v{detail.version.version_no})
                </span>
                {nationalRank ? (
                  <>
                    <span>&middot;</span>
                    <Badge className="rounded-full text-[11px] tabular-nums" variant="secondary">
                      Peringkat Neraca #{nationalRank.rank} dari {nationalRank.total}
                    </Badge>
                  </>
                ) : null}
              </div>
              <p className="mt-1.5 text-sm text-muted-foreground">{statusInfo.keterangan}</p>
            </div>

            <div className="flex flex-col items-start gap-1.5 sm:items-end">
              <Badge className={cn("gap-1 text-xs", statusInfo.kelas)} variant="outline">
                <StatusIcon status={detail.status} />
                {statusInfo.label}
              </Badge>
              <div
                className={cn(
                  "text-2xl font-bold tracking-tight tabular-nums",
                  detail.status === "surplus"
                    ? "text-status-surplus-fg"
                    : detail.status === "balanced"
                      ? "text-status-balanced-fg"
                      : "text-status-defisit-fg",
                )}
              >
                {balanceSign}
                {formatTon(detail.rice_balance_ton)}
              </div>
              <span className="text-[11px] text-muted-foreground">Neraca Beras</span>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 border-t pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium">
              Rasio Swasembada:{" "}
              <span className="font-semibold tabular-nums">
                {formatPersen(rasioPersen, 1)} ({formatAngka(detail.rasio_swasembada, 4)})
              </span>
            </span>
            <span className="text-muted-foreground">
              Ambang FAO 1999: 90% (0,90) – 100% (1,00)
            </span>
          </div>

          <div className="relative pt-1 pb-5">
            <Progress className="h-3" value={progressValue} />
            <div
              className="absolute top-0 bottom-4 w-0.5 bg-status-balanced"
              style={{ left: "45%" }}
            >
              <span className="absolute top-4 -translate-x-1/2 text-[10px] font-medium whitespace-nowrap text-muted-foreground tabular-nums">
                0,90
              </span>
            </div>
            <div
              className="absolute top-0 bottom-4 w-0.5 bg-status-surplus"
              style={{ left: "50%" }}
            >
              <span className="absolute top-4 translate-x-1 text-[10px] font-medium whitespace-nowrap text-muted-foreground tabular-nums">
                1,00
              </span>
            </div>
          </div>

          {narasiRingkasan ? (
            <p className="rounded-xl bg-muted/45 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
              {narasiRingkasan}
            </p>
          ) : null}
        </CardContent>
      </Card>

      {/* 4 Kartu KPI Provinsi */}
      <section aria-label="Indikator utama provinsi" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="gap-1.5 py-4 shadow-none">
          <CardHeader className="px-4">
            <CardDescription className="flex items-center justify-between gap-1 text-xs font-medium">
              <span className="inline-flex items-center gap-1.5">
                <Sprout aria-hidden="true" className="size-3.5 text-primary" />
                Analisis Produksi
              </span>
              <MetricInfo item={metricsByField.get("produksi_beras_ton")} />
            </CardDescription>
            <CardTitle className="text-xl font-bold tabular-nums">
              {formatTon(detail.produksi_beras_ton)}
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 text-xs text-muted-foreground tabular-nums">
            Padi GKG: {formatTon(detail.produksi_padi_ton_gkg)}
          </CardContent>
        </Card>

        <Card className="gap-1.5 py-4 shadow-none">
          <CardHeader className="px-4">
            <CardDescription className="flex items-center justify-between gap-1 text-xs font-medium">
              <span className="inline-flex items-center gap-1.5">
                <Calculator aria-hidden="true" className="size-3.5 text-primary" />
                Estimasi Kebutuhan
              </span>
              <MetricInfo item={metricsByField.get("kebutuhan_beras_ton")} />
            </CardDescription>
            <CardTitle className="text-xl font-bold tabular-nums">
              {formatTon(detail.kebutuhan_beras_ton)}
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 text-xs text-muted-foreground tabular-nums">
            Presisi: {formatTon(detail.kebutuhan_beras_ton, 2)}
          </CardContent>
        </Card>

        <Card className="gap-1.5 py-4 shadow-none">
          <CardHeader className="px-4">
            <CardDescription className="flex items-center justify-between gap-1 text-xs font-medium">
              <span className="inline-flex items-center gap-1.5">
                <Users aria-hidden="true" className="size-3.5 text-primary" />
                Analisis Konsumsi
              </span>
              <MetricInfo item={metricsByField.get("konsumsi_kg_kapita_tahun")} />
            </CardDescription>
            <CardTitle className="text-xl font-bold tabular-nums">
              {formatJiwa(detail.penduduk_jiwa)}
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 text-xs text-muted-foreground tabular-nums">
            {formatAngka(detail.konsumsi_kg_kapita_tahun, 1)} kg/kapita/tahun
          </CardContent>
        </Card>

        <Card className="gap-1.5 py-4 shadow-none">
          <CardHeader className="px-4">
            <CardDescription className="flex items-center justify-between gap-1 text-xs font-medium">
              <span className="inline-flex items-center gap-1.5">
                <Scale aria-hidden="true" className="size-3.5 text-primary" />
                Neraca Beras
              </span>
              <MetricInfo item={metricsByField.get("rice_balance_ton")} />
            </CardDescription>
            <CardTitle
              className={cn(
                "text-xl font-bold tabular-nums",
                detail.rice_balance_ton >= 0 ? "text-status-surplus-fg" : "text-status-defisit-fg",
              )}
            >
              {balanceSign}
              {formatTon(detail.rice_balance_ton)}
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 text-xs text-muted-foreground tabular-nums">
            Presisi: {balanceSign}
            {formatTon(detail.rice_balance_ton, 2)}
          </CardContent>
        </Card>
      </section>

      {/* Grid Utama: Kartu Pembuktian Rumus Terisi (2 kolom) + Peta Mini Lokasi (1 kolom) */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="shadow-none lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 font-display text-base font-bold">
              <Calculator aria-hidden="true" className="size-4 text-primary" />
              Kartu Pembuktian Rumus Terisi
            </CardTitle>
            <CardDescription>
              Seluruh langkah perhitungan berasal langsung dari mesin hitung resmi backend tanpa
              kalkulasi ulang di peramban.
            </CardDescription>
          </CardHeader>

          <CardContent className="divide-y">
            {/* Langkah 1: Perhitungan Kebutuhan Beras */}
            <div className="space-y-2 pb-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-foreground">
                  1. Perhitungan Kebutuhan Beras
                </h3>
                <span className="text-xs text-muted-foreground">
                  Dᵢ = (Pᵢ &times; Cᵢ) / 1.000
                </span>
              </div>
              <div className="rounded-lg bg-muted/50 px-3.5 py-2.5 font-mono text-xs leading-relaxed text-foreground">
                {kebutuhanStep?.rumus ??
                  `${formatAngka(detail.penduduk_jiwa)} × ${formatAngka(detail.konsumsi_kg_kapita_tahun, 1)} kg / 1.000`}
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                <span className="text-muted-foreground">
                  Nilai presisi dataset:{" "}
                  <strong className="font-semibold text-foreground tabular-nums">
                    {formatTon(detail.kebutuhan_beras_ton, 2)}
                  </strong>
                </span>
                <span className="text-muted-foreground">
                  Dibulatkan:{" "}
                  <strong className="font-semibold text-foreground tabular-nums">
                    {formatTon(detail.kebutuhan_beras_ton, 0)}
                  </strong>
                </span>
              </div>
            </div>

            {/* Langkah 2: Perhitungan Neraca Beras */}
            <div className="space-y-2 py-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-foreground">
                  2. Perhitungan Neraca Beras
                </h3>
                <span className="text-xs text-muted-foreground">
                  Bᵢ = Produksi Beras &minus; Estimasi Kebutuhan
                </span>
              </div>
              <div className="rounded-lg bg-muted/50 px-3.5 py-2.5 font-mono text-xs leading-relaxed text-foreground">
                {balanceStep?.rumus ??
                  `${formatAngka(detail.produksi_beras_ton, 2)} − ${formatAngka(detail.kebutuhan_beras_ton, 2)}`}
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                <span className="text-muted-foreground">Hasil Neraca Beras:</span>
                <span
                  className={cn(
                    "font-semibold tabular-nums",
                    detail.rice_balance_ton >= 0
                      ? "text-status-surplus-fg"
                      : "text-status-defisit-fg",
                  )}
                >
                  {balanceSign}
                  {formatTon(detail.rice_balance_ton, 2)}
                </span>
              </div>
            </div>

            {/* Langkah 3: Klasifikasi Swasembada FAO 1999 */}
            <div className="space-y-2 pt-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-foreground">
                  3. Klasifikasi Status Swasembada (FAO 1999)
                </h3>
                <Badge className={cn("gap-1 text-[11px]", statusInfo.kelas)} variant="outline">
                  <StatusIcon status={detail.status} />
                  {statusInfo.label}
                </Badge>
              </div>
              <div className="rounded-lg bg-muted/50 px-3.5 py-2.5 font-mono text-xs leading-relaxed text-foreground">
                {klasifikasiStep?.rumus ??
                  `Rasio = ${formatAngka(detail.rasio_swasembada, 4)} (${formatPersen(rasioPersen, 1)}) → ${statusInfo.label}`}
              </div>
              <p className="text-xs text-muted-foreground">{statusInfo.keterangan}</p>
            </div>
          </CardContent>
        </Card>

        {/* Peta Mini Lokasi Provinsi */}
        <Card className="flex flex-col shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-base font-bold">Lokasi Provinsi</CardTitle>
            <CardDescription>
              Sorotan wilayah {detail.provinsi}. Klik provinsi lain untuk berpindah detail.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1">
            {geoQuery.data && mapProvincesQuery.data ? (
              <BaseMap
                ariaLabel={`Peta mini ${detail.provinsi}`}
                basemap="esri-light"
                className="h-[290px] w-full lg:h-full lg:min-h-[300px]"
                focusTarget={focusTarget}
              >
                <ProvinceLayer
                  geoData={geoQuery.data}
                  layerData={miniLayerData}
                  matchingCodes={allCodes}
                  onSelectProvince={(kodeBaru) => navigate(`/analisis/${kodeBaru}${tahunSuffix}`)}
                  provincesByCode={mapProvincesQuery.byCode}
                  selectedCode={detail.kode_bps}
                />
              </BaseMap>
            ) : (
              <Skeleton className="h-[290px] w-full rounded-xl" />
            )}
          </CardContent>
        </Card>
      </div>

      {/* Distribusi Terkait */}
      <Card className="shadow-none">
        <CardHeader>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="font-display text-base font-bold">
                {detail.status === "surplus"
                  ? "Rekomendasi Penerima dari Provinsi Ini"
                  : detail.status === "defisit"
                    ? "Rekomendasi Pemasok untuk Provinsi Ini"
                    : "Keterlibatan Pencocokan Distribusi"}
              </CardTitle>
              <CardDescription className="mt-1">
                Berdasarkan algoritma pencocokan surplus ke defisit terdekat (jarak garis lurus
                antar pusat provinsi, bersifat potensial).
              </CardDescription>
            </div>
            <Button asChild size="sm" variant="outline">
              <Link to={distribusiLink}>
                Buka Analisis Distribusi
                <ArrowRight aria-hidden="true" className="size-3.5" />
              </Link>
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {detail.catatan || detail.status === "balanced" ? (
            <div className="rounded-xl bg-muted/45 p-4 text-sm text-muted-foreground">
              {detail.catatan ??
                "Provinsi kategori seimbang (rasio 0,90–1,00) tidak ikut pencocokan distribusi."}
            </div>
          ) : detail.rekomendasi_terkait.length === 0 ? (
            <div className="rounded-xl bg-muted/45 p-4 text-sm text-muted-foreground">
              Tidak ada alokasi distribusi untuk provinsi ini pada versi dataset ini.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>#</TableHead>
                    <TableHead>
                      {detail.status === "surplus" ? "Tujuan (Defisit)" : "Pemasok (Surplus)"}
                    </TableHead>
                    <TableHead className="text-right">Alokasi</TableHead>
                    <TableHead className="text-right">Jarak Garis Lurus</TableHead>
                    <TableHead className="text-right">% Kebutuhan Penerima</TableHead>
                    <TableHead>Koneksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {detail.rekomendasi_terkait.map((rec) => {
                    const targetCode = detail.status === "surplus" ? rec.ke_kode : rec.dari_kode
                    const targetName = detail.status === "surplus" ? rec.ke : rec.dari
                    return (
                      <TableRow key={rec.urutan}>
                        <TableCell className="text-xs text-muted-foreground tabular-nums">
                          {rec.urutan}
                        </TableCell>
                        <TableCell>
                          <Link
                            className="font-semibold hover:text-primary hover:underline"
                            to={`/analisis/${targetCode}${tahunSuffix}`}
                          >
                            {targetName}
                          </Link>
                          <div className="mt-0.5 text-[11px] whitespace-normal text-muted-foreground">
                            {rec.explanation}
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-semibold tabular-nums">
                          {formatTon(rec.ton)}
                        </TableCell>
                        <TableCell className="text-right text-xs tabular-nums">
                          {formatKm(rec.jarak_km)}
                        </TableCell>
                        <TableCell className="text-right text-xs tabular-nums">
                          {formatPersen(rec.persen_kebutuhan_penerima, 1)}
                        </TableCell>
                        <TableCell>
                          <Badge variant={rec.satu_pulau ? "secondary" : "outline"}>
                            {rec.satu_pulau ? "Satu pulau" : "Lintas pulau"}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Perbandingan Historis — hanya dirender bila >= 2 tahun dipublikasikan */}
      {detail.riwayat.length >= 2 ? (
        <Card className="shadow-none">
          <CardHeader>
            <CardTitle className="font-display text-base font-bold">
              Perbandingan Historis
            </CardTitle>
            <CardDescription>
              Perbandingan produksi, estimasi kebutuhan, dan neraca beras antar tahun yang
              dipublikasikan.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer height={280} label={`Riwayat tahunan ${detail.provinsi}`}>
              <ResponsiveContainer height="100%" width="100%">
                <BarChart data={detail.riwayat} margin={{ bottom: 8, left: 8, right: 16, top: 8 }}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="tahun"
                    tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                  />
                  <YAxis
                    tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                    tickFormatter={(v) => formatAngka(Number(v) / 1_000, 0)}
                    width={56}
                  />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    formatter={(v, nama) => [formatTon(Number(v ?? 0)), String(nama ?? "")]}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Bar
                    dataKey="produksi_beras_ton"
                    fill="var(--status-surplus)"
                    name="Produksi Beras"
                    radius={[3, 3, 0, 0]}
                  />
                  <Bar
                    dataKey="kebutuhan_beras_ton"
                    fill="var(--status-defisit)"
                    name="Estimasi Kebutuhan"
                    radius={[3, 3, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </ChartContainer>
          </CardContent>
        </Card>
      ) : null}
    </div>
  )
}
