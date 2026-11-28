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
import {
  extractForecastUnavailableReason,
  isForecastUnavailableError,
  useForecast,
  type ForecastResponse,
} from "@/features/forecast/forecastData"
import { formatAngka, formatTon } from "@/lib/format"

const NON_OFFICIAL_BANNER_TEXT =
  "Prediksi AI Eksperimental — Berasal dari model eksternal di luar dataset resmi dan tidak memengaruhi KPI, peta, rekomendasi, maupun laporan resmi."

function formatNilaiSatuan(nilai: number, satuan: string): string {
  if (satuan.trim().toLowerCase() === "ton") {
    return formatTon(nilai)
  }
  return `${formatAngka(nilai)} ${satuan}`
}

function formatAxisCompact(nilai: number): string {
  if (!Number.isFinite(nilai)) return "—"
  const abs = Math.abs(nilai)
  if (abs >= 1_000_000) return `${formatAngka(nilai / 1_000_000, 1)} jt`
  if (abs >= 1_000) return `${formatAngka(nilai / 1_000, 0)} rb`
  return formatAngka(nilai, 0)
}

function formatInterval(bawah: number | null, atas: number | null, satuan: string): string {
  if (bawah !== null && atas !== null) {
    return `${formatAngka(bawah)} – ${formatAngka(atas)} ${satuan}`
  }
  if (bawah !== null) return `≥ ${formatNilaiSatuan(bawah, satuan)}`
  if (atas !== null) return `≤ ${formatNilaiSatuan(atas, satuan)}`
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
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-full bg-secondary text-muted-foreground">
            <Sparkles aria-hidden="true" className="size-4" />
          </span>
          <div>
            <CardTitle className="font-display text-lg font-semibold tracking-[-0.015em]">
              Prediksi belum tersedia
            </CardTitle>
            <CardDescription className="mt-0.5">
              {reason ?? "Layanan model prediksi eksternal saat ini belum diaktifkan."}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="max-w-[70ch] text-sm leading-relaxed text-muted-foreground">
          Tidak ada angka pengganti atau estimasi tiruan yang ditampilkan saat layanan prediksi
          tidak tersedia. Data resmi pada Dasbor, Peta Beras, dan Rekomendasi tetap beroperasi
          seperti biasa.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm">
            <Link to="/dashboard">Kembali ke Dasbor</Link>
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

  const { data, error, isError, isLoading, isFetching, refetch } = useForecast(selectedTahun)

  const filteredItems = useMemo(() => {
    const items = data?.items ?? []
    const needle = searchQuery.trim().toLowerCase()
    if (!needle) return items
    return items.filter(
      (item) =>
        item.provinsi.toLowerCase().includes(needle) || item.kode_bps.toLowerCase().includes(needle),
    )
  }, [data?.items, searchQuery])

  const topChartData = useMemo(() => {
    return [...filteredItems]
      .sort((a, b) => b.nilai - a.nilai)
      .slice(0, 10)
      .map((item) => ({
        provinsi: item.provinsi,
        nilai: item.nilai,
        interval: formatInterval(item.interval_bawah, item.interval_atas, data?.satuan ?? "ton"),
      }))
  }, [filteredItems, data?.satuan])

  const unavailable = isError && isForecastUnavailableError(error)
  const unavailableReason = unavailable ? extractForecastUnavailableReason(error) : null
  const tahunTersedia = data ? getTahunTersedia(data) : []
  const kodeTanpaPrediksi = data ? getKodeTanpaPrediksi(data) : []
  const activeTahun = selectedTahun ?? data?.tahun

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      <header className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-display text-[1.75rem] leading-[1.2] font-bold tracking-[-0.02em] text-foreground">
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
          <p className="max-w-[75ch] leading-relaxed whitespace-normal break-words">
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
            <span>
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
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <CardTitle className="flex items-center gap-2 font-display text-base font-semibold tracking-[-0.015em]">
                      <BarChart3 aria-hidden="true" className="size-4 text-primary" />
                      Proyeksi Tertinggi Tahun {data.tahun} (Model AI)
                    </CardTitle>
                    <CardDescription className="mt-0.5">
                      Menampilkan hingga 10 provinsi dengan nilai prediksi terbesar ({data.satuan}).
                    </CardDescription>
                  </div>
                  {data.model?.nama ? (
                    <Badge className="gap-1.5" variant="secondary">
                      <Cpu aria-hidden="true" className="size-3.5" />
                      <span>
                        {data.model.nama}
                        {data.model.versi ? ` v${data.model.versi}` : ""}
                      </span>
                    </Badge>
                  ) : null}
                </div>
              </CardHeader>
              <CardContent className="px-2 sm:px-4">
                <ChartContainer
                  height={300}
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
                        tickLine={false}
                        type="category"
                        width={132}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "var(--popover)",
                          border: "1px solid var(--border)",
                          borderRadius: "var(--radius-md)",
                          boxShadow: "var(--hud-shadow)",
                          color: "var(--popover-foreground)",
                          fontSize: "12px",
                          fontVariantNumeric: "tabular-nums",
                        }}
                        formatter={(val) => [
                          formatNilaiSatuan(Number(val), data.satuan),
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
          <Card className="shadow-none">
            <CardHeader className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <CardTitle className="flex flex-wrap items-center gap-2 font-display text-base font-semibold tracking-[-0.015em]">
                    <span className="tabular-nums">Proyeksi Produksi Tahun {data.tahun}</span>
                    {data.model?.nama ? (
                      <Badge className="gap-1" variant="secondary">
                        <Cpu aria-hidden="true" className="size-3.5" />
                        <span>
                          {data.model.nama}
                          {data.model.versi ? ` v${data.model.versi}` : ""}
                        </span>
                      </Badge>
                    ) : null}
                  </CardTitle>
                  <CardDescription className="tabular-nums">
                    Menampilkan {filteredItems.length} dari {data.items.length} provinsi (satuan:{" "}
                    {data.satuan}).
                  </CardDescription>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {tahunTersedia.length > 0 ? (
                    <label className="inline-flex items-center gap-2 text-xs">
                      <CalendarDays aria-hidden="true" className="size-4 text-muted-foreground" />
                      <span className="font-medium text-muted-foreground">Tahun target</span>
                      <select
                        aria-label="Pilih tahun target prediksi"
                        className="h-8 rounded-md border bg-background px-2.5 text-xs font-medium text-foreground focus-visible:outline-2 focus-visible:outline-ring"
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
                  className="pr-9 pl-9"
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Cari provinsi atau kode BPS..."
                  type="search"
                  value={searchQuery}
                />
                {searchQuery ? (
                  <Button
                    aria-label="Hapus pencarian"
                    className="absolute top-1/2 right-1 size-7 -translate-y-1/2"
                    onClick={() => setSearchQuery("")}
                    size="icon"
                    type="button"
                    variant="ghost"
                  >
                    <X aria-hidden="true" className="size-3.5" />
                  </Button>
                ) : null}
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {kodeTanpaPrediksi.length > 0 ? (
                <Alert className="shadow-none">
                  <Info aria-hidden="true" />
                  <AlertTitle>Sebagian provinsi tidak memiliki prediksi</AlertTitle>
                  <AlertDescription>
                    <p className="whitespace-normal break-words">
                      {kodeTanpaPrediksi.length} kode BPS tidak disertakan dalam respons model dan
                      tidak diisi angka nol:{" "}
                      <span className="font-mono text-xs">{kodeTanpaPrediksi.join(", ")}</span>.
                    </p>
                  </AlertDescription>
                </Alert>
              ) : null}

              <div className="overflow-hidden rounded-xl border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-24 pl-4">Kode BPS</TableHead>
                      <TableHead>Provinsi</TableHead>
                      <TableHead className="text-right">Nilai Prediksi</TableHead>
                      <TableHead className="pr-4 text-right">Interval Keyakinan</TableHead>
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
                      filteredItems.map((item) => (
                        <TableRow key={item.kode_bps}>
                          <TableCell className="pl-4 font-mono text-xs text-muted-foreground">
                            {item.kode_bps}
                          </TableCell>
                          <TableCell className="font-medium">{item.provinsi}</TableCell>
                          <TableCell className="text-right font-semibold tabular-nums">
                            {formatNilaiSatuan(item.nilai, data.satuan)}
                          </TableCell>
                          <TableCell className="pr-4 text-right text-muted-foreground tabular-nums">
                            {formatInterval(item.interval_bawah, item.interval_atas, data.satuan)}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  )
}
