import { useCallback, useEffect, useMemo, useState } from "react"
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table"
import {
  AlertCircle,
  ArrowDown,
  ArrowDownRight,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  ArrowUpRight,
  Minus,
  RotateCcw,
  Scale,
  Search,
  X,
} from "lucide-react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"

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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CitizenOverviewCard } from "@/features/analysis/CitizenOverviewCard"
import { HetPriceCheckerCard } from "@/features/analysis/HetPriceCheckerCard"
import {
  useAllProvinceOptions,
  useAnalysisProvinces,
  useAnalysisRankings,
  useHetProvinces,
  useProvinceDetail,
  usePulauOptions,
  type AnalysisRankingBy,
  type AnalysisSortField,
  type SortOrder,
} from "@/features/analysis/analysisData"
import { TablePager, usePaginasi } from "@/components/ui/table-pager"
import { useTahun } from "@/hooks/useTahun"
import { formatAngka, formatJiwa, formatPersen, formatTon } from "@/lib/format"
import { SEMUA_STATUS, tampilanStatus, type StatusProvinsi } from "@/lib/status"
import type { ProvinceItem } from "@/lib/tipe-api"
import { cn } from "@/lib/utils"

const VALID_SORT = new Set<AnalysisSortField>([
  "provinsi",
  "penduduk",
  "produksi",
  "kebutuhan",
  "balance",
  "rasio",
  "peringkat",
])

const RANKING_OPTIONS: Array<{ id: AnalysisRankingBy; label: string }> = [
  { id: "produksi", label: "Produksi Tertinggi" },
  { id: "kebutuhan", label: "Kebutuhan Terbesar" },
  { id: "balance", label: "Neraca Beras Tertinggi" },
]

function parseSort(raw: string | null): AnalysisSortField {
  if (raw && VALID_SORT.has(raw as AnalysisSortField)) return raw as AnalysisSortField
  return "peringkat"
}

function parseOrder(raw: string | null, sort: AnalysisSortField): SortOrder {
  if (raw === "asc" || raw === "desc") return raw
  return sort === "provinsi" ? "asc" : "desc"
}

function parseStatus(raw: string | null): StatusProvinsi | "" {
  if (raw === "surplus" || raw === "balanced" || raw === "defisit") return raw
  return ""
}

function parseRankingBy(raw: string | null): AnalysisRankingBy {
  if (raw === "kebutuhan" || raw === "balance") return raw
  return "produksi"
}

function StatusIcon({ status }: { status: string }) {
  if (status === "surplus") return <ArrowUpRight aria-hidden="true" className="size-3" />
  if (status === "balanced") return <Minus aria-hidden="true" className="size-3" />
  return <ArrowDownRight aria-hidden="true" className="size-3" />
}

function SortButton({
  label,
  field,
  activeSort,
  activeOrder,
  onToggle,
  alignRight = false,
}: {
  label: string
  field: AnalysisSortField
  activeSort: AnalysisSortField
  activeOrder: SortOrder
  onToggle: (field: AnalysisSortField) => void
  alignRight?: boolean
}) {
  const isActive = activeSort === field
  return (
    <button
      className={cn(
        "inline-flex items-center gap-1 font-medium transition-colors hover:text-foreground",
        alignRight && "ml-auto flex-row-reverse",
        isActive ? "text-foreground" : "text-muted-foreground",
      )}
      onClick={() => onToggle(field)}
      type="button"
    >
      <span>{label}</span>
      {isActive ? (
        activeOrder === "asc" ? (
          <ArrowUp aria-hidden="true" className="size-3.5 text-primary" />
        ) : (
          <ArrowDown aria-hidden="true" className="size-3.5 text-primary" />
        )
      ) : (
        <ArrowUpDown aria-hidden="true" className="size-3 opacity-50" />
      )}
    </button>
  )
}

const columnHelper = createColumnHelper<ProvinceItem>()

export function AnalisisListView() {
  const navigate = useNavigate()
  const { tahun } = useTahun()
  const [searchParams, setSearchParams] = useSearchParams()

  const statusFilter = parseStatus(searchParams.get("status"))
  const pulauFilter = searchParams.get("pulau") ?? ""
  const sortField = parseSort(searchParams.get("sort"))
  const sortOrder = parseOrder(searchParams.get("order"), sortField)
  const qParam = searchParams.get("q") ?? ""
  const activeTab = searchParams.get("tab") === "ranking" ? "ranking" : "tabel"
  const rankingBy = parseRankingBy(searchParams.get("by"))
  const wargaKode = searchParams.get("warga") ?? ""

  const [searchInput, setSearchInput] = useState(qParam)

  useEffect(() => {
    setSearchInput(qParam)
  }, [qParam])

  const updateParams = useCallback(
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

  // Debounce 300 ms untuk pencarian nama / kode BPS
  useEffect(() => {
    const trimmed = searchInput.trim()
    if (trimmed === qParam) return
    const timer = window.setTimeout(() => {
      updateParams({ q: trimmed || null })
    }, 300)
    return () => window.clearTimeout(timer)
  }, [searchInput, qParam, updateParams])

  const pulauList = usePulauOptions(tahun)
  const allProvincesQuery = useAllProvinceOptions(tahun)
  const hetQuery = useHetProvinces()
  const wargaDetailQuery = useProvinceDetail(wargaKode, tahun)
  const provincesQuery = useAnalysisProvinces({
    tahun,
    status: statusFilter,
    pulau: pulauFilter,
    q: qParam,
    sort: sortField,
    order: sortOrder,
  })
  const rankingsQuery = useAnalysisRankings(rankingBy, tahun, 100)

  const tahunSuffix = tahun ? `?tahun=${tahun}` : ""
  const items = useMemo(() => provincesQuery.data?.items ?? [], [provincesQuery.data])
  const rankingItems = useMemo(() => rankingsQuery.data?.items ?? [], [rankingsQuery.data])

  const tabelPager = usePaginasi(
    items,
    `${statusFilter}|${pulauFilter}|${qParam}|${sortField}|${sortOrder}`,
  )
  const rankingPager = usePaginasi(rankingItems, rankingBy)
  const tabelOffset = tabelPager.offset

  const handleSortToggle = useCallback(
    (field: AnalysisSortField) => {
      if (sortField === field) {
        updateParams({ sort: field, order: sortOrder === "asc" ? "desc" : "asc" })
      } else {
        const defaultOrder: SortOrder = field === "provinsi" ? "asc" : "desc"
        updateParams({ sort: field === "peringkat" ? null : field, order: defaultOrder })
      }
    },
    [sortField, sortOrder, updateParams],
  )

  const columns = useMemo(
    () => [
      columnHelper.display({
        id: "no",
        header: "Peringkat",
        cell: (info) => (
          <span className="text-xs font-medium text-muted-foreground tabular-nums">
            {tabelOffset + info.row.index + 1}
          </span>
        ),
      }),
      columnHelper.accessor("provinsi", {
        header: () => (
          <SortButton
            activeOrder={sortOrder}
            activeSort={sortField}
            field="provinsi"
            label="Provinsi"
            onToggle={handleSortToggle}
          />
        ),
        cell: (info) => {
          const row = info.row.original
          return (
            <Link
              className="group inline-flex min-w-0 max-w-[140px] flex-col hover:underline sm:max-w-[240px]"
              onClick={(e) => e.stopPropagation()}
              title={row.provinsi}
              to={`/analisis/${row.kode_bps}${tahunSuffix}`}
            >
              <span className="line-clamp-2 min-w-0 whitespace-normal break-words font-semibold text-foreground group-hover:text-primary">
                {row.provinsi}
              </span>
              <span className="font-mono text-[11px] text-muted-foreground">
                BPS {row.kode_bps}
              </span>
            </Link>
          )
        },
      }),
      columnHelper.accessor("pulau", {
        header: "Pulau",
        cell: (info) => (
          <span
            className="block max-w-[120px] truncate text-xs text-muted-foreground"
            title={info.getValue()}
          >
            {info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor("penduduk_jiwa", {
        header: () => (
          <div className="text-right">
            <SortButton
              activeOrder={sortOrder}
              activeSort={sortField}
              alignRight
              field="penduduk"
              label="Penduduk"
              onToggle={handleSortToggle}
            />
          </div>
        ),
        cell: (info) => (
          <div className="text-right text-xs tabular-nums">{formatJiwa(info.getValue())}</div>
        ),
      }),
      columnHelper.accessor("konsumsi_kg_kapita_tahun", {
        header: () => <div className="text-right text-muted-foreground">Konsumsi/kapita</div>,
        cell: (info) => (
          <div className="text-right text-xs tabular-nums">
            {formatAngka(info.getValue(), 1)} kg/thn
          </div>
        ),
      }),
      columnHelper.accessor("produksi_beras_ton", {
        header: () => (
          <div className="text-right">
            <SortButton
              activeOrder={sortOrder}
              activeSort={sortField}
              alignRight
              field="produksi"
              label="Produksi"
              onToggle={handleSortToggle}
            />
          </div>
        ),
        cell: (info) => (
          <div className="text-right font-medium tabular-nums">
            {formatTon(info.getValue())}
          </div>
        ),
      }),
      columnHelper.accessor("kebutuhan_beras_ton", {
        header: () => (
          <div className="text-right">
            <SortButton
              activeOrder={sortOrder}
              activeSort={sortField}
              alignRight
              field="kebutuhan"
              label="Kebutuhan"
              onToggle={handleSortToggle}
            />
          </div>
        ),
        cell: (info) => (
          <div className="text-right tabular-nums">{formatTon(info.getValue())}</div>
        ),
      }),
      columnHelper.accessor("rice_balance_ton", {
        header: () => (
          <div className="text-right">
            <SortButton
              activeOrder={sortOrder}
              activeSort={sortField}
              alignRight
              field="balance"
              label="Neraca Beras"
              onToggle={handleSortToggle}
            />
          </div>
        ),
        cell: (info) => {
          const val = info.getValue()
          if (!Number.isFinite(val)) {
            return <div className="text-right text-muted-foreground tabular-nums">—</div>
          }
          const sign = val > 0 ? "+" : ""
          return (
            <div
              className={cn(
                "text-right font-semibold tabular-nums",
                val >= 0 ? "text-status-surplus-fg" : "text-status-defisit-fg",
              )}
            >
              {sign}
              {formatTon(val)}
            </div>
          )
        },
      }),
      columnHelper.accessor("rasio_swasembada", {
        header: () => (
          <div className="text-right">
            <SortButton
              activeOrder={sortOrder}
              activeSort={sortField}
              alignRight
              field="peringkat"
              label="Rasio Swasembada"
              onToggle={handleSortToggle}
            />
          </div>
        ),
        cell: (info) => {
          const rasio = info.getValue()
          const rowStatus = info.row.original.status
          const rasioValid = typeof rasio === "number" && Number.isFinite(rasio)
          const pctWidth = rasioValid ? Math.max(2, Math.min(100, (rasio / 2) * 100)) : 0
          const barColor =
            rowStatus === "surplus"
              ? "bg-status-surplus"
              : rowStatus === "balanced"
                ? "bg-status-balanced"
                : "bg-status-defisit"
          return (
            <div className="ml-auto flex w-28 flex-col items-end gap-1">
              <span className="text-xs font-medium tabular-nums">
                {rasioValid ? formatPersen(rasio * 100, 1) : "—"}
              </span>
              <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted">
                <div
                  className={cn("h-full rounded-full", barColor)}
                  style={{ width: `${pctWidth}%` }}
                />
              </div>
            </div>
          )
        },
      }),
      columnHelper.accessor("status", {
        header: "Status",
        cell: (info) => {
          const st = info.getValue()
          const infoStatus = tampilanStatus(st)
          return (
            <Badge className={cn("gap-1", infoStatus.kelas)} variant="outline">
              <StatusIcon status={st} />
              {infoStatus.label}
            </Badge>
          )
        },
      }),
    ],
    [sortField, sortOrder, handleSortToggle, tahunSuffix, tabelOffset],
  )

  const table = useReactTable({
    data: tabelPager.pageItems,
    columns,
    getCoreRowModel: getCoreRowModel(),
  })

  const hasFilters = Boolean(statusFilter || pulauFilter || qParam)
  const activeYear = provincesQuery.data?.tahun ?? tahun ?? 2025

  const maxAbsRanking = rankingItems.reduce(
    (acc, item) => (Number.isFinite(item.nilai) ? Math.max(acc, Math.abs(item.nilai)) : acc),
    0,
  )
  const jumlahProv =
    rankingsQuery.data?.items.length || (!hasFilters ? provincesQuery.data?.total : undefined) || 0
  const labelJumlah = jumlahProv > 0 ? `${jumlahProv} Provinsi` : "Provinsi"
  const labelSemua = jumlahProv > 0 ? `seluruh ${jumlahProv} provinsi` : "seluruh provinsi"

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h1 className="font-display text-2xl leading-[1.2] font-bold tracking-[-0.02em] sm:text-[1.75rem]">
            Analisis Wilayah {labelJumlah}
          </h1>
          <p className="text-sm text-muted-foreground">
            Perbandingan produksi, konsumsi, estimasi kebutuhan, dan neraca beras {labelSemua} tahun{" "}
            {activeYear}. Klik baris provinsi untuk melihat pembuktian rumus terisi.
          </p>
        </div>
        {provincesQuery.data ? (
          <Badge className="w-fit rounded-full text-xs tabular-nums" variant="secondary">
            {provincesQuery.data.total} provinsi &middot; v{provincesQuery.data.version.version_no}
          </Badge>
        ) : null}
      </header>

      {/* Mode Warga: Pemilih Cepat Provinsi -> Kartu B + Kotak Cek Harga Wajar A */}
      <section aria-label="Mode warga dan cek harga wajar HET">
        <Card className="gap-4 py-5 shadow-none">
          <CardHeader className="gap-3">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0 space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                  <Scale aria-hidden="true" className="size-3.5 shrink-0" />
                  <span>Panduan Warga &amp; Cek Harga Wajar</span>
                </div>
                <CardTitle className="font-display text-lg font-bold">
                  Cek Kondisi Beras &amp; Harga HET Provinsimu
                </CardTitle>
                <CardDescription>
                  Pilih provinsi untuk melihat ringkasan pasokan dalam bahasa sederhana dan
                  membandingkan harga beras dengan HET zonanya (Kepbadan No. 299 Tahun 2025).
                </CardDescription>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <label className="min-w-0 flex-1 sm:w-72">
                  <span className="sr-only">Pilih provinsi untuk panduan warga</span>
                  <select
                    aria-label="Pilih provinsi untuk panduan warga"
                    className="h-9 w-full rounded-lg border bg-background px-3 text-xs font-medium text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                    onChange={(e) => updateParams({ warga: e.target.value || null })}
                    value={wargaKode}
                  >
                    <option value="">Pilih provinsimu (38 provinsi)...</option>
                    {(allProvincesQuery.data?.items ?? []).map((p) => (
                      <option key={p.kode_bps} value={p.kode_bps}>
                        {p.provinsi} ({p.pulau})
                      </option>
                    ))}
                  </select>
                </label>

                {wargaKode ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <Button asChild size="sm" variant="outline">
                      <Link to={`/analisis/${wargaKode}${tahunSuffix}`}>
                        Analisis Lengkap
                        <ArrowRight aria-hidden="true" className="size-3.5" />
                      </Link>
                    </Button>
                    <Button
                      onClick={() => updateParams({ warga: null })}
                      size="sm"
                      type="button"
                      variant="ghost"
                    >
                      Tutup
                    </Button>
                  </div>
                ) : null}
              </div>
            </div>
          </CardHeader>

          {wargaKode ? (
            <CardContent className="border-t pt-4">
              {wargaDetailQuery.isLoading ? (
                <div className="grid gap-4 lg:grid-cols-2">
                  <Skeleton className="h-64 w-full rounded-xl" />
                  <Skeleton className="h-64 w-full rounded-xl" />
                </div>
              ) : wargaDetailQuery.error ? (
                <Alert variant="destructive">
                  <AlertCircle aria-hidden="true" />
                  <AlertTitle>Gagal memuat ringkasan warga</AlertTitle>
                  <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      {wargaDetailQuery.error instanceof Error
                        ? wargaDetailQuery.error.message
                        : "Terjadi kesalahan saat mengambil data provinsi."}
                    </span>
                    <Button
                      onClick={() => void wargaDetailQuery.refetch()}
                      size="sm"
                      type="button"
                      variant="outline"
                    >
                      Coba lagi
                    </Button>
                  </AlertDescription>
                </Alert>
              ) : wargaDetailQuery.data ? (
                <div className="grid gap-4 lg:grid-cols-2">
                  <CitizenOverviewCard
                    detail={wargaDetailQuery.data}
                    showDetailLink
                    tahunSuffix={tahunSuffix}
                  />
                  <HetPriceCheckerCard
                    hetInfo={hetQuery.byCode.get(wargaDetailQuery.data.kode_bps)}
                    kodeBps={wargaDetailQuery.data.kode_bps}
                    provinsiNama={wargaDetailQuery.data.provinsi}
                    sumber={hetQuery.data?.sumber}
                  />
                </div>
              ) : null}
            </CardContent>
          ) : null}
        </Card>
      </section>

      <Tabs
        className="gap-4"
        onValueChange={(val) => updateParams({ tab: val === "tabel" ? null : val })}
        value={activeTab}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <TabsList className="h-auto flex-wrap rounded-full bg-secondary p-1">
            <TabsTrigger
              className="rounded-full px-4 text-xs font-medium data-[state=active]:bg-accent-lime data-[state=active]:font-semibold data-[state=active]:text-accent-lime-foreground data-[state=active]:shadow-none"
              value="tabel"
            >
              Tabel {labelJumlah}
            </TabsTrigger>
            <TabsTrigger
              className="rounded-full px-4 text-xs font-medium data-[state=active]:bg-accent-lime data-[state=active]:font-semibold data-[state=active]:text-accent-lime-foreground data-[state=active]:shadow-none"
              value="ranking"
            >
              Peringkat Wilayah
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent className="space-y-4" value="tabel">
          {/* Bilah Filter */}
          <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-4 text-xs">
            <div className="relative w-full sm:w-72">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                aria-label="Cari nama provinsi atau kode BPS"
                className="h-9 pr-9 pl-9 text-xs"
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Cari nama atau kode BPS (mis: 31)..."
                type="text"
                value={searchInput}
              />
              {searchInput ? (
                <Button
                  aria-label="Hapus pencarian"
                  className="absolute top-1/2 right-1 -translate-y-1/2 rounded-full"
                  onClick={() => {
                    setSearchInput("")
                    updateParams({ q: null })
                  }}
                  size="icon-sm"
                  type="button"
                  variant="ghost"
                >
                  <X aria-hidden="true" className="size-3.5" />
                </Button>
              ) : null}
            </div>

            <label className="flex min-w-0 max-w-full items-center gap-2">
              <span className="text-muted-foreground">Status:</span>
              <select
                aria-label="Filter status"
                className="h-9 min-w-0 max-w-full rounded-lg border bg-background px-3 text-xs font-medium text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                onChange={(e) => updateParams({ status: e.target.value || null })}
                value={statusFilter}
              >
                <option value="">Semua status</option>
                {SEMUA_STATUS.map((st) => (
                  <option key={st} value={st}>
                    {tampilanStatus(st).label}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex min-w-0 max-w-full items-center gap-2">
              <span className="text-muted-foreground">Pulau:</span>
              <select
                aria-label="Filter pulau"
                className="h-9 min-w-0 max-w-full rounded-lg border bg-background px-3 text-xs font-medium text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                onChange={(e) => updateParams({ pulau: e.target.value || null })}
                value={pulauFilter}
              >
                <option value="">Semua pulau</option>
                {pulauList.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>

            {hasFilters ? (
              <Button
                className="h-9 gap-1.5 rounded-lg text-xs"
                onClick={() => {
                  setSearchInput("")
                  updateParams({ status: null, pulau: null, q: null })
                }}
                size="sm"
                type="button"
                variant="ghost"
              >
                <RotateCcw aria-hidden="true" className="size-3.5" />
                Reset filter
              </Button>
            ) : null}
          </div>

          {provincesQuery.error ? (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertTitle>Gagal memuat data provinsi</AlertTitle>
              <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  {provincesQuery.error instanceof Error
                    ? provincesQuery.error.message
                    : "Terjadi kesalahan saat menghubungi API."}
                </span>
                <Button
                  onClick={() => void provincesQuery.refetch()}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  Coba lagi
                </Button>
              </AlertDescription>
            </Alert>
          ) : provincesQuery.isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-10 w-full rounded-xl" />
              <Skeleton className="h-72 w-full rounded-xl" />
            </div>
          ) : items.length === 0 ? (
            <Card className="shadow-none">
              <CardHeader>
                <CardTitle className="font-display text-base">
                  Tidak ada provinsi yang cocok
                </CardTitle>
                <CardDescription>
                  Ubah kata kunci pencarian atau reset filter untuk melihat {labelSemua}.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  onClick={() => {
                    setSearchInput("")
                    updateParams({ status: null, pulau: null, q: null })
                  }}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  Tampilkan semua provinsi
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="isolate z-0 overflow-hidden rounded-xl border bg-card">
              <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/50">
                  {table.getHeaderGroups().map((hg) => (
                    <TableRow key={hg.id}>
                      {hg.headers.map((header) => (
                        <TableHead
                          className={cn(
                            "first:pl-4 last:pr-4 sm:first:pl-5 sm:last:pr-5",
                            header.id === "provinsi" &&
                              "sticky left-0 z-10 bg-muted/95 backdrop-blur-xs lg:static lg:bg-transparent",
                          )}
                          key={header.id}
                        >
                          {header.isPlaceholder
                            ? null
                            : flexRender(header.column.columnDef.header, header.getContext())}
                        </TableHead>
                      ))}
                    </TableRow>
                  ))}
                </TableHeader>
                <TableBody>
                  {table.getRowModel().rows.map((row) => (
                    <TableRow
                      className="cursor-pointer transition-colors hover:bg-accent/45"
                      key={row.id}
                      onClick={() => navigate(`/analisis/${row.original.kode_bps}${tahunSuffix}`)}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <TableCell
                          className={cn(
                            "first:pl-4 last:pr-4 sm:first:pl-5 sm:last:pr-5",
                            cell.column.id === "provinsi" &&
                              "sticky left-0 z-10 max-w-[140px] whitespace-normal bg-card/95 backdrop-blur-xs sm:max-w-none lg:static lg:bg-transparent",
                          )}
                          key={cell.id}
                        >
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              </div>
              <TablePager
                {...tabelPager}
                className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3 text-xs text-muted-foreground sm:px-5"
                onPageChange={tabelPager.setPage}
              />
            </div>
          )}
        </TabsContent>

        <TabsContent className="space-y-4" value="ranking">
          <Card className="gap-4 py-5 shadow-none">
            <CardHeader>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="font-display text-base font-bold">
                    Peringkat {labelJumlah}
                  </CardTitle>
                  <CardDescription>
                    Urutan seluruh provinsi berdasarkan indikator yang dipilih.
                  </CardDescription>
                </div>
                <div
                  aria-label="Pilih indikator peringkat"
                  className="flex flex-wrap gap-1.5"
                  role="group"
                >
                  {RANKING_OPTIONS.map((opt) => {
                    const active = rankingBy === opt.id
                    return (
                      <Button
                        className={cn(
                          "rounded-full text-xs",
                          active &&
                            "border-transparent bg-accent-lime font-semibold text-accent-lime-foreground hover:bg-accent-lime hover:brightness-95",
                        )}
                        key={opt.id}
                        onClick={() => updateParams({ by: opt.id === "produksi" ? null : opt.id })}
                        size="sm"
                        type="button"
                        variant={active ? "default" : "outline"}
                      >
                        {opt.label}
                      </Button>
                    )
                  })}
                </div>
              </div>
            </CardHeader>

            <CardContent>
              {rankingsQuery.error ? (
                <Alert variant="destructive">
                  <AlertCircle aria-hidden="true" />
                  <AlertTitle>Gagal memuat peringkat</AlertTitle>
                  <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      {rankingsQuery.error instanceof Error
                        ? rankingsQuery.error.message
                        : "Terjadi kesalahan saat mengambil peringkat."}
                    </span>
                    <Button
                      onClick={() => void rankingsQuery.refetch()}
                      size="sm"
                      type="button"
                      variant="outline"
                    >
                      Coba lagi
                    </Button>
                  </AlertDescription>
                </Alert>
              ) : rankingsQuery.isLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-9 w-full" />
                  <Skeleton className="h-9 w-full" />
                  <Skeleton className="h-9 w-full" />
                  <Skeleton className="h-9 w-full" />
                </div>
              ) : rankingItems.length === 0 ? (
                <div className="rounded-xl bg-muted/45 p-4 text-sm text-muted-foreground">
                  Belum ada data peringkat untuk tahun ini.
                </div>
              ) : (
                <div className="divide-y">
                  {rankingPager.pageItems.map((item) => {
                    const nilaiValid = Number.isFinite(item.nilai)
                    const widthPct =
                      nilaiValid && maxAbsRanking > 0
                        ? Math.max(2, Math.min(100, Math.round((Math.abs(item.nilai) / maxAbsRanking) * 100)))
                        : 0
                    const isNegative = nilaiValid && item.nilai < 0
                    const sign = rankingBy === "balance" && nilaiValid && item.nilai > 0 ? "+" : ""

                    return (
                      <Link
                        className="flex flex-col gap-1.5 py-2.5 transition-colors hover:bg-accent/45 sm:flex-row sm:items-center sm:gap-4 sm:px-2"
                        key={item.kode_bps}
                        to={`/analisis/${item.kode_bps}${tahunSuffix}`}
                      >
                        <div className="flex min-w-0 shrink-0 items-center gap-3 sm:w-64">
                          <span className="inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-secondary px-1.5 text-xs font-semibold tabular-nums">
                            {item.peringkat}
                          </span>
                          <span className="truncate font-medium text-foreground" title={item.provinsi}>
                            {item.provinsi}
                          </span>
                        </div>

                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <div className="h-2.5 min-w-8 flex-1 overflow-hidden rounded-full bg-muted">
                            <div
                              className={cn(
                                "h-full rounded-full transition-all",
                                isNegative ? "bg-status-defisit" : "bg-status-surplus",
                              )}
                              style={{ width: `${widthPct}%` }}
                            />
                          </div>
                          <span
                            className={cn(
                              "min-w-0 max-w-[55%] break-words text-right text-xs font-semibold tabular-nums sm:min-w-[7rem]",
                              rankingBy === "balance" &&
                                nilaiValid &&
                                (isNegative ? "text-status-defisit-fg" : "text-status-surplus-fg"),
                            )}
                          >
                            {nilaiValid ? (
                              <>
                                {sign}
                                {formatTon(item.nilai)}
                              </>
                            ) : (
                              "—"
                            )}
                          </span>
                        </div>
                      </Link>
                    )
                  })}
                  <TablePager
                    {...rankingPager}
                    className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs text-muted-foreground"
                    onPageChange={rankingPager.setPage}
                  />
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
