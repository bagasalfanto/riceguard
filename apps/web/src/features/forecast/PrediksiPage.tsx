import { useMemo, useState } from "react"
import {
  AlertCircle,
  AlertTriangle,
  BarChart3,
  CalendarDays,
  Cpu,
  Database,
  Info,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from "lucide-react"
import { Link } from "react-router-dom"
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

import { ChartContainer } from "@/components/charts/ChartContainer"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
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
  extractForecastUnavailableReason,
  isForecastUnavailableError,
  useForecast,
  type ForecastResponse,
} from "@/features/forecast/forecastData"
import { formatAngka, formatTon } from "@/lib/format"

const NON_OFFICIAL_BANNER_TEXT =
  "Prediksi AI Eksperimental: Berasal dari model eksternal di luar dataset resmi dan tidak memengaruhi KPI, peta, rekomendasi, maupun laporan resmi."

const MAX_Y_LABEL_CHARS = 18
const MAX_VISIBLE_MISSING_CODES = 20

function formatYAxisLabel(nama: string): string {
  if (nama.length <= MAX_Y_LABEL_CHARS) return nama
  return `${nama.slice(0, MAX_Y_LABEL_CHARS - 1)}…`
}

function formatNilaiSatuan(nilai: number | null | undefined, satuan: string): string {
  if (nilai === null || nilai === undefined || !Number.isFinite(nilai)) return "—"
  const cleanUnit = satuan.trim()
  if (cleanUnit.toLowerCase() === "ton") {
    return formatTon(nilai)
  }
  return cleanUnit ? `${formatAngka(nilai)} ${cleanUnit}` : formatAngka(nilai)
}

function formatAxisCompact(nilai: number): string {
  if (!Number.isFinite(nilai)) return "—"
  const abs = Math.abs(nilai)
  if (abs >= 1_000_000) return `${formatAngka(nilai / 1_000_000, 1)} jt`
  if (abs >= 1_000) return `${formatAngka(nilai / 1_000, 0)} rb`
  return formatAngka(nilai, 0)
}

function formatInterval(
  bawah: number | null | undefined,
  atas: number | null | undefined,
  satuan: string,
): string {
  const validBawah = bawah !== null && bawah !== undefined && Number.isFinite(bawah)
  const validAtas = atas !== null && atas !== undefined && Number.isFinite(atas)
  const cleanUnit = satuan.trim()
  if (validBawah && validAtas) {
    return cleanUnit
      ? `${formatAngka(bawah)}-${formatAngka(atas)} ${cleanUnit}`
      : `${formatAngka(bawah)}-${formatAngka(atas)}`
  }
  if (validBawah) return `≥ ${formatNilaiSatuan(bawah, satuan)}`
  if (validAtas) return `≤ ${formatNilaiSatuan(atas, satuan)}`
  return "—"
}

function getTahunTersedia(data: ForecastResponse): number[] {
  const raw = data.details?.tahun_tersedia
  if (!Array.isArray(raw)) return []
  return raw.filter((item): item is number => typeof item === "number" && Number.isFinite(item))
}

function getKodeTanpaPrediksi(data: ForecastResponse): string[] {
  const raw = data.details?.kode_tanpa_prediksi
  if (!Array.isArray(raw)) return []
  return raw.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
}

function ForecastLoadingSkeleton() {
  return (
    <Card className="shadow-none">
      <CardHeader className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Skeleton className="h-6 w-52" />
          <Skeleton className="h-8 w-40" />
        </div>
        <Skeleton className="h-9 w-full max-w-sm" />
      </CardHeader>
      <CardContent className="space-y-3">
        <Skeleton className="h-64 w-full rounded-xl" />
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton className="h-10 w-full" key={index} />
        ))}
      </CardContent>
    </Card>
  )
}

function ForecastUnavailableCard({ reason }: { reason: string | null }) {
  return (
    <Card className="border-dashed py-6 shadow-none">
      <CardHeader className="space-y-2">
        <div className="flex items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground">
            <Sparkles aria-hidden="true" className="size-4" />
          </span>
          <div className="min-w-0 space-y-1">
            <CardTitle className="font-display text-lg font-semibold tracking-[-0.015em]">
              Prediksi belum tersedia
            </CardTitle>
            <CardDescription className="[overflow-wrap:anywhere]">
              {reason ?? "Layanan model prediksi eksternal saat ini belum diaktifkan."}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="max-w-[70ch] text-sm leading-relaxed text-muted-foreground">
          Tidak ada angka pengganti atau estimasi tiruan yang ditampilkan saat layanan prediksi
          tidak tersedia. Data resmi pada Dashboard, Peta Beras, dan Rekomendasi tetap beroperasi
          seperti biasa.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm">
            <Link to="/dashboard">Kembali ke Dashboard</Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link to="/data">
              <Database aria-hidden="true" className="size-4" />
              Data &amp; Metodologi
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

export function PrediksiPage() {
  const [selectedTahun, setSelectedTahun] = useState<number | undefined>(undefined)
  const [searchQuery, setSearchQuery] = useState("")
  const [showAllMissingCodes, setShowAllMissingCodes] = useState(false)

  const { data, error, isError, isLoading, isFetching, refetch } = useForecast(selectedTahun)

  const filteredItems = useMemo(() => {
    const items = data?.items ?? []
    const needle = searchQuery.trim().toLowerCase()
    if (!needle) return items
    return items.filter(
      (item) =>
        (item.provinsi ?? "").toLowerCase().includes(needle) ||
        (item.kode_bps ?? "").toLowerCase().includes(needle),
    )
  }, [data?.items, searchQuery])

  const tablePager = usePaginasi(
    filteredItems,
    `${data?.tahun ?? ""}-${searchQuery}-${filteredItems.length}`,
  )

  const topChartData = useMemo(() => {
    return [...filteredItems]
      .filter((item) => Number.isFinite(item.nilai))
      .sort((a, b) => b.nilai - a.nilai)
      .slice(0, 10)
      .map((item) => ({
        provinsi: item.provinsi,
        nilai: item.nilai,
        interval: formatInterval(item.interval_bawah, item.interval_atas, data?.satuan ?? "ton"),
      }))
  }, [filteredItems, data?.satuan])

  const maxYLabelLen = useMemo(
    () =>
      topChartData.reduce(
        (max, item) => Math.max(max, Math.min(MAX_Y_LABEL_CHARS, item.provinsi.length)),
        0,
      ),
    [topChartData],
  )
  const yAxisWidth = Math.min(156, Math.max(90, maxYLabelLen * 7 + 18))
  const chartHeight = Math.min(360, Math.max(160, topChartData.length * 28 + 64))
  const hasNegativeChartValues = useMemo(
    () => topChartData.some((item) => item.nilai < 0),
    [topChartData],
  )

  const unavailable = isError && isForecastUnavailableError(error)
  const unavailableReason = unavailable ? extractForecastUnavailableReason(error) : null
  const tahunTersedia = data ? getTahunTersedia(data) : []
  const kodeTanpaPrediksi = data ? getKodeTanpaPrediksi(data) : []
  const activeTahun = selectedTahun ?? data?.tahun
  const modelLabel = data?.model?.nama
    ? `${data.model.nama}${data.model.versi ? ` v${data.model.versi}` : ""}`
    : null
  const hasMoreMissingCodes = kodeTanpaPrediksi.length > MAX_VISIBLE_MISSING_CODES
  const visibleMissingCodes = showAllMissingCodes
    ? kodeTanpaPrediksi
    : kodeTanpaPrediksi.slice(0, MAX_VISIBLE_MISSING_CODES)

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      <header className="space-y-1">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-2xl leading-[1.2] font-bold tracking-[-0.02em] text-foreground sm:text-[1.75rem]">
            Prediksi Produksi Beras (Model AI)
          </h1>
          <Badge
            className="border-status-balanced/40 bg-status-balanced/15 text-xs font-medium text-status-balanced-fg"
            variant="outline"
          >
            Eksperimental · Non-Resmi
          </Badge>
        </div>
        <p className="max-w-[70ch] text-sm leading-relaxed text-muted-foreground">
          Proyeksi produksi beras per provinsi dari model eksternal untuk eksplorasi, terisolasi
          sepenuhnya dari dataset resmi RiceGuard.
        </p>
      </header>

      <Alert className="border-status-balanced/45 bg-status-balanced/12 text-foreground shadow-none">
        <AlertTriangle aria-hidden="true" className="text-status-balanced-fg" />
        <AlertTitle className="font-semibold text-status-balanced-fg">
          Penanda Non-Resmi
        </AlertTitle>
        <AlertDescription className="text-foreground/90">
          <p className="max-w-[75ch] leading-relaxed whitespace-normal [overflow-wrap:anywhere]">
            {NON_OFFICIAL_BANNER_TEXT}
          </p>
        </AlertDescription>
      </Alert>

      {isLoading ? (
        <ForecastLoadingSkeleton />
      ) : unavailable ? (
        <ForecastUnavailableCard reason={unavailableReason} />
      ) : isError ? (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>Gagal memuat prediksi</AlertTitle>
          <AlertDescription className="flex w-full flex-wrap items-center justify-between gap-3">
            <span className="min-w-0 [overflow-wrap:anywhere]">
              {error instanceof Error
                ? error.message
                : "Terjadi gangguan saat menghubungi model prediksi eksternal."}
            </span>
            <Button
              disabled={isFetching}
              onClick={() => {
                void refetch()
              }}
              size="sm"
              type="button"
              variant="outline"
            >
              <RefreshCw aria-hidden="true" className={isFetching ? "animate-spin" : undefined} />
              Coba lagi
            </Button>
          </AlertDescription>
        </Alert>
      ) : data ? (
        <div className="space-y-6">
          {/* Grafik 10 Provinsi Proyeksi Tertinggi */}
          {topChartData.length > 0 ? (
            <Card className="shadow-none">
              <CardHeader>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <CardTitle className="flex items-center gap-2 font-display text-base font-semibold tracking-[-0.015em]">
                      <BarChart3 aria-hidden="true" className="size-4 shrink-0 text-primary" />
                      Proyeksi Tertinggi Tahun {data.tahun} (Model AI)
                    </CardTitle>
                    <CardDescription className="[overflow-wrap:anywhere]">
                      Menampilkan hingga 10 provinsi dengan nilai prediksi terbesar ({data.satuan}).
                    </CardDescription>
                  </div>
                  {modelLabel ? (
                    <Badge className="max-w-full gap-1.5 overflow-hidden" variant="secondary">
                      <Cpu aria-hidden="true" className="size-3.5 shrink-0" />
                      <span className="min-w-0 truncate" title={modelLabel}>
                        {modelLabel}
                      </span>
                    </Badge>
                  ) : null}
                </div>
              </CardHeader>
              <CardContent>
                <ChartContainer
                  height={chartHeight}
                  label={`Grafik 10 provinsi dengan proyeksi produksi AI tertinggi tahun ${data.tahun}`}
                >
                  <ResponsiveContainer height="100%" width="100%">
                    <BarChart
                      accessibilityLayer
                      data={topChartData}
                      layout="vertical"
                      margin={{ top: 8, right: 20, bottom: 8, left: 12 }}
                    >
                      <CartesianGrid
                        horizontal={false}
                        stroke="var(--border)"
                        strokeDasharray="3 3"
                      />
                      <XAxis
                        axisLine={{ stroke: "var(--border)" }}
                        tick={{
                          fill: "var(--muted-foreground)",
                          fontSize: 11,
                          fontFamily: "var(--font-sans)",
                        }}
                        tickFormatter={(val) => formatAxisCompact(Number(val))}
                        tickLine={false}
                        type="number"
                      />
                      <YAxis
                        axisLine={false}
                        dataKey="provinsi"
                        tick={{
                          fill: "var(--foreground)",
                          fontSize: 11,
                          fontFamily: "var(--font-sans)",
                        }}
                        tickFormatter={(val) => formatYAxisLabel(String(val ?? ""))}
                        tickLine={false}
                        type="category"
                        width={yAxisWidth}
                      />
                      {hasNegativeChartValues ? (
                        <ReferenceLine stroke="var(--muted-foreground)" strokeOpacity={0.6} x={0} />
                      ) : null}
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "var(--popover)",
                          border: "1px solid var(--border)",
                          borderRadius: "var(--radius-md)",
                          boxShadow: "var(--hud-shadow)",
                          color: "var(--popover-foreground)",
                          fontSize: "12px",
                          fontVariantNumeric: "tabular-nums",
                          maxWidth: "280px",
                          whiteSpace: "normal",
                        }}
                        formatter={(val) => [
                          formatNilaiSatuan(
                            val === null || val === undefined ? Number.NaN : Number(val),
                            data.satuan,
                          ),
                          "Nilai Prediksi",
                        ]}
                      />
                      <Bar
                        dataKey="nilai"
                        fill="var(--primary)"
                        radius={[0, 6, 6, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartContainer>
              </CardContent>
            </Card>
          ) : null}

          {/* Tabel Lengkap Proyeksi */}
          <Card className="overflow-hidden shadow-none" density="flush">
            <CardHeader className="space-y-4 border-b">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <CardTitle className="flex flex-wrap items-center gap-2 font-display text-base font-semibold tracking-[-0.015em]">
                    <span className="tabular-nums">Proyeksi Produksi Tahun {data.tahun}</span>
                    {modelLabel ? (
                      <Badge className="max-w-full gap-1 overflow-hidden" variant="secondary">
                        <Cpu aria-hidden="true" className="size-3.5 shrink-0" />
                        <span className="min-w-0 truncate" title={modelLabel}>
                          {modelLabel}
                        </span>
                      </Badge>
                    ) : null}
                  </CardTitle>
                  <CardDescription className="min-w-0 tabular-nums [overflow-wrap:anywhere]">
                    Menampilkan {formatAngka(filteredItems.length)} dari{" "}
                    {formatAngka(data.items.length)} provinsi (satuan: {data.satuan}).
                  </CardDescription>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {tahunTersedia.length > 0 ? (
                    <label className="inline-flex items-center gap-2 text-xs">
                      <CalendarDays aria-hidden="true" className="size-4 text-muted-foreground" />
                      <span className="font-medium text-muted-foreground">Tahun target</span>
                      <select
                        aria-label="Pilih tahun target prediksi"
                        className="h-9 rounded-md border bg-background px-2.5 text-xs font-medium text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                        disabled={isFetching}
                        onChange={(event) => {
                          const parsed = Number(event.target.value)
                          setSelectedTahun(Number.isFinite(parsed) ? parsed : undefined)
                        }}
                        value={activeTahun ?? ""}
                      >
                        {tahunTersedia.map((year) => (
                          <option key={year} value={year}>
                            {year}
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : (
                    <Badge className="gap-1.5 tabular-nums" variant="outline">
                      <CalendarDays aria-hidden="true" className="size-3.5" />
                      <span>Tahun target: {data.tahun}</span>
                    </Badge>
                  )}
                </div>
              </div>

              <div className="relative w-full max-w-sm">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  aria-label="Cari provinsi atau kode BPS"
                  className="pr-10 pl-9"
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Cari provinsi atau kode BPS..."
                  type="search"
                  value={searchQuery}
                />
                {searchQuery ? (
                  <Button
                    aria-label="Hapus pencarian"
                    className="absolute top-1/2 right-1.5 -translate-y-1/2"
                    onClick={() => setSearchQuery("")}
                    size="icon-sm"
                    type="button"
                    variant="ghost"
                  >
                    <X aria-hidden="true" className="size-3.5" />
                  </Button>
                ) : null}
              </div>
            </CardHeader>

            <CardContent>
              {kodeTanpaPrediksi.length > 0 ? (
                <div className="border-b px-4 py-4 sm:px-5">
                  <Alert className="shadow-none">
                    <Info aria-hidden="true" />
                    <AlertTitle>Sebagian provinsi tidak memiliki prediksi</AlertTitle>
                    <AlertDescription className="min-w-0 space-y-2 [overflow-wrap:anywhere]">
                      <p className="whitespace-normal [overflow-wrap:anywhere]">
                        {kodeTanpaPrediksi.length} kode BPS tidak disertakan dalam respons model dan
                        tidak diisi angka nol:{" "}
                        <span className="font-mono text-xs">{visibleMissingCodes.join(", ")}</span>
                        {!showAllMissingCodes && hasMoreMissingCodes ? ", …" : "."}
                      </p>
                      {hasMoreMissingCodes ? (
                        <Button
                          className="text-xs"
                          onClick={() => setShowAllMissingCodes((prev) => !prev)}
                          size="sm"
                          type="button"
                          variant="outline"
                        >
                          {showAllMissingCodes
                            ? "Tampilkan lebih sedikit"
                            : `Lihat semua (${kodeTanpaPrediksi.length} kode)`}
                        </Button>
                      ) : null}
                    </AlertDescription>
                  </Alert>
                </div>
              ) : null}

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-24 pl-4 sm:pl-5">Kode BPS</TableHead>
                    <TableHead>Provinsi</TableHead>
                    <TableHead className="text-right">Nilai Prediksi</TableHead>
                    <TableHead className="pr-4 text-right sm:pr-5">Interval Keyakinan</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredItems.length === 0 ? (
                    <TableRow>
                      <TableCell className="py-8 text-center text-muted-foreground" colSpan={4}>
                        {searchQuery
                          ? "Tidak ada provinsi yang cocok dengan pencarian."
                          : "Belum ada item prediksi untuk tahun target ini."}
                      </TableCell>
                    </TableRow>
                  ) : (
                    tablePager.pageItems.map((item) => (
                      <TableRow key={item.kode_bps}>
                        <TableCell className="pl-4 font-mono text-xs text-muted-foreground sm:pl-5">
                          {item.kode_bps}
                        </TableCell>
                        <TableCell className="max-w-[220px] font-medium whitespace-normal">
                          <span
                            className="line-clamp-2 [overflow-wrap:anywhere]"
                            title={item.provinsi}
                          >
                            {item.provinsi}
                          </span>
                        </TableCell>
                        <TableCell className="max-w-[260px] text-right font-semibold whitespace-normal tabular-nums [overflow-wrap:anywhere]">
                          {formatNilaiSatuan(item.nilai, data.satuan)}
                        </TableCell>
                        <TableCell className="max-w-[280px] pr-4 text-right whitespace-normal text-muted-foreground tabular-nums [overflow-wrap:anywhere] sm:pr-5">
                          {formatInterval(item.interval_bawah, item.interval_atas, data.satuan)}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
              <TablePager
                {...tablePager}
                className="border-t px-4 py-3 sm:px-5"
                onPageChange={tablePager.setPage}
              />
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  )
}
