import { useEffect, useMemo, useRef } from "react"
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
import { Link, useLocation, useNavigate } from "react-router-dom"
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
import { CitizenOverviewCard } from "@/features/analysis/CitizenOverviewCard"
import { HetPriceCheckerCard } from "@/features/analysis/HetPriceCheckerCard"
import {
  useAnalysisRankings,
  useHetProvinces,
  useMetricsDictionary,
  useProvinceDetail,
  type MetricGlossaryItem,
} from "@/features/analysis/analysisData"
import {
  buildLayerFromProvinces,
  useMapProvinces,
  useProvincesGeoJSON,
} from "@/features/map/mapData"
import { TablePager, usePaginasi } from "@/components/ui/table-pager"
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
  maxWidth: "min(280px, 85vw)",
  whiteSpace: "normal" as const,
}

function formatHistoryAxisTick(val: number, maxTon: number): string {
  if (!Number.isFinite(val)) return "—"
  const ribu = val / 1_000
  if (ribu === 0) return "0"
  if (maxTon > 0 && maxTon < 10) return formatAngka(ribu, 4)
  if (maxTon > 0 && maxTon < 100) return formatAngka(ribu, 3)
  if (maxTon > 0 && maxTon < 1_000) return formatAngka(ribu, 2)
  if (maxTon > 0 && maxTon < 10_000) return formatAngka(ribu, 1)
  return formatAngka(ribu, 0)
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
            className="relative inline-flex size-6 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground after:absolute after:-inset-2 md:after:hidden"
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
  const location = useLocation()
  const { tahun } = useTahun()
  const tahunSuffix = tahun ? `?tahun=${tahun}` : ""
  const hetInputRef = useRef<HTMLInputElement | null>(null)

  const detailQuery = useProvinceDetail(kode, tahun)
  const detail = detailQuery.data
  const hetQuery = useHetProvinces()
  const metricsQuery = useMetricsDictionary()

  useEffect(() => {
    if (location.hash === "#cek-harga" && detail) {
      const el = document.getElementById("cek-harga")
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" })
      }
      window.setTimeout(() => {
        hetInputRef.current?.focus({ preventScroll: true })
      }, 250)
    }
  }, [location.hash, detail])

  const activeYear = detail?.tahun ?? tahun ?? 2025
  const geoQuery = useProvincesGeoJSON()
  const mapProvincesQuery = useMapProvinces(activeYear)
  const balanceRankingsQuery = useAnalysisRankings("balance", activeYear, 100)

  const relatedRecs = detail?.rekomendasi_terkait ?? []
  const recPager = usePaginasi(
    relatedRecs,
    `${kode}-${activeYear}-${relatedRecs.length}`,
  )

  const { maxHistoryTon, historyYAxisWidth } = useMemo(() => {
    const rows = detail?.riwayat ?? []
    let maxVal = 0
    for (const item of rows) {
      if (Number.isFinite(item.produksi_beras_ton)) {
        maxVal = Math.max(maxVal, Math.abs(item.produksi_beras_ton))
      }
      if (Number.isFinite(item.kebutuhan_beras_ton)) {
        maxVal = Math.max(maxVal, Math.abs(item.kebutuhan_beras_ton))
      }
    }
    const sampleTick = formatHistoryAxisTick(maxVal, maxVal)
    const width = Math.max(64, Math.min(120, sampleTick.length * 7 + 28))
    return { maxHistoryTon: maxVal, historyYAxisWidth: width }
  }, [detail?.riwayat])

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
    if (!detail || !Number.isFinite(detail.lat) || !Number.isFinite(detail.lng)) return null
    return { lat: detail.lat, lng: detail.lng, zoom: 6.2, nonce: 1 }
  }, [detail])

  if (detailQuery.isLoading) {
    return (
      <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6">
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
  const balanceValid = Number.isFinite(detail.rice_balance_ton)
  const balanceSign = balanceValid && detail.rice_balance_ton > 0 ? "+" : ""
  const rasioValid = Number.isFinite(detail.rasio_swasembada)
  const rasioPersen = rasioValid ? detail.rasio_swasembada * 100 : null
  // Skala progress 0..200% agar garis ambang FAO 0,90 (45%) & 1,00 (50%) terlihat jelas
  const progressValue = rasioValid
    ? Math.max(0, Math.min(100, (detail.rasio_swasembada / 2) * 100))
    : 0
  const balanceAbs = balanceValid ? Math.abs(detail.rice_balance_ton) : null
  const miniMapError = geoQuery.error ?? mapProvincesQuery.error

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
        .replaceAll("{rice_balance_ton_abs}", formatAngka(balanceAbs, 0))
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
        <nav
          aria-label="Breadcrumb"
          className="flex min-w-0 max-w-full items-center gap-1.5 text-xs text-muted-foreground"
        >
          <Link
            className="inline-flex shrink-0 items-center gap-1 font-medium text-foreground transition-colors hover:text-primary"
            to={`/analisis${tahunSuffix}`}
          >
            <ArrowLeft aria-hidden="true" className="size-3.5" />
            Daftar Provinsi
          </Link>
          <ChevronRight aria-hidden="true" className="size-3.5 shrink-0 opacity-60" />
          <span
            className="min-w-0 truncate font-medium text-muted-foreground"
            title={detail.provinsi}
          >
            {detail.provinsi}
          </span>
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
      <Card className="gap-4 py-5 shadow-none">
        <CardHeader className="border-b pb-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 flex-1">
              <h1 className="font-display text-2xl font-bold tracking-[-0.02em] [overflow-wrap:anywhere] sm:text-3xl">
                {detail.provinsi}
              </h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span className="font-mono">Kode BPS {detail.kode_bps}</span>
                <span>&middot;</span>
                <span className="[overflow-wrap:anywhere]">{detail.pulau}</span>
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

            <div className="flex max-w-full shrink-0 flex-col flex-wrap items-start gap-1.5 sm:max-w-[48%] sm:items-end sm:text-right">
              <Badge className={cn("gap-1 text-xs", statusInfo.kelas)} variant="outline">
                <StatusIcon status={detail.status} />
                {statusInfo.label}
              </Badge>
              <div
                className={cn(
                  "text-2xl font-bold tracking-tight [overflow-wrap:anywhere] tabular-nums",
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

        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium">
              Rasio Swasembada:{" "}
              <span className="font-semibold tabular-nums">
                {rasioValid
                  ? `${formatPersen(rasioPersen, 1)} (${formatAngka(detail.rasio_swasembada, 4)})`
                  : "—"}
              </span>
            </span>
            <span className="text-muted-foreground">
              Ambang FAO 1999: 90% (0,90) – 100% (1,00)
            </span>
          </div>

          <div className="relative pt-6 pb-6">
            <Progress className="h-3" value={progressValue} />
            <div
              className="absolute top-5 bottom-5 w-0.5 bg-status-balanced"
              style={{ left: "45%" }}
            >
              <span className="absolute top-full mt-0.5 -translate-x-1/2 text-[10px] font-medium whitespace-nowrap text-muted-foreground tabular-nums">
                0,90
              </span>
            </div>
            <div
              className="absolute top-5 bottom-5 w-0.5 bg-status-surplus"
              style={{ left: "50%" }}
            >
              <span className="absolute bottom-full mb-0.5 -translate-x-1/2 text-[10px] font-medium whitespace-nowrap text-muted-foreground tabular-nums">
                1,00
              </span>
            </div>
          </div>

          {narasiRingkasan ? (
            <p className="rounded-xl bg-muted/45 px-4 py-3 text-xs leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">
              {narasiRingkasan}
            </p>
          ) : null}
        </CardContent>
      </Card>

      {/* Ringkasan Warga (B) & Cek Harga Wajar HET (A) */}
      <section aria-label="Ringkasan warga dan cek harga wajar HET" className="grid gap-4 lg:grid-cols-2">
        <CitizenOverviewCard detail={detail} tahunSuffix={tahunSuffix} />
        <HetPriceCheckerCard
          hetInfo={hetQuery.byCode.get(detail.kode_bps)}
          inputRef={hetInputRef}
          kodeBps={detail.kode_bps}
          provinsiNama={detail.provinsi}
          sumber={hetQuery.data?.sumber}
        />
      </section>

      {/* 4 Kartu KPI Provinsi */}
      <section aria-label="Indikator utama provinsi" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="min-w-0 gap-2 shadow-none" density="compact">
          <CardHeader className="min-w-0">
            <CardDescription className="flex items-center justify-between gap-1 text-xs font-medium">
              <span className="inline-flex items-center gap-1.5">
                <Sprout aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
                Analisis Produksi
              </span>
              <MetricInfo item={metricsByField.get("produksi_beras_ton")} />
            </CardDescription>
            <CardTitle className="text-xl font-bold [overflow-wrap:anywhere] tabular-nums">
              {formatTon(detail.produksi_beras_ton)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground [overflow-wrap:anywhere] tabular-nums">
            Padi GKG: {formatTon(detail.produksi_padi_ton_gkg)}
          </CardContent>
        </Card>

        <Card className="min-w-0 gap-2 shadow-none" density="compact">
          <CardHeader className="min-w-0">
            <CardDescription className="flex items-center justify-between gap-1 text-xs font-medium">
              <span className="inline-flex items-center gap-1.5">
                <Calculator aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
                Estimasi Kebutuhan
              </span>
              <MetricInfo item={metricsByField.get("kebutuhan_beras_ton")} />
            </CardDescription>
            <CardTitle className="text-xl font-bold [overflow-wrap:anywhere] tabular-nums">
              {formatTon(detail.kebutuhan_beras_ton)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground [overflow-wrap:anywhere] tabular-nums">
            Presisi: {formatTon(detail.kebutuhan_beras_ton, 2)}
          </CardContent>
        </Card>

        <Card className="min-w-0 gap-2 shadow-none" density="compact">
          <CardHeader className="min-w-0">
            <CardDescription className="flex items-center justify-between gap-1 text-xs font-medium">
              <span className="inline-flex items-center gap-1.5">
                <Users aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
                Analisis Konsumsi
              </span>
              <MetricInfo item={metricsByField.get("konsumsi_kg_kapita_tahun")} />
            </CardDescription>
            <CardTitle className="text-xl font-bold [overflow-wrap:anywhere] tabular-nums">
              {formatJiwa(detail.penduduk_jiwa)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground [overflow-wrap:anywhere] tabular-nums">
            {formatAngka(detail.konsumsi_kg_kapita_tahun, 1)} kg/kapita/tahun
          </CardContent>
        </Card>

        <Card className="min-w-0 gap-2 shadow-none" density="compact">
          <CardHeader className="min-w-0">
            <CardDescription className="flex items-center justify-between gap-1 text-xs font-medium">
              <span className="inline-flex items-center gap-1.5">
                <Scale aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
                Neraca Beras
              </span>
              <MetricInfo item={metricsByField.get("rice_balance_ton")} />
            </CardDescription>
            <CardTitle
              className={cn(
                "text-xl font-bold [overflow-wrap:anywhere] tabular-nums",
                balanceValid && detail.rice_balance_ton >= 0
                  ? "text-status-surplus-fg"
                  : "text-status-defisit-fg",
              )}
            >
              {balanceSign}
              {formatTon(detail.rice_balance_ton)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground [overflow-wrap:anywhere] tabular-nums">
            Presisi: {balanceSign}
            {formatTon(detail.rice_balance_ton, 2)}
          </CardContent>
        </Card>
      </section>

      {/* Grid Utama: Kartu Pembuktian Rumus Terisi (2 kolom) + Peta Mini Lokasi (1 kolom) */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="min-w-0 gap-4 py-5 shadow-none lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-display text-base font-bold">
              <Calculator aria-hidden="true" className="size-4 shrink-0 text-primary" />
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
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-foreground">
                  1. Perhitungan Kebutuhan Beras
                </h3>
                <span className="text-xs text-muted-foreground">
                  Dᵢ = (Pᵢ &times; Cᵢ) / 1.000
                </span>
              </div>
              <div className="overflow-x-auto rounded-lg bg-muted/50 px-3 py-2 font-mono text-xs leading-relaxed text-foreground [overflow-wrap:anywhere]">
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
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-foreground">
                  2. Perhitungan Neraca Beras
                </h3>
                <span className="text-xs text-muted-foreground">
                  Bᵢ = Produksi Beras &minus; Estimasi Kebutuhan
                </span>
              </div>
              <div className="overflow-x-auto rounded-lg bg-muted/50 px-3 py-2 font-mono text-xs leading-relaxed text-foreground [overflow-wrap:anywhere]">
                {balanceStep?.rumus ??
                  `${formatAngka(detail.produksi_beras_ton, 2)} − ${formatAngka(detail.kebutuhan_beras_ton, 2)}`}
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                <span className="text-muted-foreground">Hasil Neraca Beras:</span>
                <span
                  className={cn(
                    "font-semibold tabular-nums",
                    balanceValid && detail.rice_balance_ton >= 0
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
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-foreground">
                  3. Klasifikasi Status Swasembada (FAO 1999)
                </h3>
                <Badge className={cn("gap-1 text-[11px]", statusInfo.kelas)} variant="outline">
                  <StatusIcon status={detail.status} />
                  {statusInfo.label}
                </Badge>
              </div>
              <div className="overflow-x-auto rounded-lg bg-muted/50 px-3 py-2 font-mono text-xs leading-relaxed text-foreground [overflow-wrap:anywhere]">
                {klasifikasiStep?.rumus ??
                  `Rasio = ${formatAngka(detail.rasio_swasembada, 4)} (${formatPersen(rasioPersen, 1)}) → ${statusInfo.label}`}
              </div>
              <p className="text-xs text-muted-foreground">{statusInfo.keterangan}</p>
            </div>
          </CardContent>
        </Card>

        {/* Peta Mini Lokasi Provinsi */}
        <Card className="flex min-w-0 flex-col gap-4 py-5 shadow-none">
          <CardHeader>
            <CardTitle className="font-display text-base font-bold">Lokasi Provinsi</CardTitle>
            <CardDescription className="[overflow-wrap:anywhere]">
              Sorotan wilayah {detail.provinsi}. Klik provinsi lain untuk berpindah detail.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1">
            {miniMapError ? (
              <Alert variant="destructive">
                <AlertCircle aria-hidden="true" />
                <AlertTitle>Gagal memuat peta lokasi</AlertTitle>
                <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    {miniMapError instanceof Error
                      ? miniMapError.message
                      : "Terjadi kesalahan saat memuat lapisan peta provinsi."}
                  </span>
                  <Button
                    onClick={() => {
                      void geoQuery.refetch()
                      void mapProvincesQuery.refetch()
                    }}
                    size="sm"
                    type="button"
                    variant="outline"
                  >
                    Coba lagi
                  </Button>
                </AlertDescription>
              </Alert>
            ) : geoQuery.data && mapProvincesQuery.data ? (
              <BaseMap
                ariaLabel={`Peta mini ${detail.provinsi}`}
                basemap="auto"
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
      <Card className="overflow-hidden shadow-none" density="flush">
        <CardHeader className="border-b">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 space-y-1">
              <CardTitle className="font-display text-base font-bold">
                {detail.status === "surplus"
                  ? "Rekomendasi Penerima dari Provinsi Ini"
                  : detail.status === "defisit"
                    ? "Rekomendasi Pemasok untuk Provinsi Ini"
                    : "Keterlibatan Pencocokan Distribusi"}
              </CardTitle>
              <CardDescription>
                Berdasarkan algoritma pencocokan surplus ke defisit terdekat (jarak garis lurus
                antar pusat provinsi, bersifat potensial).
              </CardDescription>
            </div>
            <Button asChild className="shrink-0" size="sm" variant="outline">
              <Link to={distribusiLink}>
                Buka Analisis Distribusi
                <ArrowRight aria-hidden="true" className="size-3.5" />
              </Link>
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {detail.catatan || detail.status === "balanced" ? (
            <div className="p-5">
              <div className="rounded-xl bg-muted/45 p-4 text-sm text-muted-foreground [overflow-wrap:anywhere]">
                {detail.catatan ??
                  "Provinsi kategori seimbang (rasio 0,90–1,00) tidak ikut pencocokan distribusi."}
              </div>
            </div>
          ) : detail.rekomendasi_terkait.length === 0 ? (
            <div className="p-5">
              <div className="rounded-xl bg-muted/45 p-4 text-sm text-muted-foreground">
                Tidak ada alokasi distribusi untuk provinsi ini pada versi dataset ini.
              </div>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="pl-5">#</TableHead>
                      <TableHead>
                        {detail.status === "surplus" ? "Tujuan (Defisit)" : "Pemasok (Surplus)"}
                      </TableHead>
                      <TableHead className="text-right">Alokasi</TableHead>
                      <TableHead className="text-right">Jarak Garis Lurus</TableHead>
                      <TableHead className="text-right">% Kebutuhan Penerima</TableHead>
                      <TableHead className="pr-5">Koneksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recPager.pageItems.map((rec, idx) => {
                      const targetCode = detail.status === "surplus" ? rec.ke_kode : rec.dari_kode
                      const targetName = detail.status === "surplus" ? rec.ke : rec.dari
                      return (
                        <TableRow key={`${rec.urutan}-${recPager.offset + idx}`}>
                          <TableCell className="pl-5 text-xs text-muted-foreground tabular-nums">
                            {rec.urutan}
                          </TableCell>
                          <TableCell>
                            <Link
                              className="line-clamp-2 max-w-[200px] whitespace-normal font-semibold [overflow-wrap:anywhere] hover:text-primary hover:underline"
                              title={targetName}
                              to={`/analisis/${targetCode}${tahunSuffix}`}
                            >
                              {targetName}
                            </Link>
                            {rec.explanation ? (
                              <div className="mt-0.5 max-w-xs text-[11px] whitespace-normal text-muted-foreground [overflow-wrap:anywhere]">
                                {rec.explanation}
                              </div>
                            ) : null}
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
                          <TableCell className="pr-5">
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
              <TablePager
                {...recPager}
                className="flex flex-wrap items-center justify-between gap-2 border-t px-5 py-3 text-xs text-muted-foreground"
                onPageChange={recPager.setPage}
              />
            </>
          )}
        </CardContent>
      </Card>

      {/* Perbandingan Historis — hanya dirender bila >= 2 tahun dipublikasikan */}
      {detail.riwayat.length >= 2 ? (
        <Card className="gap-4 py-5 shadow-none">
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
                    label={{
                      angle: -90,
                      fill: "var(--muted-foreground)",
                      fontSize: 10,
                      position: "insideLeft",
                      style: { textAnchor: "middle" },
                      value: "ribu ton",
                    }}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                    tickFormatter={(v) => formatHistoryAxisTick(Number(v), maxHistoryTon)}
                    width={historyYAxisWidth}
                  />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    formatter={(v, nama) => [
                      v === null || v === undefined ? "—" : formatTon(Number(v)),
                      String(nama ?? ""),
                    ]}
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
