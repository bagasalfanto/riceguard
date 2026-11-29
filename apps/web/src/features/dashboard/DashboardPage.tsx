import { useEffect, useState } from "react"
import {
  AlertCircle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Award,
  BarChart3,
  Globe2,
  Layers,
  Map as MapIcon,
  Minus,
  Scale,
  Users,
  Wheat,
  type LucideIcon,
} from "lucide-react"
import { Link } from "react-router-dom"
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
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

/* ── Helpers ────────────────────────────────────────────────── */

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
  borderColor: "var(--input)",
  borderRadius: "var(--radius-md)",
  boxShadow: "0 4px 16px rgba(16, 38, 26, 0.08)",
  color: "var(--popover-foreground)",
  fontSize: "12px",
}

const URUTAN_STATUS: StatusProvinsi[] = ["surplus", "defisit", "balanced"]

const PALET_PULAU = [
  { color: "var(--primary)", labelFill: "var(--primary-foreground)" },
  { color: "var(--seq-4)", labelFill: "var(--foreground)" },
  { color: "var(--foreground)", labelFill: "var(--background)" },
  { color: "var(--line-dashed, var(--seq-3))", labelFill: "var(--foreground)" },
  { color: "var(--muted-foreground)", labelFill: "var(--background)" },
  { color: "var(--seq-2)", labelFill: "var(--foreground)" },
  { color: "var(--seq-5)", labelFill: "var(--primary-foreground)" },
] as const

function StatusIcon({ status }: { status: StatusProvinsi }) {
  if (status === "surplus") return <ArrowUpRight aria-hidden="true" className="size-3" />
  if (status === "balanced") return <Minus aria-hidden="true" className="size-3" />
  return <ArrowDownRight aria-hidden="true" className="size-3" />
}

/** Format ringkas: 34.690.959 → "34,7 jt ton" */
function formatRingkasTon(nilai: number): string {
  if (!Number.isFinite(nilai)) return "—"
  const abs = Math.abs(nilai)
  const sign = nilai < 0 ? "-" : nilai > 0 ? "+" : ""
  if (abs >= 1_000_000) {
    const jt = nilai / 1_000_000
    return `${abs >= 1_000_000 ? sign : ""}${formatAngka(jt, 1)} juta ton`
  }
  if (abs >= 1_000) {
    return `${sign}${formatAngka(nilai / 1_000, 1)} ribu ton`
  }
  return `${sign}${formatAngka(nilai)} ton`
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

/** Animasi angka naik halus ~650ms (dimatikan jika prefers-reduced-motion). */
function useCountUp(target: number, durationMs = 650): number {
  const [value, setValue] = useState(target)

  useEffect(() => {
    if (!Number.isFinite(target)) {
      setValue(target)
      return
    }
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setValue(target)
      return
    }

    let rafId = 0
    const start = performance.now()
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs)
      const eased = 1 - Math.pow(1 - progress, 3)
      setValue(target * eased)
      if (progress < 1) {
        rafId = requestAnimationFrame(tick)
      }
    }
    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [target, durationMs])

  return value
}

/* ── KPI Card ───────────────────────────────────────────────── */

function KartuKpi({
  judul,
  nilai,
  nilaiPenuh,
  keterangan,
  icon: Icon,
  delta,
  valueClassName,
  highlight,
}: {
  judul: string
  nilai: string
  nilaiPenuh: string
  keterangan: string
  icon: LucideIcon
  delta?: number | null
  valueClassName?: string
  highlight?: boolean
}) {
  return (
    <Card
      className={cn(
        "group relative min-w-0 gap-2 overflow-hidden shadow-none transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm",
        highlight && "border-(--mint-border,var(--border)) bg-(--mint,var(--card))",
      )}
      density="compact"
    >
      {highlight ? (
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute -right-3 -bottom-3 size-24 text-primary opacity-[0.08] transition-transform duration-300 group-hover:scale-105"
          fill="none"
          viewBox="0 0 96 96"
        >
          <path
            d="M20 82C32 64 48 44 74 18M44 58c-8-2-14-9-14-18 9 0 16 6 18 14M56 44c-8-2-14-9-14-18 9 0 16 6 18 14M66 32c-7-2-12-7-12-15 8 0 14 5 15 12"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="3"
          />
        </svg>
      ) : null}
      <CardHeader className="relative min-w-0">
        <CardDescription className="flex min-w-0 items-center justify-between gap-2 text-xs font-medium [overflow-wrap:anywhere]">
          <span>{judul}</span>
          <Icon
            aria-hidden="true"
            className="size-4 shrink-0 text-primary transition-transform duration-200 group-hover:scale-110"
          />
        </CardDescription>
        <CardTitle
          className={cn(
            "flex min-w-0 flex-wrap items-baseline gap-2 font-bold tracking-tight tabular-nums whitespace-nowrap",
            "text-[clamp(1.125rem,2.5vw,1.5rem)]",
            valueClassName,
          )}
          title={nilaiPenuh}
        >
          <span className="min-w-0">{nilai}</span>
          <Delta nilai={delta} />
        </CardTitle>
      </CardHeader>
      <CardContent className="relative min-w-0 text-xs text-muted-foreground tabular-nums [overflow-wrap:anywhere]">
        {keterangan}
      </CardContent>
    </Card>
  )
}

/* ── Grafik Neraca (top 10 + bottom 10, horizontal bars) ──── */

type NeracaView = "neraca" | "produksi-kebutuhan"

function GrafikNeracaUtama({
  data,
  view,
  showAll,
}: {
  data: ProvinceItem[]
  view: NeracaView
  showAll: boolean
}) {
  if (data.length === 0) {
    return (
      <div className="flex h-44 items-center justify-center rounded-lg border border-dashed bg-muted/25 px-4 text-center text-sm text-muted-foreground">
        Belum ada data provinsi.
      </div>
    )
  }

  if (view === "produksi-kebutuhan") {
    return <GrafikProduksiKebutuhanHorizontal data={data} showAll={showAll} />
  }

  const terurut = [...data].sort((a, b) => b.rice_balance_ton - a.rice_balance_ton)
  const tampil = showAll ? terurut : [...terurut.slice(0, 10), ...terurut.slice(-10)]
  // Deduplicate jika < 20 provinsi
  const seen = new Set<string>()
  const final = tampil.filter((p) => {
    if (seen.has(p.kode_bps)) return false
    seen.add(p.kode_bps)
    return true
  })

  const tinggi = Math.max(360, final.length * 24 + 24)

  return (
    <div className="max-h-[600px] overflow-y-auto pr-1">
      <ChartContainer
        height={tinggi}
        label="Grafik neraca beras per provinsi, warna mengikuti status"
      >
        <ResponsiveContainer height="100%" width="100%">
          <BarChart
            accessibilityLayer
            data={final}
            layout="vertical"
            margin={{ bottom: 4, left: 4, right: 12, top: 4 }}
          >
            <CartesianGrid horizontal={false} stroke="var(--border)" strokeDasharray="3 3" />
            <ReferenceLine stroke="var(--muted-foreground)" strokeOpacity={0.5} x={0} />
            <XAxis hide tickFormatter={formatSumbuTon} type="number" />
            <YAxis
              dataKey="provinsi"
              interval={0}
              tick={{ fill: "var(--foreground)", fontSize: 11 }}
              tickLine={false}
              type="category"
              width={140}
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
              barSize={16}
              dataKey="rice_balance_ton"
              name="Neraca Beras"
              radius={[0, 3, 3, 0]}
            >
              {final.map((p) => (
                <Cell fill={WARNA[p.status as StatusProvinsi]} key={p.kode_bps} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartContainer>
    </div>
  )
}

function GrafikProduksiKebutuhanHorizontal({
  data,
  showAll,
}: {
  data: ProvinceItem[]
  showAll: boolean
}) {
  const terurut = [...data].sort((a, b) => b.produksi_beras_ton - a.produksi_beras_ton)
  const tampil = showAll ? terurut : terurut.slice(0, 20)
  const tinggi = Math.max(360, tampil.length * 24 + 24)

  return (
    <div className="max-h-[600px] overflow-y-auto pr-1">
      <ChartContainer
        height={tinggi}
        label="Grafik produksi vs kebutuhan beras per provinsi"
      >
        <ResponsiveContainer height="100%" width="100%">
          <BarChart
            accessibilityLayer
            data={tampil}
            layout="vertical"
            margin={{ bottom: 4, left: 4, right: 12, top: 4 }}
          >
            <CartesianGrid horizontal={false} stroke="var(--border)" strokeDasharray="3 3" />
            <XAxis hide tickFormatter={formatSumbuTon} type="number" />
            <YAxis
              dataKey="provinsi"
              interval={0}
              tick={{ fill: "var(--foreground)", fontSize: 11 }}
              tickLine={false}
              type="category"
              width={140}
            />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              formatter={(nilai, nama) => [formatTon(Number(nilai ?? 0)), String(nama ?? "")]}
              labelFormatter={(label) => String(label ?? "")}
            />
            <Bar
              barSize={8}
              dataKey="produksi_beras_ton"
              fill="var(--status-surplus)"
              name="Produksi Beras"
              radius={[0, 3, 3, 0]}
            />
            <Bar
              barSize={8}
              dataKey="kebutuhan_beras_ton"
              fill="var(--status-defisit)"
              name="Estimasi Kebutuhan"
              radius={[0, 3, 3, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </ChartContainer>
    </div>
  )
}

/* ── Kontribusi Pulau (100% stacked horizontal bar) ────────── */

function GrafikPulau({ pulau }: { pulau: PulauBreakdown[] }) {
  if (pulau.length === 0) {
    return (
      <div className="flex h-28 items-center justify-center rounded-lg border border-dashed bg-muted/25 px-4 text-center text-sm text-muted-foreground">
        Belum ada data kontribusi pulau.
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

  return (
    <div className="space-y-3">
      <ChartContainer height={80} label="Kontribusi produksi beras per pulau, 100 persen bertumpuk">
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
              const tampilLabel = pct !== null && pct >= 7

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

      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
        {pulau.map((p, i) => {
          const slot = PALET_PULAU[i % PALET_PULAU.length]
          const pct = porsiPersenAngka(p.porsi_produksi)
          return (
            <span className="inline-flex items-center gap-1.5" key={`${p.pulau}-${i}`}>
              <span
                aria-hidden="true"
                className="size-2.5 rounded-xs"
                style={{ background: slot.color }}
              />
              <span className="font-medium text-foreground">{p.pulau}</span>
              <span className="text-muted-foreground tabular-nums">
                {pct !== null ? formatPersen(pct) : "—"}
              </span>
            </span>
          )
        })}
      </div>
    </div>
  )
}

/* ── Peringkat dengan Tab ──────────────────────────────────── */

function DaftarPeringkatTabs({ tahun }: { tahun?: number }) {
  const categories: ByRanking[] = ["produksi", "kebutuhan", "surplus", "defisit"]
  const tahunSuffix = tahun ? `?tahun=${tahun}` : ""

  return (
    <Tabs defaultValue="produksi">
      <TabsList className="w-full">
        {categories.map((by) => (
          <TabsTrigger className="text-xs" key={by} value={by}>
            {LABEL_RANKING[by].split(" ")[0]}
          </TabsTrigger>
        ))}
      </TabsList>
      {categories.map((by) => (
        <TabsContent key={by} value={by}>
          <PeringkatList by={by} tahun={tahun} tahunSuffix={tahunSuffix} />
        </TabsContent>
      ))}
    </Tabs>
  )
}

function PeringkatList({
  by,
  tahun,
  tahunSuffix,
}: {
  by: ByRanking
  tahun?: number
  tahunSuffix: string
}) {
  const query = useRankings(by, tahun)
  const valueTone =
    by === "surplus"
      ? "text-status-surplus-fg"
      : by === "defisit"
        ? "text-status-defisit-fg"
        : "text-foreground"
  const items = (query.data?.items ?? []).slice(0, 5)

  if (query.isLoading) return <Skeleton className="h-36 w-full" />
  if (query.error) {
    return (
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
            onClick={() => { void query.refetch() }}
            size="sm"
            type="button"
            variant="outline"
          >
            Coba lagi
          </Button>
        </AlertDescription>
      </Alert>
    )
  }

  if (items.length === 0) {
    return (
      <p className="rounded-lg border border-dashed bg-muted/25 px-3 py-6 text-center text-xs text-muted-foreground">
        Belum ada data peringkat.
      </p>
    )
  }

  return (
    <ol className="space-y-0.5">
      {items.map((item) => (
        <li className="min-w-0" key={item.kode_bps}>
          <Link
            className="flex items-baseline justify-between gap-2 rounded-lg px-2 py-2 text-sm transition-colors hover:bg-accent"
            to={`/analisis/${item.kode_bps}${tahunSuffix}`}
          >
            <span
              className="flex min-w-0 items-baseline gap-2 font-medium"
              title={item.provinsi}
            >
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
  )
}

/* ── Dashboard Page ────────────────────────────────────────── */

export function DashboardPage() {
  const { tahun } = useTahun()
  const [chartView, setChartView] = useState<NeracaView>("neraca")
  const [showAll, setShowAll] = useState(false)
  const tahunSuffix = tahun ? `?tahun=${tahun}` : ""
  const summary = useSummary(tahun)
  const provinces = useProvinces(tahun)

  const animProduksi = useCountUp(summary.data?.produksi_beras_ton ?? 0)
  const animKebutuhan = useCountUp(summary.data?.kebutuhan_beras_ton ?? 0)
  const animBalance = useCountUp(summary.data?.rice_balance_ton ?? 0)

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
        <div className="mx-auto w-full max-w-7xl space-y-8 px-4 py-6 sm:px-6">
          <Skeleton className="h-8 w-72" />
          <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton className="h-24 w-full rounded-xl" key={i} />
            ))}
          </div>
          <Skeleton className="h-80 w-full rounded-xl" />
          <div className="grid gap-4 lg:grid-cols-2">
            <Skeleton className="h-56 w-full rounded-xl" />
            <Skeleton className="h-56 w-full rounded-xl" />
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

      <div className="mx-auto w-full max-w-7xl space-y-8 px-4 py-6 sm:px-6 lg:space-y-10">
        {/* 1. Header: judul + satu CTA */}
        <header className="rg-enter flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 space-y-1">
            <h1 className="font-display text-2xl leading-[1.2] font-bold tracking-[-0.02em] sm:text-[1.75rem]">
              Dashboard Ketahanan Beras Nasional
            </h1>
            <p className="text-sm text-muted-foreground tabular-nums">
              Gambaran nasional produksi dan kebutuhan beras {jumlahTeks} provinsi, data{" "}
              {data.tahun}.
            </p>
          </div>
          <Button asChild size="sm">
            <Link to={`/peta${tahunSuffix}`}>
              <MapIcon aria-hidden="true" className="size-3.5" />
              Buka Peta Beras
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </Link>
          </Button>
        </header>

        {/* 2. KPI (4 kartu, satu baris) — angka ringkas, nowrap */}
        <section
          aria-label="KPI nasional"
          className="rg-enter rg-delay-1 grid gap-4 grid-cols-2 lg:grid-cols-4"
        >
          <KartuKpi
            delta={delta?.produksi_persen}
            icon={Wheat}
            judul="Produksi Beras"
            keterangan={`Total ${jumlahTeks} provinsi · BPS`}
            nilai={formatRingkasTon(animProduksi)}
            nilaiPenuh={formatTon(data.produksi_beras_ton)}
          />
          <KartuKpi
            delta={delta?.kebutuhan_persen}
            icon={Users}
            judul="Kebutuhan Beras"
            keterangan="Penduduk × konsumsi per kapita"
            nilai={formatRingkasTon(animKebutuhan)}
            nilaiPenuh={formatTon(data.kebutuhan_beras_ton)}
          />
          <KartuKpi
            delta={delta?.balance_persen}
            highlight
            icon={Scale}
            judul="Neraca Beras"
            keterangan={`Rasio swasembada ${formatAngka(data.rasio_swasembada, 4)}`}
            nilai={`${balanceSign}${formatRingkasTon(animBalance)}`}
            nilaiPenuh={`${balanceSign}${formatTon(data.rice_balance_ton)}`}
            valueClassName={
              data.rice_balance_ton >= 0 ? "text-status-surplus-fg" : "text-status-defisit-fg"
            }
          />
          <Card
            className="group min-w-0 gap-2 shadow-none transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm"
            density="compact"
          >
            <CardHeader className="min-w-0">
              <CardDescription className="flex items-center justify-between gap-2 text-xs font-medium">
                <span>Sebaran Status</span>
                <Layers
                  aria-hidden="true"
                  className="size-4 shrink-0 text-primary transition-transform duration-200 group-hover:scale-110"
                />
              </CardDescription>
            </CardHeader>
            <CardContent className="flex min-w-0 flex-col gap-3">
              <div className="flex flex-wrap gap-2">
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
              </div>
              {totalProvinsi > 0 ? (
                <div
                  aria-hidden="true"
                  className="flex h-2 w-full overflow-hidden rounded-full bg-muted"
                >
                  <div
                    className="h-full bg-(--status-surplus) transition-[width] duration-700 ease-out"
                    style={{ width: `${(data.jumlah_status.surplus / totalProvinsi) * 100}%` }}
                  />
                  <div
                    className="h-full bg-(--status-balanced) transition-[width] duration-700 ease-out"
                    style={{ width: `${(data.jumlah_status.balanced / totalProvinsi) * 100}%` }}
                  />
                  <div
                    className="h-full bg-(--status-defisit) transition-[width] duration-700 ease-out"
                    style={{ width: `${(data.jumlah_status.defisit / totalProvinsi) * 100}%` }}
                  />
                </div>
              ) : null}
            </CardContent>
          </Card>
        </section>

        {/* 3. Grafik utama: Neraca per Provinsi (tab Neraca / Produksi vs Kebutuhan) */}
        <section aria-label="Grafik utama" className="rg-enter rg-delay-2">
          <Card className="min-w-0 gap-3 py-5 shadow-none">
            <CardHeader className="px-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <CardTitle className="flex items-center gap-2 font-display text-base font-bold">
                    <BarChart3 aria-hidden="true" className="size-4 shrink-0 text-primary" />
                    <span>
                      {chartView === "neraca"
                        ? "Neraca per Provinsi"
                        : "Produksi vs Kebutuhan per Provinsi"}
                    </span>
                  </CardTitle>
                  <CardDescription className="tabular-nums">
                    {showAll
                      ? `Seluruh ${formatAngka(items.length)} provinsi`
                      : chartView === "neraca"
                        ? "10 surplus tertinggi dan 10 defisit terbesar"
                        : `20 provinsi teratas`}
                    . Warna mengikuti status.
                  </CardDescription>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Tabs
                    onValueChange={(v) => {
                      setChartView(v as NeracaView)
                      setShowAll(false)
                    }}
                    value={chartView}
                  >
                    <TabsList>
                      <TabsTrigger className="text-xs" value="neraca">
                        Neraca
                      </TabsTrigger>
                      <TabsTrigger className="text-xs" value="produksi-kebutuhan">
                        Produksi vs Kebutuhan
                      </TabsTrigger>
                    </TabsList>
                  </Tabs>
                </div>
              </div>
            </CardHeader>
            <CardContent className="px-5">
              <GrafikNeracaUtama data={items} showAll={showAll} view={chartView} />
              {!showAll ? (
                <div className="mt-3 text-center">
                  <Button
                    className="gap-1 text-xs"
                    onClick={() => setShowAll(true)}
                    size="sm"
                    type="button"
                    variant="ghost"
                  >
                    Lihat semua {formatAngka(items.length)} provinsi
                    <ArrowRight aria-hidden="true" className="size-3" />
                  </Button>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </section>

        {/* 4. Dua kartu berdampingan: Kontribusi Pulau + Peringkat Tab */}
        <section
          aria-label="Kontribusi pulau dan peringkat"
          className="rg-enter rg-delay-3 grid gap-4 lg:grid-cols-2"
        >
          <Card className="min-w-0 gap-3 py-5 shadow-none">
            <CardHeader className="px-5">
              <CardTitle className="flex items-center gap-2 font-display text-base font-bold">
                <Globe2 aria-hidden="true" className="size-4 shrink-0 text-primary" />
                <span>Kontribusi Produksi per Pulau</span>
              </CardTitle>
              <CardDescription>
                Porsi produksi beras nasional pada klaster pulau (100%).
              </CardDescription>
            </CardHeader>
            <CardContent className="px-5">
              <GrafikPulau pulau={data.pulau_breakdown} />
            </CardContent>
          </Card>

          <Card className="min-w-0 gap-3 py-5 shadow-none">
            <CardHeader className="flex flex-row items-center justify-between px-5">
              <CardTitle className="flex items-center gap-2 font-display text-base font-bold">
                <Award aria-hidden="true" className="size-4 shrink-0 text-primary" />
                <span>Peringkat Teratas</span>
              </CardTitle>
              <Link
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline tabular-nums"
                to={`/analisis?tab=ranking${tahun ? `&tahun=${tahun}` : ""}`}
              >
                Lihat seluruh {jumlahTeks}
                <ArrowRight aria-hidden="true" className="size-3" />
              </Link>
            </CardHeader>
            <CardContent className="px-5">
              <DaftarPeringkatTabs tahun={tahun} />
            </CardContent>
          </Card>
        </section>
      </div>
    </>
  )
}
