import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  FileText,
  History,
  Layers,
  Upload,
  XCircle,
} from "lucide-react"
import { Link } from "react-router-dom"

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
import {
  AUDIT_ACTION_META,
  useAdminAuditLog,
  useAdminVersions,
  VALIDATION_STYLE,
  VERSION_STATUS_META,
} from "@/features/admin/adminData"
import { formatTanggalWaktuId } from "@/features/data/dataTransparencyData"
import { useAdminSession } from "@/hooks/useAdminSession"
import { formatAngka } from "@/lib/format"
import { cn } from "@/lib/utils"

const QUICK_ACTIONS = [
  {
    to: "/admin/versi/baru",
    label: "Unggah Versi Baru",
    detail: "Validasi berkas BPS & Bapanas jadi draf",
    icon: Upload,
  },
  {
    to: "/admin/versi",
    label: "Kelola Versi Dataset",
    detail: "Tinjau, publikasikan, atau pulihkan versi",
    icon: Layers,
  },
  {
    to: "/admin/konten",
    label: "Sunting Konten & Sumber",
    detail: "Perbarui teks beranda dan rujukan instansi",
    icon: FileText,
  },
  {
    to: "/admin/log",
    label: "Lihat Log Aktivitas",
    detail: "Telusuri riwayat audit sistem admin",
    icon: History,
  },
] as const

export function AdminDashboardPage() {
  const { admin } = useAdminSession()
  const versionsQuery = useAdminVersions()
  const auditQuery = useAdminAuditLog({ page: 1, limit: 5 })

  const versions = versionsQuery.data?.items ?? []
  const publishedVersions = versions.filter((v) => v.status === "published")
  const publishedYears = new Set(publishedVersions.map((v) => v.tahun)).size
  const draftVersions = versions.filter((v) => v.status === "draft")
  const totalVersions = versions.length
  const recentVersions = versions.slice(0, 5)
  const recentLogs = auditQuery.data?.items ?? []
  const totalLogs = auditQuery.data?.total ?? recentLogs.length

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 [overflow-wrap:anywhere]">
          <h1 className="font-display text-[1.625rem] font-bold leading-tight tracking-[-0.02em] sm:text-[1.75rem]">
            Ringkasan Pengelolaan Data
          </h1>
          <p className="mt-1 min-w-0 text-sm text-muted-foreground [overflow-wrap:anywhere]">
            Selamat datang, {admin?.nama?.trim() || admin?.email || "Admin"}. Pantau versi dataset,
            tinjau draf, dan kelola konten publik RiceGuard.
          </p>
        </div>
        <Button asChild className="transition-colors duration-150">
          <Link to="/admin/versi/baru">
            <Upload aria-hidden="true" className="size-4" />
            Unggah Versi Baru
          </Link>
        </Button>
      </div>

      {versionsQuery.error ? (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>Gagal memuat ringkasan versi</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>
              {versionsQuery.error instanceof Error
                ? versionsQuery.error.message
                : "Terjadi kesalahan saat mengambil daftar versi."}
            </span>
            <Button onClick={() => void versionsQuery.refetch()} size="sm" variant="outline">
              Coba Lagi
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="min-w-0 gap-3 py-4 shadow-none">
          <CardHeader className="gap-1 px-4 pb-0">
            <CardDescription className="text-xs font-medium">Versi Dipublikasikan</CardDescription>
            <CardTitle className="min-w-0 break-words font-sans text-3xl font-bold tabular-nums">
              {versionsQuery.isLoading ? (
                <Skeleton className="h-9 w-16" />
              ) : (
                formatAngka(publishedVersions.length)
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4">
            <p className="text-xs text-muted-foreground tabular-nums">
              Mencakup {formatAngka(publishedYears)} tahun data di situs publik.
            </p>
          </CardContent>
        </Card>

        <Card className="min-w-0 gap-3 py-4 shadow-none">
          <CardHeader className="gap-1 px-4 pb-0">
            <CardDescription className="text-xs font-medium">Total Versi Draf</CardDescription>
            <CardTitle className="min-w-0 break-words font-sans text-3xl font-bold tabular-nums">
              {versionsQuery.isLoading ? (
                <Skeleton className="h-9 w-16" />
              ) : (
                formatAngka(draftVersions.length)
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4">
            <p className="text-xs text-muted-foreground">
              Menunggu peninjauan atau siap dipublikasikan.
            </p>
          </CardContent>
        </Card>

        <Card className="min-w-0 gap-3 py-4 shadow-none">
          <CardHeader className="gap-1 px-4 pb-0">
            <CardDescription className="text-xs font-medium">Total Versi Tersimpan</CardDescription>
            <CardTitle className="min-w-0 break-words font-sans text-3xl font-bold tabular-nums">
              {versionsQuery.isLoading ? (
                <Skeleton className="h-9 w-16" />
              ) : (
                formatAngka(totalVersions)
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4">
            <p className="text-xs text-muted-foreground">
              Termasuk Draf, Dipublikasikan, dan Diarsipkan.
            </p>
          </CardContent>
        </Card>

        <Card className="min-w-0 gap-3 py-4 shadow-none">
          <CardHeader className="gap-1 px-4 pb-0">
            <CardDescription className="text-xs font-medium">Aktivitas Terbaru</CardDescription>
            <CardTitle className="min-w-0 break-words font-sans text-3xl font-bold tabular-nums">
              {auditQuery.isLoading ? (
                <Skeleton className="h-9 w-16" />
              ) : (
                formatAngka(totalLogs)
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4">
            <p className="text-xs text-muted-foreground">
              Total entri audit tercatat di sistem admin.
            </p>
          </CardContent>
        </Card>
      </div>

      <section aria-label="Pintasan operasional">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {QUICK_ACTIONS.map((item) => {
            const Icon = item.icon
            return (
              <Link
                key={item.to}
                className="group flex items-start justify-between gap-3 rounded-xl border bg-card px-4 py-3.5 transition-colors duration-150 hover:border-primary/40 hover:bg-accent/50"
                to={item.to}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 text-sm font-semibold text-card-foreground">
                    <Icon aria-hidden="true" className="size-4 shrink-0 text-primary" />
                    <span className="truncate">{item.label}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">{item.detail}</p>
                </div>
                <ArrowRight
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-primary"
                />
              </Link>
            )
          })}
        </div>
      </section>

      <Card className="gap-0 overflow-hidden py-0 shadow-none">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b px-5 py-4">
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="font-display text-base font-semibold tracking-[-0.015em]">
                Versi Dataset Terbaru
              </CardTitle>
              {draftVersions.length > 0 ? (
                <Badge className={VERSION_STATUS_META.draft.badgeClass} variant="outline">
                  {formatAngka(draftVersions.length)} Draf menunggu tinjauan
                </Badge>
              ) : null}
            </div>
            <CardDescription>
              Ringkasan 5 versi dataset terkini beserta status validasinya.
            </CardDescription>
          </div>
          <Button asChild size="sm" variant="outline">
            <Link to="/admin/versi">Semua Versi</Link>
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          {versionsQuery.isLoading ? (
            <div className="space-y-2 p-5">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : recentVersions.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-5 py-10 text-center">
              <Layers aria-hidden="true" className="size-7 text-muted-foreground" />
              <p className="text-sm font-medium">Belum ada versi dataset tersimpan.</p>
              <p className="text-xs text-muted-foreground">
                Mulai unggah berkas mentah BPS dan Bapanas untuk membuat versi Draf pertama.
              </p>
            </div>
          ) : (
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
                    <TableHead className="pr-5 text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentVersions.map((v) => {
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
                        <TableCell className="pr-5 text-right">
                          <Button asChild size="xs" variant="outline">
                            <Link to={`/admin/versi/${v.id}`}>
                              <Eye aria-hidden="true" className="size-3.5" />
                              Detail
                            </Link>
                          </Button>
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

      <Card className="gap-0 overflow-hidden py-0 shadow-none">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b px-5 py-4">
          <div className="space-y-0.5">
            <CardTitle className="font-display text-base font-semibold tracking-[-0.015em]">
              5 Aktivitas Terbaru
            </CardTitle>
            <CardDescription>Catatan audit terbaru di sistem admin.</CardDescription>
          </div>
          <Button asChild size="sm" variant="outline">
            <Link to="/admin/log">Lihat Semua</Link>
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          {auditQuery.isLoading ? (
            <div className="space-y-2 p-5">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : auditQuery.error ? (
            <div className="p-5">
              <Alert variant="destructive">
                <AlertCircle aria-hidden="true" />
                <AlertTitle>Gagal memuat log aktivitas</AlertTitle>
                <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    {auditQuery.error instanceof Error
                      ? auditQuery.error.message
                      : "Terjadi kesalahan saat mengambil log aktivitas."}
                  </span>
                  <Button onClick={() => void auditQuery.refetch()} size="sm" variant="outline">
                    Coba Lagi
                  </Button>
                </AlertDescription>
              </Alert>
            </div>
          ) : recentLogs.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-muted-foreground">
              Belum ada aktivitas yang tercatat.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-5">Waktu</TableHead>
                    <TableHead>Admin</TableHead>
                    <TableHead>Aksi</TableHead>
                    <TableHead className="pr-5">Entitas</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentLogs.map((log) => {
                    const meta = AUDIT_ACTION_META[log.action]
                    const actorLabel = log.actor_nama || log.actor || "Sistem"
                    const actionLabel = meta?.label ?? log.action
                    const entityLabel = log.entity
                      ? log.entity_id
                        ? `${log.entity} · ${log.entity_id}`
                        : log.entity
                      : log.entity_id || "—"
                    return (
                      <TableRow key={String(log.id)}>
                        <TableCell className="pl-5 whitespace-nowrap text-xs text-muted-foreground tabular-nums">
                          {formatTanggalWaktuId(log.created_at)}
                        </TableCell>
                        <TableCell className="text-sm font-medium" title={actorLabel}>
                          <div className="max-w-[200px] truncate">{actorLabel}</div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            className={cn("max-w-[160px]", meta?.badgeClass)}
                            title={actionLabel}
                            variant="outline"
                          >
                            <span className="min-w-0 truncate">{actionLabel}</span>
                          </Badge>
                        </TableCell>
                        <TableCell
                          className="pr-5 font-mono text-xs text-muted-foreground"
                          title={log.entity || log.entity_id ? entityLabel : undefined}
                        >
                          <div className="max-w-[200px] truncate">{entityLabel}</div>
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
    </div>
  )
}
