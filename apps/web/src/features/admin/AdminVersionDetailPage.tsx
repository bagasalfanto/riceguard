import { useMemo, useState, type FormEvent } from "react"
import { useQueryClient } from "@tanstack/react-query"
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  History,
  Loader2,
  Pencil,
  RefreshCw,
  Rocket,
  RotateCcw,
  Trash2,
  XCircle,
} from "lucide-react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import {
  invalidateDatasetQueries,
  invalidateVersionDetailQueries,
  parseSourceFiles,
  useAdminVersionDetail,
  useAdminVersionProvinces,
  useAdminVersionRecommendations,
  useAdminVersions,
  VALIDATION_STYLE,
  VERSION_STATUS_META,
  type AdminDeleteVersionResponse,
  type AdminPatchProvinceBody,
  type AdminPatchProvinceResponse,
  type AdminProvinceRow,
  type AdminVersionMutationResponse,
} from "@/features/admin/adminData"
import {
  describeDownloadError,
  downloadExportFile,
  formatTanggalWaktuId,
  formatValidationDetail,
  RAW_SOURCE_LABELS,
  type ValidationRuleStatus,
} from "@/features/data/dataTransparencyData"
import { apiDelete, apiPatch, apiPost } from "@/lib/api"
import { formatAngka, formatJiwa, formatKm, formatPersen, formatTon } from "@/lib/format"
import { tampilanStatus, type StatusProvinsi } from "@/lib/status"

function RuleBadge({ status }: { status: ValidationRuleStatus }) {
  const style = VALIDATION_STYLE[status]
  if (status === "lulus") {
    return (
      <Badge className={style.badgeClass} variant="outline">
        <CheckCircle2 aria-hidden="true" className="size-3" />
        {style.label}
      </Badge>
    )
  }
  if (status === "peringatan") {
    return (
      <Badge className={style.badgeClass} variant="outline">
        <AlertTriangle aria-hidden="true" className="size-3" />
        {style.label}
      </Badge>
    )
  }
  return (
    <Badge className={style.badgeClass} variant="outline">
      <XCircle aria-hidden="true" className="size-3" />
      {style.label}
    </Badge>
  )
}

interface EditDraftValues {
  penduduk_jiwa: string
  konsumsi_kg_kapita_tahun: string
  produksi_padi_ton_gkg: string
  produksi_beras_ton: string
  reason: string
}

function formatEditValue(nilai: number | string | null | undefined): string {
  if (nilai === null || nilai === undefined || nilai === "") return "—"
  const num = typeof nilai === "number" ? nilai : Number(nilai)
  if (!Number.isFinite(num)) return String(nilai)
  if (Number.isInteger(num)) return formatAngka(num, 0)
  const str = String(num)
  const dotIdx = str.indexOf(".")
  const dec = dotIdx >= 0 && !/[eE]/.test(str) ? Math.min(4, str.length - dotIdx - 1) : 2
  return formatAngka(num, dec)
}

export function AdminVersionDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const detailQuery = useAdminVersionDetail(id)
  const provincesQuery = useAdminVersionProvinces(id)
  const recommendationsQuery = useAdminVersionRecommendations(id)

  const version = detailQuery.data?.version
  const yearVersionsQuery = useAdminVersions(version ? { tahun: version.tahun } : undefined)

  const currentPublishedForYear = useMemo(() => {
    if (!version || !yearVersionsQuery.data) return null
    return (
      yearVersionsQuery.data.items.find(
        (item) => item.tahun === version.tahun && item.status === "published",
      ) ?? null
    )
  }, [version, yearVersionsQuery.data])

  const [provinceSearch, setProvinceSearch] = useState("")
  const [provinceStatusFilter, setProvinceStatusFilter] = useState<"" | StatusProvinsi>("")

  const [editingRow, setEditingRow] = useState<AdminProvinceRow | null>(null)
  const [editValues, setEditValues] = useState<EditDraftValues>({
    penduduk_jiwa: "",
    konsumsi_kg_kapita_tahun: "",
    produksi_padi_ton_gkg: "",
    produksi_beras_ton: "",
    reason: "",
  })
  const [savingEdit, setSavingEdit] = useState(false)
  const [editError, setEditError] = useState<string | null>(null)

  const [recomputing, setRecomputing] = useState(false)
  const [downloadingCsv, setDownloadingCsv] = useState(false)

  const [confirmPublishOpen, setConfirmPublishOpen] = useState(false)
  const [publishing, setPublishing] = useState(false)

  const [confirmRollbackOpen, setConfirmRollbackOpen] = useState(false)
  const [rollingBack, setRollingBack] = useState(false)

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const [duplicateOpen, setDuplicateOpen] = useState(false)
  const [duplicateNotes, setDuplicateNotes] = useState("")
  const [duplicating, setDuplicating] = useState(false)

  const filteredProvinces = useMemo(() => {
    const items = provincesQuery.data?.items ?? []
    const q = provinceSearch.trim().toLowerCase()
    return items.filter((row) => {
      if (provinceStatusFilter && row.status !== provinceStatusFilter) return false
      if (!q) return true
      return (
        row.provinsi.toLowerCase().includes(q) ||
        row.kode_bps.toLowerCase().includes(q) ||
        row.pulau.toLowerCase().includes(q)
      )
    })
  }, [provincesQuery.data?.items, provinceSearch, provinceStatusFilter])

  const edits = detailQuery.data?.edits ?? []
  const editsPager = usePaginasi(edits, id ?? "")

  function openEditDialog(row: AdminProvinceRow) {
    setEditingRow(row)
    setEditValues({
      penduduk_jiwa: String(row.penduduk_jiwa),
      konsumsi_kg_kapita_tahun: String(row.konsumsi_kg_kapita_tahun),
      produksi_padi_ton_gkg: String(row.produksi_padi_ton_gkg),
      produksi_beras_ton: String(row.produksi_beras_ton),
      reason: "",
    })
    setEditError(null)
  }

  async function handleSaveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!id || !editingRow) return

    const reason = editValues.reason.trim()
    if (!reason) {
      setEditError("Alasan perubahan wajib diisi.")
      return
    }

    const penduduk = Number(editValues.penduduk_jiwa)
    const konsumsi = Number(editValues.konsumsi_kg_kapita_tahun)
    const padi = Number(editValues.produksi_padi_ton_gkg)
    const beras = Number(editValues.produksi_beras_ton)

    if (
      !Number.isFinite(penduduk) ||
      penduduk <= 0 ||
      !Number.isFinite(konsumsi) ||
      konsumsi <= 0 ||
      !Number.isFinite(padi) ||
      padi < 0 ||
      !Number.isFinite(beras) ||
      beras < 0
    ) {
      setEditError(
        "Pastikan seluruh nilai numerik valid (penduduk & konsumsi > 0, produksi ≥ 0).",
      )
      return
    }

    const payload: AdminPatchProvinceBody = { reason }
    if (penduduk !== editingRow.penduduk_jiwa) payload.penduduk_jiwa = Math.round(penduduk)
    if (konsumsi !== editingRow.konsumsi_kg_kapita_tahun) {
      payload.konsumsi_kg_kapita_tahun = konsumsi
    }
    if (padi !== editingRow.produksi_padi_ton_gkg) payload.produksi_padi_ton_gkg = padi
    if (beras !== editingRow.produksi_beras_ton) payload.produksi_beras_ton = beras

    if (Object.keys(payload).length === 1) {
      setEditError("Ubah minimal satu nilai input sebelum menyimpan.")
      return
    }

    setSavingEdit(true)
    setEditError(null)
    try {
      await apiPatch<AdminPatchProvinceResponse>(
        `/admin/versions/${id}/provinces/${editingRow.kode_bps}`,
        payload,
      )
      await invalidateVersionDetailQueries(queryClient, id)
      toast.success(
        `Data ${editingRow.provinsi} diperbarui dan seluruh rekomendasi dihitung ulang.`,
      )
      setEditingRow(null)
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal menyimpan perubahan provinsi."
      setEditError(msg)
    } finally {
      setSavingEdit(false)
    }
  }

  async function handleRecompute() {
    if (!id) return
    setRecomputing(true)
    try {
      await apiPost<AdminVersionMutationResponse>(`/admin/versions/${id}/recompute`, {})
      await invalidateVersionDetailQueries(queryClient, id)
      toast.success("Perhitungan ulang 38 provinsi dan rekomendasi selesai.")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menghitung ulang versi.")
    } finally {
      setRecomputing(false)
    }
  }

  async function handlePublish() {
    if (!id || !version) return
    setPublishing(true)
    try {
      await apiPost<AdminVersionMutationResponse>(`/admin/versions/${id}/publish`, {})
      await Promise.all([
        invalidateVersionDetailQueries(queryClient, id),
        invalidateDatasetQueries(queryClient, version.tahun),
      ])
      toast.success(`Tahun ${version.tahun} v${version.version_no} berhasil dipublikasikan.`)
      setConfirmPublishOpen(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mempublikasikan versi.")
    } finally {
      setPublishing(false)
    }
  }

  async function handleRollback() {
    if (!id || !version) return
    setRollingBack(true)
    try {
      await apiPost<AdminVersionMutationResponse>(`/admin/versions/${id}/rollback`, {})
      await Promise.all([
        invalidateVersionDetailQueries(queryClient, id),
        invalidateDatasetQueries(queryClient, version.tahun),
      ])
      toast.success(
        `Pemulihan berhasil: Tahun ${version.tahun} v${version.version_no} kini berstatus Dipublikasikan.`,
      )
      setConfirmRollbackOpen(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal memulihkan versi.")
    } finally {
      setRollingBack(false)
    }
  }

  async function handleDeleteDraft() {
    if (!id || !version) return
    setDeleting(true)
    try {
      await apiDelete<AdminDeleteVersionResponse>(`/admin/versions/${id}`)
      await invalidateDatasetQueries(queryClient, version.tahun)
      toast.success(`Draf Tahun ${version.tahun} v${version.version_no} telah dihapus.`)
      setConfirmDeleteOpen(false)
      navigate("/admin/versi")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menghapus draf.")
    } finally {
      setDeleting(false)
    }
  }

  async function handleDuplicate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!id || !version) return
    const trimmed = duplicateNotes.trim()
    if (!trimmed) {
      toast.error("Catatan untuk draf baru wajib diisi.")
      return
    }
    setDuplicating(true)
    try {
      const res = await apiPost<AdminVersionMutationResponse>(
        `/admin/versions/${id}/duplicate`,
        { notes: trimmed },
      )
      await invalidateDatasetQueries(queryClient, version.tahun)
      toast.success(`Draf baru v${res.version.version_no} dibuat dari v${version.version_no}.`)
      setDuplicateOpen(false)
      navigate(`/admin/versi/${res.version.id}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menduplikat versi.")
    } finally {
      setDuplicating(false)
    }
  }

  async function handleDownloadCsv() {
    if (!id || !version) return
    setDownloadingCsv(true)
    try {
      const query =
        version.status === "published" ? { tahun: version.tahun } : { version_id: id }
      const savedName = await downloadExportFile(
        "/exports/provinces.csv",
        query,
        `riceguard-provinsi-${version.tahun}-v${version.version_no}.csv`,
      )
      toast.success(`Berhasil mengunduh ${savedName}`)
    } catch (err) {
      toast.error(describeDownloadError(err).message)
    } finally {
      setDownloadingCsv(false)
    }
  }

  if (detailQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    )
  }

  if (detailQuery.error || !detailQuery.data || !version) {
    return (
      <div className="space-y-4">
        <Button asChild size="sm" variant="outline">
          <Link to="/admin/versi">
            <ArrowLeft aria-hidden="true" className="size-4" />
            Kembali ke Daftar Versi
          </Link>
        </Button>
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>Gagal memuat detail versi</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>
              {detailQuery.error instanceof Error
                ? detailQuery.error.message
                : "Versi tidak ditemukan."}
            </span>
            <Button onClick={() => void detailQuery.refetch()} size="sm" variant="outline">
              Coba Lagi
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  const { validasi, ringkasan, source_files } = detailQuery.data
  const statusMeta = VERSION_STATUS_META[version.status]
  const isDraft = version.status === "draft"
  const sourceList = parseSourceFiles(source_files)
  const recommendations = recommendationsQuery.data?.items ?? []

  return (
    <div className="space-y-6">
      <header className="space-y-3">
        <Button asChild size="sm" variant="outline">
          <Link to="/admin/versi">
            <ArrowLeft aria-hidden="true" className="size-4" />
            Kembali ke Daftar Versi
          </Link>
        </Button>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 space-y-2 [overflow-wrap:anywhere]">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-display text-2xl leading-[1.2] font-bold tracking-[-0.02em] sm:text-[1.75rem]">
                Detail Versi {version.tahun} (v{version.version_no})
              </h1>
              <Badge className={statusMeta.badgeClass} variant="outline">
                {statusMeta.label}
              </Badge>
              {validasi.lulus ? (
                <Badge className={VALIDATION_STYLE.lulus.badgeClass} variant="outline">
                  <CheckCircle2 aria-hidden="true" className="size-3" />
                  Validasi Lulus
                </Badge>
              ) : (
                <Badge className={VALIDATION_STYLE.gagal.badgeClass} variant="outline">
                  <XCircle aria-hidden="true" className="size-3" />
                  Validasi Gagal
                </Badge>
              )}
            </div>
            <p className="min-w-0 text-sm text-muted-foreground [overflow-wrap:anywhere]">
              {version.notes || "Tanpa catatan perubahan."}
            </p>
            <div className="flex min-w-0 flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground tabular-nums">
              <span>Dibuat: {formatTanggalWaktuId(version.created_at)}</span>
              {version.published_at ? (
                <span className="min-w-0 [overflow-wrap:anywhere]">
                  Dipublikasikan: {formatTanggalWaktuId(version.published_at)}
                  {version.published_by_nama ? ` oleh ${version.published_by_nama}` : ""}
                </span>
              ) : null}
              <span className="min-w-0 font-mono [overflow-wrap:anywhere]">ID: {version.id}</span>
            </div>
          </div>
        </div>
      </header>

      <Card className="gap-3 shadow-none" density="compact">
        <CardHeader className="border-b">
          <CardTitle className="font-display text-base font-semibold tracking-[-0.015em]">
            Aksi Siklus Versi ({statusMeta.label})
          </CardTitle>
          <CardDescription>{statusMeta.description}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-2">
          {isDraft ? (
            <>
              <Button
                disabled={recomputing}
                onClick={() => void handleRecompute()}
                size="sm"
                variant="outline"
              >
                {recomputing ? (
                  <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                ) : (
                  <RefreshCw aria-hidden="true" className="size-4" />
                )}
                Hitung Ulang
              </Button>

              <Button asChild size="sm" variant="outline">
                <Link
                  rel="noopener noreferrer"
                  target="_blank"
                  to={`/dashboard?version_id=${version.id}&tahun=${version.tahun}`}
                >
                  <ExternalLink aria-hidden="true" className="size-4" />
                  Pratinjau Publik
                </Link>
              </Button>

              <Button
                disabled={!validasi.lulus || publishing}
                onClick={() => setConfirmPublishOpen(true)}
                size="sm"
              >
                <Rocket aria-hidden="true" className="size-4" />
                Publikasikan
              </Button>

              <Button
                disabled={deleting}
                onClick={() => setConfirmDeleteOpen(true)}
                size="sm"
                variant="destructive"
              >
                <Trash2 aria-hidden="true" className="size-4" />
                Hapus Draf
              </Button>
            </>
          ) : null}

          {version.status === "archived" ? (
            <Button
              disabled={rollingBack}
              onClick={() => setConfirmRollbackOpen(true)}
              size="sm"
            >
              <RotateCcw aria-hidden="true" className="size-4" />
              Pulihkan Versi
            </Button>
          ) : null}

          {version.status === "published" || version.status === "archived" ? (
            <>
              <Button
                onClick={() => {
                  setDuplicateNotes(`Salinan dari v${version.version_no} (${version.tahun})`)
                  setDuplicateOpen(true)
                }}
                size="sm"
                variant="outline"
              >
                <Copy aria-hidden="true" className="size-4" />
                Duplikat
              </Button>

              <Button
                disabled={downloadingCsv}
                onClick={() => void handleDownloadCsv()}
                size="sm"
                variant="outline"
              >
                {downloadingCsv ? (
                  <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                ) : (
                  <Download aria-hidden="true" className="size-4" />
                )}
                Unduh CSV
              </Button>
            </>
          ) : null}
        </CardContent>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">Produksi Beras</p>
          <p className="mt-1 text-lg font-bold tabular-nums">
            {formatTon(ringkasan?.produksi_beras_ton)}
          </p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">Kebutuhan Beras</p>
          <p className="mt-1 text-lg font-bold tabular-nums">
            {formatTon(ringkasan?.kebutuhan_beras_ton)}
          </p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">Neraca Beras</p>
          <p className="mt-1 text-lg font-bold tabular-nums">
            {formatTon(ringkasan?.rice_balance_ton)}
          </p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">Rasio Swasembada</p>
          <p className="mt-1 text-lg font-bold tabular-nums">
            {ringkasan?.rasio_swasembada !== undefined && ringkasan?.rasio_swasembada !== null
              ? formatAngka(ringkasan.rasio_swasembada, 3)
              : "—"}
          </p>
        </div>
      </div>

      <Tabs className="gap-4" defaultValue="provinces">
        <TabsList className="flex-wrap">
          <TabsTrigger className="tabular-nums" value="provinces">
            Data Provinsi ({formatAngka(provincesQuery.data?.items.length ?? 0)})
          </TabsTrigger>
          <TabsTrigger className="tabular-nums" value="recommendations">
            Rekomendasi ({formatAngka(recommendations.length)})
          </TabsTrigger>
          <TabsTrigger className="tabular-nums" value="validation">
            Validasi ({formatAngka(validasi.aturan.length)})
          </TabsTrigger>
          <TabsTrigger className="tabular-nums" value="history">
            Riwayat Edit ({formatAngka(edits.length)})
          </TabsTrigger>
        </TabsList>

        <TabsContent className="space-y-4" value="provinces">
          {!isDraft ? (
            <Alert>
              <AlertTriangle aria-hidden="true" className="text-status-balanced-fg" />
              <AlertTitle>Versi Terkunci ({statusMeta.label})</AlertTitle>
              <AlertDescription>
                Data pada versi berstatus {statusMeta.label} tidak dapat diubah. Gunakan tombol
                &ldquo;Duplikat&rdquo; bila ingin membuat draf baru untuk koreksi.
              </AlertDescription>
            </Alert>
          ) : null}

          <div className="flex flex-wrap items-center gap-3">
            <Input
              aria-label="Cari provinsi"
              className="max-w-xs"
              onChange={(e) => setProvinceSearch(e.target.value)}
              placeholder="Cari provinsi, kode BPS, atau pulau..."
              value={provinceSearch}
            />
            <select
              aria-label="Filter status provinsi"
              className="h-9 rounded-md border border-input bg-background px-3 text-sm outline-none transition-colors duration-150 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
              onChange={(e) => setProvinceStatusFilter(e.target.value as "" | StatusProvinsi)}
              value={provinceStatusFilter}
            >
              <option value="">Semua status</option>
              <option value="surplus">Surplus</option>
              <option value="balanced">Seimbang</option>
              <option value="defisit">Defisit</option>
            </select>
          </div>

          {provincesQuery.isLoading ? (
            <Skeleton className="h-64 w-full" />
          ) : provincesQuery.error ? (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertTitle>Gagal memuat tabel provinsi</AlertTitle>
              <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  {provincesQuery.error instanceof Error
                    ? provincesQuery.error.message
                    : "Terjadi kesalahan."}
                </span>
                <Button onClick={() => void provincesQuery.refetch()} size="sm" variant="outline">
                  Coba Lagi
                </Button>
              </AlertDescription>
            </Alert>
          ) : filteredProvinces.length === 0 ? (
            <div className="rounded-xl border bg-card py-10 text-center text-sm text-muted-foreground">
              Tidak ada provinsi yang cocok dengan filter pencarian.
            </div>
          ) : (
            <div className="isolate z-0 overflow-x-auto rounded-xl border bg-card">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-4">Kode</TableHead>
                    <TableHead>Provinsi</TableHead>
                    <TableHead className="text-right">Penduduk</TableHead>
                    <TableHead className="text-right">Konsumsi</TableHead>
                    <TableHead className="text-right">Padi (GKG)</TableHead>
                    <TableHead className="text-right">Beras</TableHead>
                    <TableHead className="text-right">Kebutuhan</TableHead>
                    <TableHead className="text-right">Neraca Beras</TableHead>
                    <TableHead className="text-right">Rasio</TableHead>
                    <TableHead className={isDraft ? undefined : "pr-4"}>Status</TableHead>
                    {isDraft ? <TableHead className="pr-4 text-right">Aksi</TableHead> : null}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredProvinces.map((row) => {
                    const st = tampilanStatus(row.status)
                    return (
                      <TableRow key={row.kode_bps}>
                        <TableCell className="pl-4 font-mono text-xs">{row.kode_bps}</TableCell>
                        <TableCell>
                          <div className="flex max-w-[220px] items-center gap-2">
                            <span className="truncate font-medium" title={row.provinsi}>
                              {row.provinsi}
                            </span>
                            {row.is_edited ? (
                              <Badge
                                className="shrink-0 border-status-balanced/40 bg-status-balanced/15 text-[10px] text-status-balanced-fg"
                                variant="outline"
                              >
                                Diedit
                              </Badge>
                            ) : null}
                          </div>
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatJiwa(row.penduduk_jiwa)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatAngka(row.konsumsi_kg_kapita_tahun, 1)} kg/kap/thn
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatTon(row.produksi_padi_ton_gkg, 1)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatTon(row.produksi_beras_ton, 1)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatTon(row.kebutuhan_beras_ton, 1)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatTon(row.rice_balance_ton, 1)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatAngka(row.rasio_swasembada, 3)}
                        </TableCell>
                        <TableCell className={isDraft ? undefined : "pr-4"}>
                          <Badge className={st.kelas} variant="outline">
                            {st.label}
                          </Badge>
                        </TableCell>
                        {isDraft ? (
                          <TableCell className="pr-4 text-right">
                            <Button
                              onClick={() => openEditDialog(row)}
                              size="sm"
                              type="button"
                              variant="outline"
                            >
                              <Pencil aria-hidden="true" className="size-3.5" />
                              Edit
                            </Button>
                          </TableCell>
                        ) : null}
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="recommendations">
          {recommendationsQuery.isLoading ? (
            <Skeleton className="h-64 w-full" />
          ) : recommendationsQuery.error ? (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertTitle>Gagal memuat rekomendasi</AlertTitle>
              <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  {recommendationsQuery.error instanceof Error
                    ? recommendationsQuery.error.message
                    : "Terjadi kesalahan."}
                </span>
                <Button
                  onClick={() => void recommendationsQuery.refetch()}
                  size="sm"
                  variant="outline"
                >
                  Coba Lagi
                </Button>
              </AlertDescription>
            </Alert>
          ) : recommendations.length === 0 ? (
            <div className="rounded-xl border bg-card py-10 text-center text-sm text-muted-foreground">
              Tidak ada rekomendasi distribusi pada versi ini.
            </div>
          ) : (
            <div className="isolate z-0 overflow-x-auto rounded-xl border bg-card">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-4">#</TableHead>
                    <TableHead>Dari (Surplus)</TableHead>
                    <TableHead>Ke (Defisit)</TableHead>
                    <TableHead className="text-right">Alokasi</TableHead>
                    <TableHead className="text-right">Jarak Garis Lurus</TableHead>
                    <TableHead className="text-right">Tutup Defisit</TableHead>
                    <TableHead className="pr-4">Penjelasan</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recommendations.map((rec) => (
                    <TableRow key={`${rec.urutan}-${rec.dari_kode}-${rec.ke_kode}`}>
                      <TableCell className="pl-4 font-mono text-xs tabular-nums">
                        {rec.urutan}
                      </TableCell>
                      <TableCell className="font-medium">
                        <div
                          className="max-w-[200px] whitespace-normal line-clamp-2 [overflow-wrap:anywhere]"
                          title={rec.dari}
                        >
                          {rec.dari}
                        </div>
                      </TableCell>
                      <TableCell className="font-medium">
                        <div
                          className="max-w-[200px] whitespace-normal line-clamp-2 [overflow-wrap:anywhere]"
                          title={rec.ke}
                        >
                          {rec.ke}
                        </div>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatTon(rec.ton, 1)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatKm(rec.jarak_km, 1)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatPersen(rec.persen_kebutuhan_penerima, 1)}
                      </TableCell>
                      <TableCell className="min-w-0 max-w-md pr-4 whitespace-normal text-xs text-muted-foreground [overflow-wrap:anywhere]">
                        <div className="min-w-0 max-w-md whitespace-normal [overflow-wrap:anywhere]">
                          {rec.explanation}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        <TabsContent className="space-y-4" value="validation">
          <div className="divide-y rounded-xl border bg-card">
            {validasi.aturan.map((rule) => {
              const formatted = formatValidationDetail(rule)
              return (
                <div key={rule.kode} className="space-y-2 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-display text-sm font-semibold">{rule.label}</p>
                      <p className="font-mono text-xs text-muted-foreground">{rule.kode}</p>
                    </div>
                    <RuleBadge status={rule.status} />
                  </div>
                  <p className="text-sm text-muted-foreground [overflow-wrap:anywhere]">
                    {formatted.summary}
                  </p>
                  {formatted.rows.length > 0 ? (
                    <dl className="grid gap-1.5 rounded-lg bg-muted/40 p-3 text-xs sm:grid-cols-2">
                      {formatted.rows.map((item) => (
                        <div key={item.label} className="flex min-w-0 justify-between gap-2">
                          <dt className="min-w-0 text-muted-foreground [overflow-wrap:anywhere]">
                            {item.label}
                          </dt>
                          <dd
                            className={
                              item.mono
                                ? "min-w-0 text-right font-mono tabular-nums [overflow-wrap:anywhere]"
                                : "min-w-0 text-right font-medium tabular-nums [overflow-wrap:anywhere]"
                            }
                          >
                            {item.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  ) : null}
                </div>
              )
            })}
          </div>

          <Card className="overflow-hidden shadow-none" density="flush">
            <CardHeader className="border-b">
              <CardTitle className="font-display text-base font-semibold tracking-[-0.015em]">
                Berkas Sumber Tersimpan
              </CardTitle>
              <CardDescription>
                Referensi berkas mentah yang digunakan saat versi ini dibuat.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {sourceList.length === 0 ? (
                <p className="px-5 py-6 text-sm text-muted-foreground">
                  Tidak ada metadata berkas mentah tercatat.
                </p>
              ) : (
                <ul className="divide-y">
                  {sourceList.map((sf) => (
                    <li
                      key={`${sf.key}-${sf.nama_file}`}
                      className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm"
                    >
                      <span className="min-w-0 font-medium [overflow-wrap:anywhere]">
                        {RAW_SOURCE_LABELS[sf.key] ?? sf.key}
                      </span>
                      <span className="min-w-0 font-mono text-xs text-muted-foreground [overflow-wrap:anywhere]">
                        {sf.nama_file}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          {edits.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-xl border bg-card py-10 text-center">
              <History aria-hidden="true" className="size-7 text-muted-foreground" />
              <p className="font-medium">Belum ada suntingan manual per provinsi</p>
              <p className="text-sm text-muted-foreground">
                Seluruh angka pada versi ini masih berasal dari unggahan awal.
              </p>
            </div>
          ) : (
            <div className="isolate z-0 overflow-hidden rounded-xl border bg-card">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="pl-4 sm:pl-5">Waktu</TableHead>
                      <TableHead>Provinsi</TableHead>
                      <TableHead>Kolom</TableHead>
                      <TableHead className="text-right">Nilai Lama</TableHead>
                      <TableHead className="text-right">Nilai Baru</TableHead>
                      <TableHead>Alasan</TableHead>
                      <TableHead className="pr-4 sm:pr-5">Admin</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {editsPager.pageItems.map((edit, idx) => {
                      const provLabel = edit.provinsi
                        ? `${edit.provinsi} (${edit.kode_bps})`
                        : edit.kode_bps
                      const adminLabel =
                        edit.edited_by_nama ||
                        edit.actor_nama ||
                        edit.edited_by ||
                        edit.actor ||
                        "Admin"
                      return (
                        <TableRow key={String(edit.id ?? `${edit.kode_bps}-${edit.field}-${idx}`)}>
                          <TableCell className="pl-4 whitespace-nowrap text-xs text-muted-foreground tabular-nums sm:pl-5">
                            {formatTanggalWaktuId(edit.edited_at ?? edit.created_at)}
                          </TableCell>
                          <TableCell className="font-medium" title={provLabel}>
                            <div className="max-w-[200px] truncate">{provLabel}</div>
                          </TableCell>
                          <TableCell className="font-mono text-xs">{edit.field}</TableCell>
                          <TableCell className="text-right font-mono text-xs tabular-nums">
                            {formatEditValue(edit.old_value)}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs font-semibold tabular-nums">
                            {formatEditValue(edit.new_value)}
                          </TableCell>
                          <TableCell className="min-w-0 max-w-xs whitespace-normal text-sm [overflow-wrap:anywhere]">
                            <div className="min-w-0 max-w-xs whitespace-normal [overflow-wrap:anywhere]">
                              {edit.reason}
                            </div>
                          </TableCell>
                          <TableCell className="pr-4 text-xs text-muted-foreground sm:pr-5" title={adminLabel}>
                            <div className="max-w-[200px] truncate">{adminLabel}</div>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
              <TablePager
                {...editsPager}
                className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3 text-xs text-muted-foreground sm:px-5"
                onPageChange={editsPager.setPage}
              />
            </div>
          )}
        </TabsContent>
      </Tabs>

      <Dialog
        onOpenChange={(open) => {
          if (!open) setEditingRow(null)
        }}
        open={Boolean(editingRow)}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="min-w-0 [overflow-wrap:anywhere]">
              Edit Data {editingRow?.provinsi} ({editingRow?.kode_bps})
            </DialogTitle>
            <DialogDescription>
              Ubah kolom input di bawah. Kolom turunan (kebutuhan beras, neraca beras, rasio
              swasembada, status) dan seluruh rekomendasi distribusi akan dihitung ulang otomatis
              oleh server.
            </DialogDescription>
          </DialogHeader>

          <form className="space-y-4" onSubmit={(e) => void handleSaveEdit(e)}>
            {editError ? (
              <Alert variant="destructive">
                <AlertCircle aria-hidden="true" />
                <AlertTitle>Gagal Menyimpan</AlertTitle>
                <AlertDescription>{editError}</AlertDescription>
              </Alert>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="edit-penduduk">Penduduk (jiwa)</Label>
                <Input
                  id="edit-penduduk"
                  min={1}
                  onChange={(e) =>
                    setEditValues((prev) => ({ ...prev, penduduk_jiwa: e.target.value }))
                  }
                  required
                  step="1"
                  type="number"
                  value={editValues.penduduk_jiwa}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit-konsumsi">Konsumsi (kg/kapita/tahun)</Label>
                <Input
                  id="edit-konsumsi"
                  min={0.01}
                  onChange={(e) =>
                    setEditValues((prev) => ({
                      ...prev,
                      konsumsi_kg_kapita_tahun: e.target.value,
                    }))
                  }
                  required
                  step="any"
                  type="number"
                  value={editValues.konsumsi_kg_kapita_tahun}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit-padi">Produksi Padi (ton GKG)</Label>
                <Input
                  id="edit-padi"
                  min={0}
                  onChange={(e) =>
                    setEditValues((prev) => ({
                      ...prev,
                      produksi_padi_ton_gkg: e.target.value,
                    }))
                  }
                  required
                  step="any"
                  type="number"
                  value={editValues.produksi_padi_ton_gkg}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit-beras">Produksi Beras (ton)</Label>
                <Input
                  id="edit-beras"
                  min={0}
                  onChange={(e) =>
                    setEditValues((prev) => ({
                      ...prev,
                      produksi_beras_ton: e.target.value,
                    }))
                  }
                  required
                  step="any"
                  type="number"
                  value={editValues.produksi_beras_ton}
                />
              </div>
            </div>

            {editingRow ? (
              <div className="space-y-2 rounded-xl bg-muted/30 p-4">
                <p className="text-xs font-medium text-muted-foreground">
                  Kolom Turunan Saat Ini (Baca-Saja · Dihitung Ulang oleh Server)
                </p>
                <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                  <div>
                    <span className="text-muted-foreground">Kebutuhan Beras:</span>{" "}
                    <span className="font-medium tabular-nums">
                      {formatTon(editingRow.kebutuhan_beras_ton, 1)}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Neraca Beras:</span>{" "}
                    <span className="font-medium tabular-nums">
                      {formatTon(editingRow.rice_balance_ton, 1)}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Rasio Swasembada:</span>{" "}
                    <span className="font-medium tabular-nums">
                      {formatAngka(editingRow.rasio_swasembada, 3)}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Status:</span>{" "}
                    <span className="font-medium">{tampilanStatus(editingRow.status).label}</span>
                  </div>
                </div>
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="edit-reason">Alasan Perubahan (Wajib)</Label>
              <Textarea
                id="edit-reason"
                maxLength={1000}
                onChange={(e) => setEditValues((prev) => ({ ...prev, reason: e.target.value }))}
                placeholder="Contoh: Koreksi angka rilis tetap BPS provinsi"
                required
                rows={2}
                value={editValues.reason}
              />
            </div>

            <DialogFooter>
              <Button
                disabled={savingEdit}
                onClick={() => setEditingRow(null)}
                type="button"
                variant="outline"
              >
                Batal
              </Button>
              <Button disabled={savingEdit} type="submit">
                {savingEdit ? (
                  <>
                    <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                    Menyimpan...
                  </>
                ) : (
                  "Simpan & Hitung Ulang"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog onOpenChange={setConfirmPublishOpen} open={confirmPublishOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Konfirmasi Publikasikan Versi</AlertDialogTitle>
            <AlertDialogDescription>
              {currentPublishedForYear
                ? `Anda akan mengganti versi Dipublikasikan Tahun ${version.tahun}: v${currentPublishedForYear.version_no} (Dipublikasikan saat ini → Diarsipkan) menjadi v${version.version_no} (Draf ini → Dipublikasikan). Perubahan langsung tampil di halaman publik.`
                : `Anda akan mempublikasikan Tahun ${version.tahun} v${version.version_no} sebagai versi Dipublikasikan pertama untuk tahun ${version.tahun} di halaman publik.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={publishing}>Batal</AlertDialogCancel>
            <AlertDialogAction
              disabled={publishing}
              onClick={(e) => {
                e.preventDefault()
                void handlePublish()
              }}
            >
              {publishing ? "Mempublikasikan..." : "Ya, Publikasikan Sekarang"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog onOpenChange={setConfirmRollbackOpen} open={confirmRollbackOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Konfirmasi Pulihkan Versi</AlertDialogTitle>
            <AlertDialogDescription>
              {currentPublishedForYear
                ? `Anda akan memulihkan versi Tahun ${version.tahun}: v${currentPublishedForYear.version_no} (Dipublikasikan saat ini → Diarsipkan) kembali ke v${version.version_no} (Diarsipkan ini → Dipublikasikan). Tampilan publik akan berubah dalam beberapa detik.`
                : `Anda akan memulihkan arsip Tahun ${version.tahun} v${version.version_no} menjadi berstatus Dipublikasikan.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={rollingBack}>Batal</AlertDialogCancel>
            <AlertDialogAction
              disabled={rollingBack}
              onClick={(e) => {
                e.preventDefault()
                void handleRollback()
              }}
            >
              {rollingBack ? "Memulihkan..." : "Ya, Pulihkan Versi Ini"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog onOpenChange={setConfirmDeleteOpen} open={confirmDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Draf Versi?</AlertDialogTitle>
            <AlertDialogDescription>
              Draf Tahun {version.tahun} v{version.version_no} beserta seluruh baris provinsi dan
              rekomendasinya akan dihapus permanen. Tindakan ini tidak memengaruhi versi
              Dipublikasikan yang sedang tayang.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Batal</AlertDialogCancel>
            <AlertDialogAction
              className={buttonVariants({ variant: "destructive" })}
              disabled={deleting}
              onClick={(e) => {
                e.preventDefault()
                void handleDeleteDraft()
              }}
            >
              {deleting ? "Menghapus..." : "Hapus Draf"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog onOpenChange={setDuplicateOpen} open={duplicateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Duplikat jadi Draf Baru</DialogTitle>
            <DialogDescription>
              Salin Tahun {version.tahun} v{version.version_no} menjadi draf baru agar dapat
              disunting tanpa mengganggu data publik.
            </DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={(e) => void handleDuplicate(e)}>
            <div className="space-y-1.5">
              <Label htmlFor="duplicate-notes">Catatan Draf Baru (Wajib)</Label>
              <Textarea
                id="duplicate-notes"
                maxLength={1000}
                onChange={(e) => setDuplicateNotes(e.target.value)}
                required
                rows={3}
                value={duplicateNotes}
              />
            </div>
            <DialogFooter>
              <Button
                disabled={duplicating}
                onClick={() => setDuplicateOpen(false)}
                type="button"
                variant="outline"
              >
                Batal
              </Button>
              <Button disabled={duplicating} type="submit">
                {duplicating ? (
                  <>
                    <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                    Menduplikat...
                  </>
                ) : (
                  "Buat Draf Baru"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
