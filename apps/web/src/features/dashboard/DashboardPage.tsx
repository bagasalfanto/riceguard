import { useState } from "react"
import {
  AlertCircle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Map as MapIcon,
  Minus,
} from "lucide-react"
import { Link } from "react-router-dom"
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

import { ChartContainer } from "@/components/charts/ChartContainer"
import { LimitationBanner } from "@/components/layout/LimitationBanner"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  useProvinces,
  useRankings,
  useSummary,
  type ByRanking,
} from "@/features/dashboard/dashboardData"
import { useTahun } from "@/hooks/useTahun"
import { formatAngka, formatPersen, formatTon } from "@/lib/format"
import { tampilanStatus, type StatusProvinsi } from "@/lib/status"
import type { ProvinceItem, PulauBreakdown } from "@/lib/tipe-api"
import { cn } from "@/lib/utils"

const WARNA: Record<StatusProvinsi, string> = {
  surplus: "var(--status-surplus)",
  balanced: "var(--status-balanced)",
  defisit: "var(--status-defisit)",
}

const LABEL_RANKING: Record<ByRanking, string> = {
  produksi: "Produksi Tertinggi",
  kebutuhan: "Kebutuhan Terbesar",
  surplus: "Surplus Tertinggi",
  defisit: "Defisit Terbesar",
}

const TOOLTIP_STYLE = {
  backgroundColor: "var(--popover)",
  borderColor: "var(--border)",
  borderRadius: "var(--radius-md)",
  color: "var(--popover-foreground)",
  fontSize: "12px",
}

const MAX_BARS_PRODUKSI = 50

type UrutanProduksi =
  | "produksi-desc"
  | "produksi-asc"
  | "kebutuhan-desc"
  | "kebutuhan-asc"
  | "nama-asc"
  | "nama-desc"

const OPSI_URUTAN: Array<{ id: UrutanProduksi; label: string }> = [
  { id: "produksi-desc", label: "Produksi tertinggi" },
  { id: "produksi-asc", label: "Produksi terendah" },
  { id: "kebutuhan-desc", label: "Kebutuhan terbesar" },
  { id: "kebutuhan-asc", label: "Kebutuhan terkecil" },
  { id: "nama-asc", label: "Nama provinsi A-Z" },
  { id: "nama-desc", label: "Nama provinsi Z-A" },
]

const URUTAN_STATUS: StatusProvinsi[] = ["surplus", "defisit", "balanced"]

const PALET_PULAU = [
  { color: "var(--seq-5)", labelFill: "var(--background)" },
  { color: "var(--seq-4)", labelFill: "var(--background)" },
  { color: "var(--seq-3)", labelFill: "var(--foreground)" },
  { color: "var(--seq-2)", labelFill: "var(--foreground)" },
  { color: "var(--seq-1)", labelFill: "var(--foreground)" },
  { color: "var(--status-balanced)", labelFill: "var(--accent-lime-foreground)" },
  { color: "var(--status-defisit)", labelFill: "var(--background)" },
] as const

function StatusIcon({ status }: { status: StatusProvinsi }) {
  if (status === "surplus") return <ArrowUpRight aria-hidden="true" className="size-3" />
  if (status === "balanced") return <Minus aria-hidden="true" className="size-3" />
  return <ArrowDownRight aria-hidden="true" className="size-3" />
}

function formatSumbuTon(nilai: number): string {
  if (!Number.isFinite(nilai)) return "—"
  const abs = Math.abs(nilai)
  const formatRingkas = (skala: number, akhiran: string) => {
    const v = nilai / skala
    const desimal = Math.abs(v) >= 100 ? 0 : 1
    return `${formatAngka(v, desimal)} ${akhiran}`
  }
  if (abs >= 1_000_000_000_000) return formatRingkas(1_000_000_000_000, "T")
  if (abs >= 1_000_000_000) return formatRingkas(1_000_000_000, "M")
  if (abs >= 1_000_000) return formatRingkas(1_000_000, "jt")
  if (abs >= 1_000) return formatRingkas(1_000, "rb")
  return formatAngka(nilai, abs > 0 && abs < 10 ? 1 : 0)
}

function singkat(nama: string): string {
  return nama.length > 12 ? `${nama.slice(0, 11)}…` : nama
}

function Delta({ nilai, satuan = "%" }: { nilai: number | null | undefined; satuan?: string }) {
  if (nilai === null || nilai === undefined || !Number.isFinite(nilai)) return null
  const naik = nilai >= 0
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums",
        naik
          ? "bg-status-surplus/12 text-status-surplus-fg"
          : "bg-status-defisit/12 text-status-defisit-fg",
      )}
    >
      {naik ? (
        <ArrowUpRight aria-hidden="true" className="size-3" />
      ) : (
        <ArrowDownRight aria-hidden="true" className="size-3" />
      )}
      {satuan === "%" ? formatPersen(Math.abs(nilai)) : formatTon(Math.abs(nilai))}
    </span>
  )
}

function KartuKpi({
  judul,
  nilai,
  keterangan,
  delta,
  valueClassName,
}: {
  judul: string
  nilai: string
  keterangan: string
  delta?: number | null
  valueClassName?: string
}) {
  return (
    <Card className="min-w-0 gap-2 shadow-none" density="compact">
      <CardHeader className="min-w-0">
        <CardDescription className="min-w-0 text-xs font-medium [overflow-wrap:anywhere]">
          {judul}
        </CardDescription>
        <CardTitle
          className={cn(
            "flex min-w-0 flex-wrap items-baseline gap-2 text-xl font-bold tracking-tight tabular-nums sm:text-2xl",
            valueClassName,
          )}
        >
          <span className="min-w-0 [overflow-wrap:anywhere]">{nilai}</span>
          <Delta nilai={delta} />
        </CardTitle>
      </CardHeader>
      <CardContent className="min-w-0 text-xs text-muted-foreground tabular-nums [overflow-wrap:anywhere]">
        {keterangan}
      </CardContent>
    </Card>
  )
}

function GrafikProduksiKebutuhan({
  data,
  urutan,
}: {
  data: ProvinceItem[]
  urutan: UrutanProduksi
}) {
  if (data.length === 0) {
    return (
      <div className="flex h-44 items-center justify-center rounded-lg border border-dashed bg-muted/25 px-4 text-center text-sm text-muted-foreground">
        Belum ada data provinsi untuk grafik produksi dan kebutuhan beras.
      </div>
    )
  }

  const pembanding: Record<UrutanProduksi, (a: ProvinceItem, b: ProvinceItem) => number> = {
    "produksi-desc": (a, b) => b.produksi_beras_ton - a.produksi_beras_ton,
    "produksi-asc": (a, b) => a.produksi_beras_ton - b.produksi_beras_ton,
    "kebutuhan-desc": (a, b) => b.kebutuhan_beras_ton - a.kebutuhan_beras_ton,
    "kebutuhan-asc": (a, b) => a.kebutuhan_beras_ton - b.kebutuhan_beras_ton,
    "nama-asc": (a, b) => a.provinsi.localeCompare(b.provinsi, "id-ID"),
    "nama-desc": (a, b) => b.provinsi.localeCompare(a.provinsi, "id-ID"),
  }
  const terurut = [...data].sort(pembanding[urutan])
  const terbatas = terurut.length > MAX_BARS_PRODUKSI
  const tampil = terbatas ? terurut.slice(0, MAX_BARS_PRODUKSI) : terurut
  const lebar = Math.max(640, tampil.length * 22)

  return (
    <div className="space-y-2">
      {terbatas ? (
        <p className="px-2 text-xs text-muted-foreground tabular-nums">
          Menampilkan {MAX_BARS_PRODUKSI} dari {formatAngka(terurut.length)} provinsi sesuai urutan
          terpilih.
        </p>
      ) : null}
      <div className="overflow-x-auto pb-2">
        <div className="w-full" style={{ minWidth: lebar }}>
          <ChartContainer height={340} label="Grafik produksi dan kebutuhan beras per provinsi">
            <ResponsiveContainer height="100%" width="100%">
              <BarChart
                accessibilityLayer
                data={tampil}
                margin={{ bottom: 56, left: 8, right: 8, top: 8 }}
              >
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  angle={-45}
                  dataKey="provinsi"
                  height={70}
                  interval={0}
                  textAnchor="end"
                  tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
                  tickFormatter={singkat}
                />
                <YAxis
                  label={{
                    angle: -90,
                    dx: -2,
                    fill: "var(--muted-foreground)",
                    fontSize: 10,
                    position: "insideLeft",
                    value: "ton",
                  }}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
                  tickFormatter={formatSumbuTon}
                  width={68}
                />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(nilai, nama) => [formatTon(Number(nilai ?? 0)), String(nama ?? "")]}
                  labelFormatter={(label) => String(label ?? "")}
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
        </div>
      </div>
    </div>
  )
}

function GrafikNeraca({ data }: { data: ProvinceItem[] }) {
  if (data.length === 0) {
    return (
      <div className="flex h-44 items-center justify-center rounded-lg border border-dashed bg-muted/25 px-4 text-center text-sm text-muted-foreground">
        Belum ada data neraca beras provinsi untuk ditampilkan.
      </div>
    )
  }

  const terurut = [...data].sort((a, b) => b.rice_balance_ton - a.rice_balance_ton)
  const tinggi = Math.max(360, terurut.length * 22 + 24)

  return (
    <div className="max-h-[560px] overflow-y-auto pr-1">
      <ChartContainer
        height={tinggi}
        label="Grafik neraca beras per provinsi, warna mengikuti status"
      >
        <ResponsiveContainer height="100%" width="100%">
          <BarChart
            accessibilityLayer
            data={terurut}
            layout="vertical"
            margin={{ bottom: 4, left: 4, right: 12, top: 4 }}
          >
            <CartesianGrid horizontal={false} stroke="var(--border)" strokeDasharray="3 3" />
            <ReferenceLine stroke="var(--muted-foreground)" strokeOpacity={0.5} x={0} />
            <XAxis hide tickFormatter={formatSumbuTon} type="number" />
            <YAxis
              dataKey="provinsi"
              interval={0}
              tick={{ fill: "var(--foreground)", fontSize: 10 }}
              tickLine={false}
              type="category"
              width={128}
            />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              formatter={(nilai) => {
                const num = Number(nilai ?? 0)
                const sign = num > 0 ? "+" : ""
                return [`${sign}${formatTon(num)}`, "Neraca Beras"]
              }}
              labelFormatter={(label) => {
                const nama = String(label ?? "")
                const st = data.find((p) => p.provinsi === nama)?.status
                return st ? `${nama} (${tampilanStatus(st).label})` : nama
              }}
            />
            <Bar
              background={{ fill: "var(--muted)", radius: 3 }}
              barSize={14}
              dataKey="rice_balance_ton"
              name="Neraca Beras"
              radius={[0, 3, 3, 0]}
            >
              {terurut.map((p) => (
                <Cell fill={WARNA[p.status as StatusProvinsi]} key={p.kode_bps} />
              ))}
              <LabelList
                dataKey="rice_balance_ton"
                fill="#ffffff"
                fontSize={10}
                formatter={(nilai) => {
                  const num = Number(nilai ?? 0)
                  return `${num > 0 ? "+" : ""}${formatTon(num)}`
                }}
                position="insideRight"
                style={{ paintOrder: "stroke", stroke: "rgba(0,0,0,0.35)", strokeWidth: 2 }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartContainer>
    </div>
  )
}

function GrafikPulau({ pulau, provinsi }: { pulau: PulauBreakdown[]; provinsi: ProvinceItem[] }) {
  if (pulau.length === 0) {
    return (
      <div className="flex h-44 items-center justify-center rounded-lg border border-dashed bg-muted/25 px-4 text-center text-sm text-muted-foreground">
        Belum ada data kontribusi pulau untuk ditampilkan.
      </div>
    )
  }

  const porsiPersenAngka = (val: number | null | undefined): number | null =>
    typeof val === "number" && Number.isFinite(val) ? val * 100 : null

  const baris = [
    Object.fromEntries([
      ["__rowLabel", "Produksi"],
      ...pulau.map((p) => {
        const pct = porsiPersenAngka(p.porsi_produksi)
        return [p.pulau, pct !== null ? Math.round(pct * 10) / 10 : 0]
      }),
    ]),
  ]

  const perPulau = new Map<string, ProvinceItem[]>()
  for (const p of provinsi) {
    perPulau.set(p.pulau, [...(perPulau.get(p.pulau) ?? []), p])
  }

  return (
    <div className="space-y-4">
      <ChartContainer height={110} label="Kontribusi produksi beras per pulau, 100 persen bertumpuk">
        <ResponsiveContainer height="100%" width="100%">
          <BarChart data={baris} layout="vertical" margin={{ left: 0, right: 8 }}>
            <XAxis domain={[0, 100]} hide type="number" unit="%" />
            <YAxis dataKey="__rowLabel" hide type="category" />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              formatter={(nilai) => [`${formatAngka(Number(nilai ?? 0), 1)}%`, "Porsi"]}
            />
            {pulau.map((p, i) => {
              const slot = PALET_PULAU[i % PALET_PULAU.length]
              const pct = porsiPersenAngka(p.porsi_produksi)
              const tampilLabel = pct !== null && pct >= 5

              return (
                <Bar
                  dataKey={p.pulau}
                  fill={slot.color}
                  key={`${p.pulau}-${i}`}
                  name={p.pulau}
                  stackId="pulau"
                >
                  {tampilLabel ? (
                    <LabelList
                      dataKey={p.pulau}
                      fill={slot.labelFill}
                      fontSize={10}
                      formatter={(nilai) => `${Number(nilai ?? 0).toFixed(0)}%`}
                      position="center"
                    />
                  ) : null}
                </Bar>
              )
            })}
          </BarChart>
        </ResponsiveContainer>
      </ChartContainer>

      <ul className="grid gap-2 text-xs sm:grid-cols-2">
        {pulau.map((p, i) => {
          const slot = PALET_PULAU[i % PALET_PULAU.length]
          const pct = porsiPersenAngka(p.porsi_produksi)
          const anggotaTeks = [...(perPulau.get(p.pulau) ?? [])]
            .sort((a, b) => b.produksi_beras_ton - a.produksi_beras_ton)
            .slice(0, 3)
            .map((a) => a.provinsi)
            .join(", ")

          return (
            <li className="flex min-w-0 items-start gap-2" key={`${p.pulau}-${i}`}>
              <span
                aria-hidden="true"
                className="mt-1 size-2.5 shrink-0 rounded-xs"
                style={{ background: slot.color }}
              />
              <span className="min-w-0">
                <span className="font-semibold text-foreground [overflow-wrap:anywhere]">
                  {p.pulau}
                </span>{" "}
                <span className="text-muted-foreground tabular-nums">
                  {pct !== null ? formatPersen(pct) : "—"} &middot;{" "}
                  {formatAngka(p.jumlah_provinsi)} provinsi
                </span>
                <span
                  className="block truncate text-muted-foreground"
                  title={anggotaTeks || undefined}
                >
                  {anggotaTeks || "—"}
                </span>
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function DaftarPeringkat({ by, tahun }: { by: ByRanking; tahun?: number }) {
  const query = useRankings(by, tahun)
  const tahunSuffix = tahun ? `?tahun=${tahun}` : ""
  const valueTone =
    by === "surplus"
      ? "text-status-surplus-fg"
      : by === "defisit"
        ? "text-status-defisit-fg"
        : "text-foreground"
  const items = (query.data?.items ?? []).slice(0, 5)

  return (
    <Card className="min-w-0 shadow-none" density="compact">
      <CardHeader className="min-w-0">
        <CardTitle className="font-display text-sm font-bold">{LABEL_RANKING[by]}</CardTitle>
      </CardHeader>
      <CardContent className="min-w-0">
        {query.isLoading ? (
          <Skeleton className="h-36 w-full" />
        ) : query.error ? (
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertTitle className="text-xs">Gagal memuat peringkat</AlertTitle>
            <AlertDescription className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="min-w-0 [overflow-wrap:anywhere]">
                {query.error instanceof Error
                  ? query.error.message
                  : "Terjadi kesalahan saat memuat peringkat."}
              </span>
              <Button
                onClick={() => {
                  void query.refetch()
                }}
                size="sm"
                type="button"
                variant="outline"
              >
                Coba lagi
              </Button>
            </AlertDescription>
          </Alert>
        ) : items.length === 0 ? (
          <p className="rounded-lg border border-dashed bg-muted/25 px-3 py-6 text-center text-xs text-muted-foreground">
            Belum ada data peringkat.
          </p>
        ) : (
          <ol className="space-y-1">
            {items.map((item) => (
              <li className="min-w-0" key={item.kode_bps}>
                <Link
                  className="flex items-baseline justify-between gap-2 rounded-lg px-2 py-2 text-sm transition-colors hover:bg-accent"
                  to={`/analisis/${item.kode_bps}${tahunSuffix}`}
                >
                  <span className="flex min-w-0 items-baseline gap-2 font-medium" title={item.provinsi}>
                    <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                      {item.peringkat}.
                    </span>
                    <span className="min-w-0 truncate">{item.provinsi}</span>
                  </span>
                  <span className={cn("shrink-0 text-xs font-semibold tabular-nums", valueTone)}>
                    {formatTon(item.nilai)}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  )
}

export function DashboardPage() {
  const { tahun } = useTahun()
  const [urutan, setUrutan] = useState<UrutanProduksi>("produksi-desc")
  const tahunSuffix = tahun ? `?tahun=${tahun}` : ""
  const summary = useSummary(tahun)
  const provinces = useProvinces(tahun)

  const error = summary.error ?? provinces.error
  const loading = summary.isLoading || provinces.isLoading

  if (error) {
    return (
      <>
        <LimitationBanner />
        <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertTitle>Gagal memuat dashboard</AlertTitle>
            <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
              <span>
                {error instanceof Error ? error.message : "Terjadi kesalahan saat memuat data."}
              </span>
              <Button
                onClick={() => {
                  void summary.refetch()
                  void provinces.refetch()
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
      </>
    )
  }

  if (loading || !summary.data || !provinces.data) {
    return (
      <>
        <LimitationBanner />
        <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6">
          <Skeleton className="h-8 w-72" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton className="h-28 w-full rounded-xl" key={i} />
            ))}
          </div>
          <Skeleton className="h-80 w-full rounded-xl" />
          <div className="grid gap-4 lg:grid-cols-2">
            <Skeleton className="h-80 w-full rounded-xl" />
            <Skeleton className="h-80 w-full rounded-xl" />
          </div>
        </div>
      </>
    )
  }

  const data = summary.data
  const delta = data.delta_tahun_sebelumnya
  const items = provinces.data.items
  const totalProvinsi = provinces.data.total ?? items.length
  const jumlahTeks = formatAngka(totalProvinsi)
  const balanceSign = Number.isFinite(data.rice_balance_ton) && data.rice_balance_ton > 0 ? "+" : ""

  return (
    <>
      <LimitationBanner />

      <div className="mx-auto w-full max-w-7xl space-y-8 px-4 py-6 sm:px-6">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 space-y-1">
            <h1 className="font-display text-2xl leading-[1.2] font-bold tracking-[-0.02em] sm:text-[1.75rem]">
              Dashboard Ketahanan Beras Nasional
            </h1>
            <p className="text-sm text-muted-foreground tabular-nums">
              Gambaran nasional produksi dan kebutuhan beras {jumlahTeks} provinsi, data{" "}
              {data.tahun}.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild size="sm" variant="outline">
              <Link to={`/peta${tahunSuffix}`}>
                <MapIcon aria-hidden="true" className="size-3.5" />
                Peta Beras
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to={`/analisis${tahunSuffix}`}>
                Analisis Wilayah
                <ArrowRight aria-hidden="true" className="size-3.5" />
              </Link>
            </Button>
          </div>
        </header>

        {/* 4 Kartu KPI Nasional */}
        <section aria-label="KPI nasional" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KartuKpi
            delta={delta?.produksi_persen}
            judul="Produksi Beras Nasional"
            keterangan={`Total ${jumlahTeks} provinsi · BPS`}
            nilai={formatTon(data.produksi_beras_ton)}
          />
          <KartuKpi
            delta={delta?.kebutuhan_persen}
            judul="Estimasi Kebutuhan Nasional"
            keterangan="Penduduk × konsumsi per kapita"
            nilai={formatTon(data.kebutuhan_beras_ton)}
          />
          <KartuKpi
            delta={delta?.balance_persen}
            judul="Neraca Beras Nasional"
            keterangan={`Rasio swasembada ${formatAngka(data.rasio_swasembada, 4)}`}
            nilai={`${balanceSign}${formatTon(data.rice_balance_ton)}`}
            valueClassName={
              data.rice_balance_ton >= 0 ? "text-status-surplus-fg" : "text-status-defisit-fg"
            }
          />
          <Card className="min-w-0 gap-2 shadow-none" density="compact">
            <CardHeader className="min-w-0">
              <CardDescription className="text-xs font-medium">
                Sebaran Status Provinsi
              </CardDescription>
            </CardHeader>
            <CardContent className="flex min-w-0 flex-wrap gap-2">
              {URUTAN_STATUS.map((status) => {
                const info = tampilanStatus(status)
                return (
                  <Link
                    className="inline-flex min-h-8 items-center"
                    key={status}
                    to={`/analisis?status=${status}${tahun ? `&tahun=${tahun}` : ""}`}
                  >
                    <Badge
                      className={cn(
                        "gap-1 px-2.5 py-1 tabular-nums transition-opacity hover:opacity-85",
                        info.kelas,
                      )}
                      variant="outline"
                    >
                      <StatusIcon status={status} />
                      <span>
                        {info.label} {formatAngka(data.jumlah_status[status])}
                      </span>
                    </Badge>
                  </Link>
                )
              })}
            </CardContent>
          </Card>
        </section>

        {/* Visualisasi Grafik Provinsi & Pulau */}
        <section aria-label="Visualisasi statistik" className="space-y-4">
          <h2 className="font-display text-lg font-bold tracking-tight">
            Produksi, Kebutuhan, &amp; Neraca Nasional
          </h2>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="min-w-0 gap-3 py-5 shadow-none lg:col-span-2">
              <CardHeader className="px-5">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 space-y-1.5">
                    <CardTitle className="font-display text-base font-bold">
                      Produksi vs Kebutuhan per Provinsi
                    </CardTitle>
                    <CardDescription className="tabular-nums">
                      {formatAngka(items.length)} provinsi.
                    </CardDescription>
                  </div>
                  <label className="flex shrink-0 items-center gap-2 text-xs">
                    <span className="text-muted-foreground">Urutkan:</span>
                    <select
                      aria-label="Urutkan grafik produksi dan kebutuhan"
                      className="h-9 rounded-lg border bg-background px-2.5 text-xs font-medium text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                      onChange={(e) => setUrutan(e.target.value as UrutanProduksi)}
                      value={urutan}
                    >
                      {OPSI_URUTAN.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </CardHeader>
              <CardContent className="px-5">
                <GrafikProduksiKebutuhan data={items} urutan={urutan} />
              </CardContent>
            </Card>

            <Card className="min-w-0 gap-3 py-5 shadow-none">
              <CardHeader className="px-5">
                <CardTitle className="font-display text-base font-bold">
                  Neraca Beras per Provinsi
                </CardTitle>
                <CardDescription>
                  Warna mengikuti status provinsi (Surplus, Seimbang, Defisit), bukan tanda neraca.
                </CardDescription>
              </CardHeader>
              <CardContent className="px-5">
                <GrafikNeraca data={items} />
              </CardContent>
            </Card>

            <Card className="min-w-0 gap-3 py-5 shadow-none">
              <CardHeader className="px-5">
                <CardTitle className="font-display text-base font-bold">
                  Kontribusi Produksi per Pulau
                </CardTitle>
                <CardDescription>
                  Porsi produksi beras nasional pada klaster pulau (100%).
                </CardDescription>
              </CardHeader>
              <CardContent className="px-5">
                <GrafikPulau provinsi={items} pulau={data.pulau_breakdown} />
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Peringkat Teratas */}
        <section aria-label="Peringkat teratas" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold tracking-tight">Peringkat Teratas</h2>
            <Link
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline tabular-nums"
              to={`/analisis?tab=ranking${tahun ? `&tahun=${tahun}` : ""}`}
            >
              Lihat seluruh {jumlahTeks} provinsi
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <DaftarPeringkat by="produksi" tahun={tahun} />
            <DaftarPeringkat by="kebutuhan" tahun={tahun} />
            <DaftarPeringkat by="surplus" tahun={tahun} />
            <DaftarPeringkat by="defisit" tahun={tahun} />
          </div>
        </section>
      </div>
    </>
  )
}
