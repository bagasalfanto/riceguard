import { useEffect, useMemo, useState, type ReactNode } from "react"
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Database,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Info,
  Loader2,
  Scale,
  ShieldCheck,
  UserCheck,
  X,
  XCircle,
} from "lucide-react"
import { Link, useLocation } from "react-router-dom"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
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
  describeDownloadError,
  downloadExportFile,
  formatTanggalId,
  formatTanggalWaktuId,
  formatValidationDetail,
  getOverallValidationStatus,
  getValidationVersionNo,
  RAW_SOURCE_LABELS,
  useDataSources,
  useMetaYears,
  useTransparencyContent,
  useValidationReport,
  type DownloadErrorInfo,
  type ValidationRuleStatus,
} from "@/features/data/dataTransparencyData"
import { useTahun } from "@/hooks/useTahun"
import { ApiError } from "@/lib/api"
import { formatAngka } from "@/lib/format"
import { SEMUA_STATUS, tampilanStatus } from "@/lib/status"
import type { ContentItem } from "@/lib/tipe-api"
import { cn } from "@/lib/utils"

const SECTION_LINKS = [
  { id: "versi", label: "Info Versi" },
  { id: "validasi", label: "Validasi Data" },
  { id: "unduhan", label: "Pusat Unduhan" },
  { id: "sumber", label: "Sumber Data" },
  { id: "metodologi", label: "Metodologi" },
  { id: "batasan", label: "Batasan Klaim" },
] as const

type SectionId = (typeof SECTION_LINKS)[number]["id"]

const VALIDATION_STYLE: Record<
  ValidationRuleStatus,
  { badgeClass: string; rowClass: string; ruleLabel: string; overallLabel: string }
> = {
  lulus: {
    badgeClass: "border-status-surplus/35 bg-status-surplus/12 text-status-surplus-fg",
    rowClass: "",
    ruleLabel: "Lulus",
    overallLabel: "Lulus Validasi",
  },
  peringatan: {
    badgeClass: "border-status-balanced/40 bg-status-balanced/15 text-status-balanced-fg",
    rowClass: "bg-status-balanced/[0.04]",
    ruleLabel: "Peringatan",
    overallLabel: "Perlu Perhatian",
  },
  gagal: {
    badgeClass: "border-destructive/40 bg-destructive/10 text-destructive",
    rowClass: "bg-destructive/[0.04]",
    ruleLabel: "Gagal",
    overallLabel: "Gagal",
  },
}

const FORMULA_CARDS = [
  {
    step: "Estimasi Kebutuhan Beras",
    title: "Penduduk × Konsumsi / 1.000",
    formula: "kebutuhan (ton) = (penduduk_jiwa × konsumsi_kg_kapita_tahun) / 1000",
  },
  {
    step: "Neraca Beras",
    title: "Produksi Beras − Kebutuhan Beras",
    formula: "rice_balance_ton = produksi_beras_ton − kebutuhan_beras_ton",
  },
  {
    step: "Rasio Swasembada",
    title: "Produksi Beras / Kebutuhan Beras",
    formula: "rasio = produksi_beras_ton / kebutuhan_beras_ton",
  },
] as const

const MATCHING_STEPS = [
  "Urutkan seluruh provinsi berstatus defisit dari kekurangan terbesar ke terkecil.",
  "Untuk setiap provinsi penerima, urutkan kandidat provinsi surplus berdasarkan jarak garis lurus terdekat (rumus Haversine antar-titik pusat provinsi).",
  "Alokasikan sebesar min(sisa defisit penerima, sisa surplus pemasok) hingga defisit atau surplus kandidat habis.",
  "Provinsi berstatus Seimbang (rasio swasembada 0,90–1,00) tidak menjadi pemasok maupun penerima.",
]

function SectionRetryAlert({
  title,
  error,
  fallback,
  onRetry,
}: {
  title: string
  error: unknown
  fallback: string
  onRetry: () => void
}) {
  return (
    <Alert variant="destructive">
      <AlertCircle aria-hidden="true" />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
        <span className="min-w-0 [overflow-wrap:anywhere]">{formatErrorMessage(error, fallback)}</span>
        <Button onClick={onRetry} size="sm" type="button" variant="outline">
          Coba lagi
        </Button>
      </AlertDescription>
    </Alert>
  )
}

function ExportDatasetCard({
  title,
  description,
  note,
  csvKey,
  xlsxKey,
  downloadingKey,
  disabled,
  onDownloadCsv,
  onDownloadXlsx,
}: {
  title: string
  description: ReactNode
  note: ReactNode
  csvKey: string
  xlsxKey: string
  downloadingKey: string | null
  disabled: boolean
  onDownloadCsv: () => void
  onDownloadXlsx: () => void
}) {
  const csvBusy = downloadingKey === csvKey
  const xlsxBusy = downloadingKey === xlsxKey
  return (
    <Card className="flex flex-col justify-between shadow-none">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-base font-semibold tracking-[-0.015em]">
          <FileSpreadsheet aria-hidden="true" className="size-4 text-primary" />
          {title}
        </CardTitle>
        <CardDescription className="leading-relaxed">{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-xs leading-relaxed text-muted-foreground">{note}</p>
        <div className="flex flex-wrap gap-2">
          <Button
            aria-busy={csvBusy}
            disabled={disabled || downloadingKey !== null}
            onClick={onDownloadCsv}
            size="sm"
            type="button"
          >
            {csvBusy ? (
              <Loader2 aria-hidden="true" className="size-4 animate-spin" />
            ) : (
              <Download aria-hidden="true" className="size-4" />
            )}
            Unduh CSV
          </Button>
          <Button
            aria-busy={xlsxBusy}
            disabled={disabled || downloadingKey !== null}
            onClick={onDownloadXlsx}
            size="sm"
            type="button"
            variant="outline"
          >
            {xlsxBusy ? (
              <Loader2 aria-hidden="true" className="size-4 animate-spin" />
            ) : (
              <FileSpreadsheet aria-hidden="true" className="size-4" />
            )}
            Unduh Excel
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

function StatusRuleIcon({ status }: { status: ValidationRuleStatus }) {
  if (status === "lulus") return <CheckCircle2 aria-hidden="true" className="size-3.5" />
  if (status === "peringatan") return <AlertTriangle aria-hidden="true" className="size-3.5" />
  return <XCircle aria-hidden="true" className="size-3.5" />
}

function getSafeExternalUrl(raw: string | null | undefined): string | null {
  if (!raw) return null
  try {
    const parsed = new URL(raw)
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString()
    }
    return null
  } catch {
    return null
  }
}

function formatErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError) {
    const details =
      err.details && typeof err.details === "object"
        ? (err.details as { alasan?: unknown })
        : null
    if (typeof details?.alasan === "string" && details.alasan.trim() !== "") {
      return `${err.message} (${details.alasan})`
    }
    return err.message
  }
  if (err instanceof Error && err.message) return err.message
  return fallback
}

export function DataPage() {
  const { tahun, setTahun } = useTahun()
  const location = useLocation()

  const metaYearsQuery = useMetaYears()
  const validationQuery = useValidationReport(tahun)
  const sourcesQuery = useDataSources()
  const contentQuery = useTransparencyContent()

  const [downloadingKey, setDownloadingKey] = useState<string | null>(null)
  const [downloadError, setDownloadError] = useState<{
    label: string
    info: DownloadErrorInfo
  } | null>(null)
  const [activeSection, setActiveSection] = useState<SectionId>(() => {
    const hashId = location.hash.slice(1) as SectionId
    return SECTION_LINKS.some((s) => s.id === hashId) ? hashId : "versi"
  })

  const years = metaYearsQuery.data?.tahun ?? []
  const activeYear =
    validationQuery.data?.tahun ?? tahun ?? metaYearsQuery.data?.tahun_terbaru ?? undefined
  const versionNo = getValidationVersionNo(validationQuery.data)
  const tahunSuffix = activeYear ? `?tahun=${activeYear}` : ""

  const contentMap = useMemo(() => {
    const map = new Map<string, ContentItem>()
    for (const item of contentQuery.data ?? []) {
      map.set(item.key, item)
    }
    return map
  }, [contentQuery.data])

  const methodologyItem = contentMap.get("methodology")
  const limitationsItem = contentMap.get("limitations")
  const sourcesList = sourcesQuery.data ?? []
  const sourcesPager = usePaginasi(sourcesList, String(sourcesList.length))

  useEffect(() => {
    if (!location.hash) return
    const targetId = location.hash.slice(1) as SectionId
    if (!targetId) return
    if (SECTION_LINKS.some((s) => s.id === targetId)) {
      setActiveSection(targetId)
    }
    const target = document.getElementById(targetId)
    if (!target) return
    const timer = window.setTimeout(() => {
      target.scrollIntoView({ behavior: "smooth", block: "start" })
    }, 60)
    return () => window.clearTimeout(timer)
  }, [
    location.hash,
    location.key,
    validationQuery.isLoading,
    sourcesQuery.isLoading,
    contentQuery.isLoading,
  ])

  const handleDownload = async (
    key: string,
    label: string,
    path: string,
    fallbackFilename: string,
    query?: { tahun?: number },
  ) => {
    if (downloadingKey !== null) return
    setDownloadingKey(key)
    setDownloadError(null)
    try {
      const savedName = await downloadExportFile(path, query, fallbackFilename)
      toast.success(`Berhasil mengunduh ${savedName}`)
    } catch (err) {
      const info = describeDownloadError(err)
      setDownloadError({ label, info })
      toast.error(info.message)
    } finally {
      setDownloadingKey(null)
    }
  }

  const validationData = validationQuery.data
  const overallStatus = validationData ? getOverallValidationStatus(validationData) : null
  const passedRulesCount = validationData
    ? validationData.aturan.filter((r) => r.status === "lulus").length
    : 0
  const isBatasanTargeted = location.hash === "#batasan"

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {/* Header & Pemilih Tahun (tanpa eyebrow di atas H1) */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="font-display text-2xl leading-[1.2] font-bold tracking-[-0.02em] text-foreground sm:text-[1.75rem]">
            Data, Validasi &amp; Metodologi
          </h1>
          <p className="max-w-[70ch] text-sm leading-relaxed text-muted-foreground">
            Sumber data resmi, jejak publikasi versi, hasil validasi otomatis, pusat unduhan
            dataset, penjelasan metodologi perhitungan, serta batasan klaim RiceGuard.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {versionNo !== null ? (
            <Badge className="text-xs font-medium tabular-nums" variant="secondary">
              v{versionNo}
            </Badge>
          ) : null}
          <div className="flex items-center gap-2 rounded-lg border bg-card px-3 py-1 text-xs">
            <CalendarDays aria-hidden="true" className="size-4 text-muted-foreground" />
            <span className="font-medium text-muted-foreground">Tahun:</span>
            {years.length > 1 ? (
              <label className="inline-flex items-center gap-1.5">
                <span className="sr-only">Pilih tahun dataset</span>
                <select
                  aria-label="Pilih tahun dataset"
                  className="h-9 rounded-md border bg-background px-2.5 text-xs font-medium text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                  onChange={(e) => setTahun(Number(e.target.value))}
                  value={activeYear ?? ""}
                >
                  {years.map((item) => (
                    <option key={item.tahun} value={item.tahun}>
                      Data {item.tahun} (v{item.version_no})
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <span className="font-semibold text-foreground tabular-nums">
                {activeYear ? `Data ${activeYear}` : "Memuat..."}
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Navigasi Anchor Lengket */}
      <nav
        aria-label="Navigasi bagian halaman data"
        className="sticky top-14 z-20 rounded-2xl border bg-background/95 p-2 backdrop-blur-md"
      >
        <div className="flex flex-nowrap items-center gap-2 overflow-x-auto sm:flex-wrap sm:overflow-x-visible">
          {SECTION_LINKS.map((item) => {
            const isActive = activeSection === item.id
            return (
              <Link
                aria-current={isActive ? "location" : undefined}
                className={cn(
                  "inline-flex min-h-8 shrink-0 items-center whitespace-nowrap rounded-full border px-4 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                  isActive
                    ? "border-transparent bg-accent-lime font-semibold text-accent-lime-foreground"
                    : "border-border bg-card text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                )}
                key={item.id}
                onClick={() => setActiveSection(item.id)}
                to={{ hash: `#${item.id}`, search: location.search }}
              >
                {item.label}
              </Link>
            )
          })}
        </div>
      </nav>

      {/* 1. Informasi Versi Dipublikasikan (#versi) */}
      <section aria-labelledby="versi-heading" className="scroll-mt-32 space-y-4" id="versi">
        <div className="space-y-1">
          <h2
            className="font-display text-lg font-semibold tracking-[-0.015em]"
            id="versi-heading"
          >
            Informasi Pembaruan Data
          </h2>
          <p className="text-xs text-muted-foreground">
            Jejak versi dipublikasikan yang menjadi sumber angka di seluruh halaman publik.
          </p>
        </div>

        {validationQuery.isLoading ? (
          <Card className="shadow-none">
            <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[0, 1, 2, 3].map((idx) => (
                <Skeleton className="h-20 w-full rounded-lg" key={idx} />
              ))}
            </CardContent>
          </Card>
        ) : validationQuery.error ? (
          <SectionRetryAlert
            error={validationQuery.error}
            fallback="Terjadi kesalahan saat mengambil laporan validasi dari API."
            onRetry={() => void validationQuery.refetch()}
            title="Gagal memuat informasi versi dan validasi"
          />
        ) : validationData ? (
          <Card className="shadow-none">
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <CardTitle className="flex flex-wrap items-center gap-2 font-display text-base font-semibold tracking-[-0.015em]">
                  <span className="tabular-nums">
                    Dataset Tahun {validationData.tahun} · v{versionNo ?? 1}
                  </span>
                  <Badge
                    className="gap-1 border-status-surplus/35 bg-status-surplus/12 text-status-surplus-fg"
                    variant="outline"
                  >
                    <ShieldCheck aria-hidden="true" className="size-3" />
                    Dipublikasikan
                  </Badge>
                </CardTitle>
                <CardDescription>
                  Angka pada dasbor, peta beras, analisis wilayah, dan rekomendasi merujuk ke versi
                  ini.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="min-w-0 rounded-xl bg-muted/25 p-4">
                <p className="text-xs font-medium text-muted-foreground">Versi Dipublikasikan</p>
                <p className="mt-1 text-lg font-bold tabular-nums">
                  v{versionNo ?? 1}{" "}
                  <span className="text-xs font-normal text-muted-foreground">
                    ({validationData.tahun})
                  </span>
                </p>
              </div>

              <div className="min-w-0 rounded-xl bg-muted/25 p-4">
                <p className="text-xs font-medium text-muted-foreground">Tanggal Publikasi</p>
                <p className="mt-1 text-sm font-semibold tabular-nums">
                  {formatTanggalWaktuId(validationData.published_at)}
                </p>
              </div>

              <div className="min-w-0 rounded-xl bg-muted/25 p-4">
                <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <UserCheck aria-hidden="true" className="size-3.5 shrink-0" />
                  Dipublikasikan Oleh
                </p>
                <p className="mt-1 min-w-0 text-sm font-semibold [overflow-wrap:anywhere]">
                  {validationData.published_by_nama ??
                    validationData.published_by ??
                    "Sistem (Seed awal)"}
                </p>
              </div>

              <div className="min-w-0 rounded-xl bg-muted/25 p-4">
                <p className="text-xs font-medium text-muted-foreground">Catatan Perubahan</p>
                <p className="mt-1 min-w-0 text-sm whitespace-pre-line text-foreground [overflow-wrap:anywhere]">
                  {validationData.notes?.trim()
                    ? validationData.notes
                    : "Tidak ada catatan perubahan."}
                </p>
              </div>
            </CardContent>
          </Card>
        ) : null}
      </section>

      {/* 2. Tabel 5 Aturan Validasi Otomatis (#validasi) */}
      <section aria-labelledby="validasi-heading" className="scroll-mt-32 space-y-4" id="validasi">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h2
              className="font-display text-lg font-semibold tracking-[-0.015em]"
              id="validasi-heading"
            >
              Validasi Data Otomatis
            </h2>
            <p className="text-xs text-muted-foreground">
              Lima pemeriksaan mutu terhadap kelengkapan provinsi, tanda nilai, acuan nasional BPS,
              dan perubahan antar-versi.
            </p>
          </div>
          {overallStatus ? (
            <Badge
              className={cn(
                "gap-1.5 px-3 py-1 text-xs font-medium",
                VALIDATION_STYLE[overallStatus].badgeClass,
              )}
              variant="outline"
            >
              <StatusRuleIcon status={overallStatus} />
              {VALIDATION_STYLE[overallStatus].overallLabel}
            </Badge>
          ) : null}
        </div>

        {validationQuery.isLoading ? (
          <Skeleton className="h-72 w-full rounded-xl" />
        ) : validationQuery.error ? (
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertTitle>Panel validasi tidak tersedia</AlertTitle>
            <AlertDescription className="min-w-0 [overflow-wrap:anywhere]">
              {formatErrorMessage(
                validationQuery.error,
                "Gagal mengambil detail aturan validasi.",
              )}
            </AlertDescription>
          </Alert>
        ) : validationData ? (
          <Card className="overflow-hidden shadow-none" density="flush">
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b">
              <div className="space-y-1">
                <CardTitle className="font-display text-base font-semibold tracking-[-0.015em] tabular-nums">
                  Ringkasan Pemeriksaan ({formatAngka(passedRulesCount, 0)}/
                  {formatAngka(validationData.aturan.length, 0)} aturan lulus)
                </CardTitle>
                <CardDescription className="tabular-nums">
                  Diperiksa pada: {formatTanggalWaktuId(validationData.diperiksa_pada)}
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              {validationData.aturan.length === 0 ? (
                <p className="p-5 text-sm text-muted-foreground">
                  Belum ada catatan aturan validasi untuk versi dataset ini.
                </p>
              ) : (
                <Table className="text-xs">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="pl-4 sm:pl-5">Aturan &amp; Kode</TableHead>
                      <TableHead>Ringkasan Pemeriksaan</TableHead>
                      <TableHead>Rincian Pembanding</TableHead>
                      <TableHead className="w-32 pr-4 text-right sm:pr-5">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {validationData.aturan.map((rule) => {
                      const style = VALIDATION_STYLE[rule.status] ?? VALIDATION_STYLE.gagal
                      const formatted = formatValidationDetail(rule)
                      return (
                        <TableRow className={style.rowClass} key={rule.kode}>
                          <TableCell className="min-w-[180px] max-w-[260px] pl-4 align-top whitespace-normal sm:pl-5">
                            <div className="font-semibold text-foreground [overflow-wrap:anywhere]">
                              {rule.label}
                            </div>
                            <code className="mt-1 inline-block max-w-full rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground [overflow-wrap:anywhere]">
                              {rule.kode}
                            </code>
                          </TableCell>
                          <TableCell className="max-w-sm align-top leading-relaxed whitespace-normal text-muted-foreground [overflow-wrap:anywhere]">
                            {formatted.summary}
                          </TableCell>
                          <TableCell className="min-w-[220px] max-w-md align-top whitespace-normal">
                            {formatted.rows.length > 0 ? (
                              <div className="max-h-36 overflow-y-auto pr-1">
                                <dl className="space-y-1">
                                  {formatted.rows.map((row) => (
                                    <div
                                      className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5"
                                      key={row.label}
                                    >
                                      <dt className="min-w-0 text-muted-foreground [overflow-wrap:anywhere]">
                                        {row.label}:
                                      </dt>
                                      <dd
                                        className={cn(
                                          "min-w-0 font-medium text-foreground [overflow-wrap:anywhere]",
                                          row.mono && "tabular-nums",
                                        )}
                                      >
                                        {row.value}
                                      </dd>
                                    </div>
                                  ))}
                                </dl>
                              </div>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </TableCell>
                          <TableCell className="pr-4 text-right align-top sm:pr-5">
                            <Badge className={cn("gap-1", style.badgeClass)} variant="outline">
                              <StatusRuleIcon status={rule.status} />
                              {style.ruleLabel}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        ) : null}
      </section>

      {/* 3. Pusat Unduhan Data (#unduhan) */}
      <section aria-labelledby="unduhan-heading" className="scroll-mt-32 space-y-4" id="unduhan">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h2
              className="font-display text-lg font-semibold tracking-[-0.015em]"
              id="unduhan-heading"
            >
              Pusat Unduhan Data
            </h2>
            <p className="text-xs text-muted-foreground">
              Ekspor resmi mengikuti versi dipublikasikan ({activeYear ?? "terbaru"}) dengan urutan
              kolom identik spesifikasi dataset.
            </p>
          </div>
          <Button asChild size="sm" variant="outline">
            <Link to={`/laporan${tahunSuffix}`}>
              <FileText aria-hidden="true" className="size-4" />
              Laporan PDF Siap Cetak
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </Link>
          </Button>
        </div>

        {downloadError ? (
          <Alert variant={downloadError.info.isStorageUnavailable ? "default" : "destructive"}>
            {downloadError.info.isStorageUnavailable ? (
              <Info aria-hidden="true" />
            ) : (
              <AlertCircle aria-hidden="true" />
            )}
            <AlertTitle className="flex items-center justify-between gap-2">
              <span className="min-w-0 [overflow-wrap:anywhere]">
                Gagal mengunduh {downloadError.label}
              </span>
              <Button
                aria-label="Tutup pesan unduhan"
                className="shrink-0"
                onClick={() => setDownloadError(null)}
                size="sm"
                type="button"
                variant="ghost"
              >
                <X aria-hidden="true" className="size-3.5" />
                Tutup
              </Button>
            </AlertTitle>
            <AlertDescription className="min-w-0 [overflow-wrap:anywhere]">
              {downloadError.info.message}
            </AlertDescription>
          </Alert>
        ) : null}

        <div className="grid gap-4 lg:grid-cols-3">
          <ExportDatasetCard
            csvKey="provinces.csv"
            description={
              <>
                38 provinsi dengan 15 kolom identik{" "}
                <code className="font-mono text-[11px]">dataset_v1.csv</code> (penduduk, konsumsi,
                produksi padi &amp; beras, kebutuhan, neraca beras, rasio, dan status).
              </>
            }
            disabled={validationQuery.isLoading}
            downloadingKey={downloadingKey}
            note={
              <>
                Berkas Excel berisi 3 lembar kerja terstruktur: <strong>Provinsi</strong>,{" "}
                <strong>Rekomendasi</strong>, dan <strong>Metadata</strong>.
              </>
            }
            onDownloadCsv={() =>
              void handleDownload(
                "provinces.csv",
                "Dataset Provinsi (CSV)",
                "/exports/provinces.csv",
                `riceguard-provinsi-${activeYear ?? "latest"}-v${versionNo ?? 1}.csv`,
                { tahun: activeYear },
              )
            }
            onDownloadXlsx={() =>
              void handleDownload(
                "provinces.xlsx",
                "Dataset Provinsi (Excel)",
                "/exports/provinces.xlsx",
                `riceguard-provinsi-${activeYear ?? "latest"}-v${versionNo ?? 1}.xlsx`,
                { tahun: activeYear },
              )
            }
            title="Dataset Provinsi"
            xlsxKey="provinces.xlsx"
          />

          <ExportDatasetCard
            csvKey="recommendations.csv"
            description={
              <>
                Pasangan pemasok–penerima hasil algoritma pencocokan greedy v1 (7 kolom:{" "}
                <code className="font-mono text-[11px]">
                  urutan, dari_kode, dari, ke_kode, ke, ton, jarak_km
                </code>
                ).
              </>
            }
            disabled={validationQuery.isLoading}
            downloadingKey={downloadingKey}
            note="Format CSV memakai UTF-8 BOM agar angka langsung terbaca rapi di Microsoft Excel."
            onDownloadCsv={() =>
              void handleDownload(
                "recommendations.csv",
                "Rekomendasi Distribusi (CSV)",
                "/exports/recommendations.csv",
                `riceguard-rekomendasi-${activeYear ?? "latest"}-v${versionNo ?? 1}.csv`,
                { tahun: activeYear },
              )
            }
            onDownloadXlsx={() =>
              void handleDownload(
                "recommendations.xlsx",
                "Rekomendasi Distribusi (Excel)",
                "/exports/recommendations.xlsx",
                `riceguard-rekomendasi-${activeYear ?? "latest"}-v${versionNo ?? 1}.xlsx`,
                { tahun: activeYear },
              )
            }
            title="Rekomendasi Distribusi"
            xlsxKey="recommendations.xlsx"
          />

          {/* Dataset Mentah */}
          <Card className="flex flex-col justify-between shadow-none">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-display text-base font-semibold tracking-[-0.015em]">
                <Database aria-hidden="true" className="size-4 text-primary" />
                Dataset Mentah
              </CardTitle>
              <CardDescription className="leading-relaxed">
                Arsip berkas sumber asli yang digunakan untuk membangun versi dipublikasikan tahun{" "}
                {activeYear ?? "terbaru"}.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {validationQuery.isLoading ? (
                <div className="space-y-2">
                  {[0, 1, 2, 3].map((idx) => (
                    <Skeleton className="h-10 w-full" key={idx} />
                  ))}
                </div>
              ) : !validationData || validationData.source_files.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Daftar berkas sumber mentah belum tersedia untuk versi ini.
                </p>
              ) : (
                <ul className="space-y-2">
                  {validationData.source_files.map((file, idx) => {
                    const keyId = `raw:${file.nama_file}`
                    const busy = downloadingKey === keyId
                    const sourceTitle = RAW_SOURCE_LABELS[file.key] ?? file.key
                    return (
                      <li
                        className="flex items-center justify-between gap-2 rounded-xl bg-muted/25 px-3 py-2"
                        key={`${file.key ?? idx}-${file.nama_file}`}
                      >
                        <div className="min-w-0">
                          <p
                            className="truncate text-xs font-medium text-foreground"
                            title={sourceTitle}
                          >
                            {sourceTitle}
                          </p>
                          <p
                            className="truncate font-mono text-[11px] text-muted-foreground"
                            title={file.nama_file}
                          >
                            {file.nama_file}
                          </p>
                        </div>
                        <Button
                          aria-busy={busy}
                          aria-label={`Unduh berkas mentah ${file.nama_file}`}
                          className="shrink-0"
                          disabled={downloadingKey !== null}
                          onClick={() =>
                            void handleDownload(
                              keyId,
                              file.nama_file,
                              `/exports/raw/${encodeURIComponent(file.nama_file)}`,
                              file.nama_file,
                              { tahun: activeYear },
                            )
                          }
                          size="sm"
                          type="button"
                          variant="outline"
                        >
                          {busy ? (
                            <Loader2 aria-hidden="true" className="size-3 animate-spin" />
                          ) : (
                            <Download aria-hidden="true" className="size-3" />
                          )}
                          Unduh
                        </Button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </section>

      {/* 4. Sumber Data Resmi (#sumber) */}
      <section aria-labelledby="sumber-heading" className="scroll-mt-32 space-y-4" id="sumber">
        <div className="space-y-1">
          <h2
            className="font-display text-lg font-semibold tracking-[-0.015em]"
            id="sumber-heading"
          >
            Sumber Data Resmi
          </h2>
          <p className="text-xs text-muted-foreground">
            Daftar instansi (BPS &amp; Bapanas), nama tabel resmi, dan tanggal pembaruan sumber
            yang digabungkan oleh sistem.
          </p>
        </div>

        {sourcesQuery.isLoading ? (
          <Skeleton className="h-56 w-full rounded-xl" />
        ) : sourcesQuery.error ? (
          <SectionRetryAlert
            error={sourcesQuery.error}
            fallback="Terjadi kesalahan saat mengambil sumber data dari API."
            onRetry={() => void sourcesQuery.refetch()}
            title="Gagal memuat daftar sumber data"
          />
        ) : sourcesList.length === 0 ? (
          <Card className="shadow-none">
            <CardContent className="text-sm text-muted-foreground">
              Belum ada sumber data yang tercatat.
            </CardContent>
          </Card>
        ) : (
          <Card className="overflow-hidden shadow-none" density="flush">
            <CardContent>
              <Table className="text-xs">
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-4 sm:pl-5">Kunci</TableHead>
                    <TableHead>Nama Sumber</TableHead>
                    <TableHead>Instansi</TableHead>
                    <TableHead>Tabel Resmi</TableHead>
                    <TableHead className="text-right">Tahun</TableHead>
                    <TableHead>Diperbarui</TableHead>
                    <TableHead className="pr-4 text-right sm:pr-5">Tautan</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sourcesPager.pageItems.map((source) => {
                    const safeUrl = getSafeExternalUrl(source.url)
                    return (
                      <TableRow key={source.id}>
                        <TableCell className="pl-4 align-top sm:pl-5">
                          <Badge
                            className="max-w-[160px] justify-start overflow-hidden font-mono text-[11px]"
                            title={source.key}
                            variant="secondary"
                          >
                            <span className="truncate">{source.key}</span>
                          </Badge>
                        </TableCell>
                        <TableCell className="min-w-[200px] max-w-[280px] align-top font-medium whitespace-normal [overflow-wrap:anywhere]">
                          {source.nama}
                        </TableCell>
                        <TableCell className="min-w-[150px] max-w-[220px] align-top whitespace-normal [overflow-wrap:anywhere]">
                          {source.instansi}
                        </TableCell>
                        <TableCell className="min-w-[170px] max-w-[240px] align-top whitespace-normal text-muted-foreground [overflow-wrap:anywhere]">
                          {source.tabel_resmi ?? "—"}
                        </TableCell>
                        <TableCell className="text-right align-top tabular-nums">
                          {source.tahun ?? "—"}
                        </TableCell>
                        <TableCell className="align-top text-muted-foreground tabular-nums">
                          {formatTanggalId(source.diperbarui)}
                        </TableCell>
                        <TableCell className="pr-4 text-right align-top sm:pr-5">
                          {safeUrl ? (
                            <a
                              className="inline-flex min-h-8 items-center gap-1 text-xs font-medium text-primary underline underline-offset-2 hover:opacity-80"
                              href={safeUrl}
                              rel="noreferrer"
                              target="_blank"
                            >
                              Buka
                              <ExternalLink aria-hidden="true" className="size-3" />
                            </a>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
              <TablePager
                {...sourcesPager}
                className="border-t px-4 py-3 sm:px-5"
                onPageChange={sourcesPager.setPage}
              />
            </CardContent>
          </Card>
        )}
      </section>

      {/* 5. Metodologi & Rumus Perhitungan (#metodologi) */}
      <section
        aria-labelledby="metodologi-heading"
        className="scroll-mt-32 space-y-4"
        id="metodologi"
      >
        <div className="space-y-1">
          <h2
            className="flex items-center gap-2 font-display text-lg font-semibold tracking-[-0.015em]"
            id="metodologi-heading"
          >
            <BookOpen aria-hidden="true" className="size-4 text-primary" />
            Metodologi &amp; Definisi Perhitungan
          </h2>
          <p className="text-xs text-muted-foreground">
            Rumus kebutuhan beras, klasifikasi swasembada FAO 1999, serta mekanisme algoritma
            pencocokan pemasok–penerima.
          </p>
        </div>

        {contentQuery.isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-44 w-full rounded-xl" />
            <div className="grid gap-4 md:grid-cols-3">
              <Skeleton className="h-32 w-full rounded-xl" />
              <Skeleton className="h-32 w-full rounded-xl" />
              <Skeleton className="h-32 w-full rounded-xl" />
            </div>
          </div>
        ) : contentQuery.error ? (
          <SectionRetryAlert
            error={contentQuery.error}
            fallback="Terjadi kesalahan saat mengambil konten metodologi dari API."
            onRetry={() => void contentQuery.refetch()}
            title="Gagal memuat dokumen metodologi dan batasan"
          />
        ) : (
          <div className="space-y-4">
            {methodologyItem ? (
              <Card className="shadow-none">
                <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
                  <CardTitle className="min-w-0 font-display text-base font-semibold tracking-[-0.015em] [overflow-wrap:anywhere]">
                    {methodologyItem.title}
                  </CardTitle>
                  <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                    Diperbarui: {formatTanggalWaktuId(methodologyItem.updated_at)}
                  </span>
                </CardHeader>
                <CardContent>
                  <p className="max-w-[70ch] text-sm leading-relaxed whitespace-pre-line text-muted-foreground [overflow-wrap:anywhere]">
                    {methodologyItem.body_md}
                  </p>
                </CardContent>
              </Card>
            ) : null}

            {/* Rumus Utama */}
            <div className="grid gap-4 md:grid-cols-3">
              {FORMULA_CARDS.map((card) => (
                <Card className="min-w-0 gap-2 shadow-none" density="compact" key={card.step}>
                  <CardHeader>
                    <CardDescription className="text-xs font-medium">{card.step}</CardDescription>
                    <CardTitle className="font-display text-sm font-semibold">
                      {card.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="min-w-0 text-xs leading-relaxed text-muted-foreground">
                    <code className="block overflow-x-auto rounded-md bg-muted px-3 py-2 font-mono text-[11px] text-foreground [overflow-wrap:anywhere]">
                      {card.formula}
                    </code>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Ambang Status FAO 1999 & Algoritma Pencocokan */}
            <div className="grid gap-4 lg:grid-cols-2">
              <Card className="shadow-none">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 font-display text-base font-semibold tracking-[-0.015em]">
                    <Scale aria-hidden="true" className="size-4 text-primary" />
                    Klasifikasi Status (Kriteria FAO 1999)
                  </CardTitle>
                  <CardDescription className="leading-relaxed">
                    Status provinsi ditentukan oleh ambang rasio swasembada, bukan tanda positif
                    atau negatif neraca beras semata.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  {SEMUA_STATUS.map((status) => {
                    const info = tampilanStatus(status)
                    const thresholdText =
                      status === "surplus"
                        ? "rasio > 1"
                        : status === "balanced"
                          ? "0,90 ≤ rasio ≤ 1,00"
                          : "rasio < 0,90"
                    return (
                      <div
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted/25 px-3 py-2"
                        key={status}
                      >
                        <div className="flex items-center gap-2">
                          <Badge className={info.kelas} variant="outline">
                            {info.label}
                          </Badge>
                          <span className="text-xs text-muted-foreground">{info.keterangan}</span>
                        </div>
                        <code className="rounded bg-muted px-2 py-0.5 font-mono text-xs text-foreground">
                          {thresholdText}
                        </code>
                      </div>
                    )
                  })}
                </CardContent>
              </Card>

              <Card className="shadow-none">
                <CardHeader>
                  <CardTitle className="font-display text-base font-semibold tracking-[-0.015em]">
                    Algoritma Pencocokan Distribusi (Greedy v1)
                  </CardTitle>
                  <CardDescription className="leading-relaxed">
                    Mencocokkan kekurangan provinsi defisit dengan surplus provinsi terdekat
                    berdasarkan jarak garis lurus.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ol className="space-y-2">
                    {MATCHING_STEPS.map((step, index) => (
                      <li
                        className="flex gap-3 text-xs leading-relaxed text-muted-foreground"
                        key={step}
                      >
                        <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/12 text-[11px] font-semibold text-primary tabular-nums">
                          {index + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </section>

      {/* 6. Batasan Klaim (#batasan) */}
      <section aria-labelledby="batasan-heading" className="scroll-mt-32" id="batasan">
        {contentQuery.isLoading ? (
          <Skeleton className="h-36 w-full rounded-xl" />
        ) : (
          <Card
            className={cn(
              "border-status-balanced/45 bg-status-balanced/10 shadow-none transition-shadow",
              isBatasanTargeted && "ring-2 ring-status-balanced/60 ring-offset-2 ring-offset-background",
            )}
          >
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <AlertTriangle
                  aria-hidden="true"
                  className="size-5 shrink-0 text-status-balanced-fg"
                />
                <CardTitle
                  className="min-w-0 font-display text-base font-semibold tracking-[-0.015em] text-foreground [overflow-wrap:anywhere]"
                  id="batasan-heading"
                >
                  {limitationsItem?.title ?? "Batasan Klaim"}
                </CardTitle>
              </div>
              {limitationsItem?.updated_at ? (
                <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                  Diperbarui: {formatTanggalWaktuId(limitationsItem.updated_at)}
                </span>
              ) : null}
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="max-w-[70ch] text-sm leading-relaxed whitespace-pre-line text-foreground [overflow-wrap:anywhere]">
                {limitationsItem?.body_md ??
                  "Neraca Beras = produksi beras dikurangi estimasi konsumsi, bukan stok beras aktual. Jarak diukur sebagai garis lurus antar-titik pusat provinsi. Rekomendasi bersifat potensial berbasis data tahunan dan bukan rencana logistik."}
              </p>
              <p className="max-w-[70ch] text-xs leading-relaxed text-muted-foreground">
                Kebutuhan memakai estimasi konsumsi rumah tangga per kapita, sehingga kebutuhan
                industri, hotel/restoran, stok Bulog, impor, dan susut pangan tidak tercakup dalam
                angka ini.
              </p>
            </CardContent>
          </Card>
        )}
      </section>
    </div>
  )
}
