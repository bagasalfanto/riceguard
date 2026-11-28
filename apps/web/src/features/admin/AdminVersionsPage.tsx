import { useMemo, useState, type FormEvent } from "react"
import { useQueryClient } from "@tanstack/react-query"
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Eye,
  Loader2,
  MoreHorizontal,
  Plus,
  Rocket,
  RotateCcw,
  Trash2,
  Upload,
  XCircle,
} from "lucide-react"
import { Link, useNavigate } from "react-router-dom"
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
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
import { Textarea } from "@/components/ui/textarea"
import {
  invalidateDatasetQueries,
  useAdminVersions,
  VALIDATION_STYLE,
  VERSION_STATUS_META,
  type AdminDeleteVersionResponse,
  type AdminVersionItem,
  type AdminVersionMutationResponse,
  type VersionStatus,
} from "@/features/admin/adminData"
import { formatTanggalWaktuId } from "@/features/data/dataTransparencyData"
import { apiDelete, apiPost } from "@/lib/api"
import { formatAngka } from "@/lib/format"
import { cn } from "@/lib/utils"

const STATUS_PILLS: Array<{ value: "" | VersionStatus; label: string }> = [
  { value: "", label: "Semua" },
  { value: "published", label: "Dipublikasikan" },
  { value: "draft", label: "Draf" },
  { value: "archived", label: "Diarsipkan" },
]

export function AdminVersionsPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [tahunFilter, setTahunFilter] = useState("")
  const [statusFilter, setStatusFilter] = useState<"" | VersionStatus>("")

  const [publishTarget, setPublishTarget] = useState<AdminVersionItem | null>(null)
  const [publishing, setPublishing] = useState(false)

  const [rollbackTarget, setRollbackTarget] = useState<AdminVersionItem | null>(null)
  const [rollingBack, setRollingBack] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState<AdminVersionItem | null>(null)
  const [deleting, setDeleting] = useState(false)

  const [duplicateTarget, setDuplicateTarget] = useState<AdminVersionItem | null>(null)
  const [duplicateNotes, setDuplicateNotes] = useState("")
  const [duplicating, setDuplicating] = useState(false)

  const parsedTahun = useMemo(() => {
    const trimmed = tahunFilter.trim()
    if (!trimmed) return undefined
    const n = Number(trimmed)
    return Number.isInteger(n) && n >= 2000 && n <= 2100 ? n : undefined
  }, [tahunFilter])

  const versionsQuery = useAdminVersions({
    tahun: parsedTahun,
    status: statusFilter || undefined,
  })
  const allVersionsQuery = useAdminVersions()

  const items = versionsQuery.data?.items ?? []
  const allItems = allVersionsQuery.data?.items ?? items
  const pager = usePaginasi(items, `${parsedTahun ?? ""}|${statusFilter}`)

  function findPublishedForYear(tahun: number): AdminVersionItem | null {
    return allItems.find((item) => item.tahun === tahun && item.status === "published") ?? null
  }

  async function handlePublish() {
    if (!publishTarget) return
    setPublishing(true)
    try {
      await apiPost<AdminVersionMutationResponse>(`/admin/versions/${publishTarget.id}/publish`, {})
      await invalidateDatasetQueries(queryClient, publishTarget.tahun)
      toast.success(
        `Versi Tahun ${publishTarget.tahun} v${publishTarget.version_no} berhasil dipublikasikan.`,
      )
      setPublishTarget(null)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mempublikasikan versi.")
    } finally {
      setPublishing(false)
    }
  }

  async function handleRollback() {
    if (!rollbackTarget) return
    setRollingBack(true)
    try {
      await apiPost<AdminVersionMutationResponse>(
        `/admin/versions/${rollbackTarget.id}/rollback`,
        {},
      )
      await invalidateDatasetQueries(queryClient, rollbackTarget.tahun)
      toast.success(
        `Versi Tahun ${rollbackTarget.tahun} v${rollbackTarget.version_no} berhasil dipulihkan ke status Dipublikasikan.`,
      )
      setRollbackTarget(null)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal memulihkan versi.")
    } finally {
      setRollingBack(false)
    }
  }

  async function handleDeleteDraft() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await apiDelete<AdminDeleteVersionResponse>(`/admin/versions/${deleteTarget.id}`)
      await invalidateDatasetQueries(queryClient, deleteTarget.tahun)
      toast.success(`Draf Tahun ${deleteTarget.tahun} v${deleteTarget.version_no} telah dihapus.`)
      setDeleteTarget(null)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menghapus draf.")
    } finally {
      setDeleting(false)
    }
  }

  async function handleDuplicate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!duplicateTarget) return
    const trimmed = duplicateNotes.trim()
    if (!trimmed) {
      toast.error("Catatan untuk draf baru wajib diisi.")
      return
    }
    setDuplicating(true)
    try {
      const res = await apiPost<AdminVersionMutationResponse>(
        `/admin/versions/${duplicateTarget.id}/duplicate`,
        { notes: trimmed },
      )
      await invalidateDatasetQueries(queryClient, duplicateTarget.tahun)
      toast.success(
        `Draf baru v${res.version.version_no} dibuat dari v${duplicateTarget.version_no}.`,
      )
      setDuplicateTarget(null)
      navigate(`/admin/versi/${res.version.id}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menduplikat versi.")
    } finally {
      setDuplicating(false)
    }
  }

  const currentPublishedForPublish = publishTarget ? findPublishedForYear(publishTarget.tahun) : null
  const currentPublishedForRollback = rollbackTarget
    ? findPublishedForYear(rollbackTarget.tahun)
    : null

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl leading-[1.2] font-bold tracking-[-0.02em] sm:text-[1.75rem]">
            Daftar Versi Dataset
          </h1>
          <p className="text-sm text-muted-foreground">
            Satu tahun dapat memiliki beberapa versi, tetapi hanya satu versi berstatus
            Dipublikasikan yang tampil di situs publik.
          </p>
        </div>
        <Button asChild className="transition-colors duration-150">
          <Link to="/admin/versi/baru">
            <Plus aria-hidden="true" className="size-4" />
            Unggah Versi Baru
          </Link>
        </Button>
      </header>

      <Card className="shadow-none" density="compact">
        <CardContent className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2">
            <span className="text-xs font-medium text-muted-foreground">Status Versi</span>
            <div aria-label="Filter status versi" className="flex flex-wrap gap-2" role="group">
              {STATUS_PILLS.map((pill) => {
                const active = statusFilter === pill.value
                return (
                  <button
                    key={pill.value || "all"}
                    aria-pressed={active}
                    className={cn(
                      "inline-flex min-h-9 items-center rounded-full border px-4 py-1.5 text-xs font-medium transition-colors duration-150",
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-secondary/60 text-secondary-foreground hover:bg-accent hover:text-accent-foreground",
                    )}
                    onClick={() => setStatusFilter(pill.value)}
                    type="button"
                  >
                    {pill.label}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div className="w-full space-y-1.5 sm:w-48">
              <Label className="text-xs text-muted-foreground" htmlFor="filter-tahun">
                Tahun Dataset
              </Label>
              <Input
                id="filter-tahun"
                inputMode="numeric"
                max={2100}
                min={2000}
                onChange={(e) => setTahunFilter(e.target.value)}
                placeholder="Semua tahun (mis. 2025)"
                type="number"
                value={tahunFilter}
              />
            </div>

            <Button
              disabled={!tahunFilter && !statusFilter}
              onClick={() => {
                setTahunFilter("")
                setStatusFilter("")
              }}
              type="button"
              variant="outline"
            >
              Reset Filter
            </Button>
          </div>
        </CardContent>
      </Card>

      {versionsQuery.error ? (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>Gagal memuat daftar versi</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>
              {versionsQuery.error instanceof Error
                ? versionsQuery.error.message
                : "Terjadi kesalahan saat mengambil data versi."}
            </span>
            <Button onClick={() => void versionsQuery.refetch()} size="sm" variant="outline">
              Coba Lagi
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      <Card className="overflow-hidden shadow-none" density="flush">
        <CardHeader className="border-b">
          <CardTitle className="font-display text-base font-semibold tracking-[-0.015em]">
            Versi Tersimpan
          </CardTitle>
          <CardDescription className="tabular-nums">
            {versionsQuery.isLoading
              ? "Memuat daftar versi..."
              : `${formatAngka(items.length)} versi ditemukan.`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {versionsQuery.isLoading ? (
            <div className="space-y-2 p-5">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center gap-3 px-5 py-12 text-center">
              <Upload aria-hidden="true" className="size-8 text-muted-foreground" />
              <div className="space-y-1">
                <p className="font-medium">Belum ada versi yang cocok</p>
                <p className="text-sm text-muted-foreground">
                  Ubah filter pencarian atau unggah versi dataset baru.
                </p>
              </div>
              <Button asChild size="sm">
                <Link to="/admin/versi/baru">Unggah Versi Baru</Link>
              </Button>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="pl-5">Tahun</TableHead>
                      <TableHead>Versi</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Validasi</TableHead>
                      <TableHead>Catatan</TableHead>
                      <TableHead>Dibuat</TableHead>
                      <TableHead>Dipublikasikan</TableHead>
                      <TableHead className="pr-5 text-right">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pager.pageItems.map((v) => {
                      const statusMeta = VERSION_STATUS_META[v.status]
                      return (
                        <TableRow key={v.id}>
                          <TableCell className="pl-5 font-semibold tabular-nums">{v.tahun}</TableCell>
                          <TableCell className="font-mono text-xs text-muted-foreground tabular-nums">
                            v{v.version_no}
                          </TableCell>
                          <TableCell>
                            <Badge className={statusMeta.badgeClass} variant="outline">
                              {statusMeta.label}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {v.lulus_validasi ? (
                              <Badge className={VALIDATION_STYLE.lulus.badgeClass} variant="outline">
                                <CheckCircle2 aria-hidden="true" className="size-3" />
                                {VALIDATION_STYLE.lulus.label}
                              </Badge>
                            ) : (
                              <Badge className={VALIDATION_STYLE.gagal.badgeClass} variant="outline">
                                <XCircle aria-hidden="true" className="size-3" />
                                {VALIDATION_STYLE.gagal.label}
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell
                            className="max-w-xs text-sm text-muted-foreground"
                            title={v.notes ?? undefined}
                          >
                            <div className="max-w-xs truncate">{v.notes || "—"}</div>
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-xs text-muted-foreground tabular-nums">
                            {formatTanggalWaktuId(v.created_at)}
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-xs text-muted-foreground tabular-nums">
                            {v.published_at ? (
                              <div>
                                <p>{formatTanggalWaktuId(v.published_at)}</p>
                                {v.published_by_nama ? (
                                  <p
                                    className="max-w-[200px] truncate text-[11px]"
                                    title={v.published_by_nama}
                                  >
                                    {v.published_by_nama}
                                  </p>
                                ) : null}
                              </div>
                            ) : (
                              "—"
                            )}
                          </TableCell>
                          <TableCell className="pr-5 text-right">
                            <div className="inline-flex items-center justify-end gap-2">
                              <Button asChild size="sm" variant="outline">
                                <Link to={`/admin/versi/${v.id}`}>
                                  <Eye aria-hidden="true" className="size-3.5" />
                                  Detail
                                </Link>
                              </Button>

                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button
                                    aria-label={`Aksi siklus untuk Tahun ${v.tahun} v${v.version_no}`}
                                    size="icon-sm"
                                    type="button"
                                    variant="ghost"
                                  >
                                    <MoreHorizontal aria-hidden="true" className="size-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  {v.status === "draft" ? (
                                    <>
                                      <DropdownMenuItem
                                        disabled={!v.lulus_validasi}
                                        onSelect={() => setPublishTarget(v)}
                                      >
                                        <Rocket aria-hidden="true" className="size-4" />
                                        Publikasikan
                                      </DropdownMenuItem>
                                      <DropdownMenuSeparator />
                                      <DropdownMenuItem
                                        onSelect={() => setDeleteTarget(v)}
                                        variant="destructive"
                                      >
                                        <Trash2 aria-hidden="true" className="size-4" />
                                        Hapus Draf
                                      </DropdownMenuItem>
                                    </>
                                  ) : null}

                                  {v.status === "archived" ? (
                                    <DropdownMenuItem onSelect={() => setRollbackTarget(v)}>
                                      <RotateCcw aria-hidden="true" className="size-4" />
                                      Pulihkan Versi
                                    </DropdownMenuItem>
                                  ) : null}

                                  {v.status === "published" || v.status === "archived" ? (
                                    <DropdownMenuItem
                                      onSelect={() => {
                                        setDuplicateNotes(
                                          `Salinan dari v${v.version_no} (${v.tahun})`,
                                        )
                                        setDuplicateTarget(v)
                                      }}
                                    >
                                      <Copy aria-hidden="true" className="size-4" />
                                      Duplikat
                                    </DropdownMenuItem>
                                  ) : null}
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
              <TablePager
                {...pager}
                className="flex flex-wrap items-center justify-between gap-2 border-t px-5 py-3 text-xs text-muted-foreground"
                onPageChange={pager.setPage}
              />
            </>
          )}
        </CardContent>
      </Card>

      <AlertDialog
        onOpenChange={(open) => {
          if (!open) setPublishTarget(null)
        }}
        open={Boolean(publishTarget)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Konfirmasi Publikasikan Versi</AlertDialogTitle>
            <AlertDialogDescription>
              {publishTarget
                ? currentPublishedForPublish
                  ? `Anda akan mengganti versi Dipublikasikan Tahun ${publishTarget.tahun}: v${currentPublishedForPublish.version_no} (Dipublikasikan saat ini → Diarsipkan) menjadi v${publishTarget.version_no} (Draf ini → Dipublikasikan). Perubahan langsung tampil di halaman publik.`
                  : `Anda akan mempublikasikan Tahun ${publishTarget.tahun} v${publishTarget.version_no} sebagai versi Dipublikasikan pertama untuk tahun ${publishTarget.tahun} di halaman publik.`
                : null}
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
              {publishing ? "Mempublikasikan..." : "Ya, Publikasikan"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        onOpenChange={(open) => {
          if (!open) setRollbackTarget(null)
        }}
        open={Boolean(rollbackTarget)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Konfirmasi Pulihkan Versi</AlertDialogTitle>
            <AlertDialogDescription>
              {rollbackTarget
                ? currentPublishedForRollback
                  ? `Anda akan memulihkan versi Tahun ${rollbackTarget.tahun}: v${currentPublishedForRollback.version_no} (Dipublikasikan saat ini → Diarsipkan) kembali ke v${rollbackTarget.version_no} (Diarsipkan ini → Dipublikasikan).`
                  : `Anda akan memulihkan arsip Tahun ${rollbackTarget.tahun} v${rollbackTarget.version_no} menjadi berstatus Dipublikasikan.`
                : null}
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
              {rollingBack ? "Memulihkan..." : "Ya, Pulihkan Versi"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
        open={Boolean(deleteTarget)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Draf Versi?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget
                ? `Draf Tahun ${deleteTarget.tahun} v${deleteTarget.version_no} beserta seluruh baris provinsi dan rekomendasinya akan dihapus permanen. Tindakan ini tidak memengaruhi versi Dipublikasikan yang sedang tayang.`
                : null}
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

      <Dialog
        onOpenChange={(open) => {
          if (!open) setDuplicateTarget(null)
        }}
        open={Boolean(duplicateTarget)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Duplikat jadi Draf Baru</DialogTitle>
            <DialogDescription>
              {duplicateTarget
                ? `Salin Tahun ${duplicateTarget.tahun} v${duplicateTarget.version_no} menjadi draf baru agar dapat disunting tanpa mengganggu data publik.`
                : null}
            </DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={(e) => void handleDuplicate(e)}>
            <div className="space-y-1.5">
              <Label htmlFor="list-duplicate-notes">Catatan Draf Baru (Wajib)</Label>
              <Textarea
                id="list-duplicate-notes"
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
                onClick={() => setDuplicateTarget(null)}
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
