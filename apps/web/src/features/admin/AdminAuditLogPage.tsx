import { Fragment, useState } from "react"
import { AlertCircle, ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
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
import {
  AUDIT_ACTIONS,
  AUDIT_ACTION_META,
  useAdminAuditLog,
} from "@/features/admin/adminData"
import { formatTanggalWaktuId } from "@/features/data/dataTransparencyData"
import { formatAngka } from "@/lib/format"
import { cn } from "@/lib/utils"

const PAGE_LIMIT = 25

function formatDetailJson(detail: unknown): string {
  if (detail === null || detail === undefined) return "Tidak ada rincian JSON."
  if (typeof detail === "string") return detail
  try {
    return JSON.stringify(detail, null, 2)
  } catch {
    return String(detail)
  }
}

export function AdminAuditLogPage() {
  const [actionFilter, setActionFilter] = useState("")
  const [actorInput, setActorInput] = useState("")
  const [actorFilter, setActorFilter] = useState("")
  const [page, setPage] = useState(1)
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({})

  const auditQuery = useAdminAuditLog({
    action: actionFilter || undefined,
    actor: actorFilter || undefined,
    page,
    limit: PAGE_LIMIT,
  })

  const items = auditQuery.data?.items ?? []
  const total = auditQuery.data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / PAGE_LIMIT))

  function toggleRow(rowKey: string) {
    setExpandedIds((prev) => ({ ...prev, [rowKey]: !prev[rowKey] }))
  }

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="font-display text-2xl leading-[1.2] font-bold tracking-[-0.02em] sm:text-[1.75rem]">
          Log Aktivitas Admin
        </h1>
        <p className="text-sm text-muted-foreground">
          Catatan audit bersifat insert-only (tidak dapat diubah atau dihapus) untuk seluruh aksi
          pengelolaan dataset dan konten.
        </p>
      </header>

      <Card className="shadow-none" density="compact">
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <span className="text-xs font-medium text-muted-foreground">
              Saring Menurut Jenis Aksi
            </span>
            <div aria-label="Filter jenis aksi audit" className="flex flex-wrap gap-2" role="group">
              <button
                aria-pressed={actionFilter === ""}
                className={cn(
                  "inline-flex min-h-9 items-center rounded-full border px-4 py-1.5 text-xs font-medium transition-colors duration-150",
                  actionFilter === ""
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-secondary/60 text-secondary-foreground hover:bg-accent hover:text-accent-foreground",
                )}
                onClick={() => {
                  setActionFilter("")
                  setPage(1)
                }}
                type="button"
              >
                Semua Aksi
              </button>
              {AUDIT_ACTIONS.map((action) => {
                const active = actionFilter === action
                const label = AUDIT_ACTION_META[action]?.label ?? action
                return (
                  <button
                    key={action}
                    aria-pressed={active}
                    className={cn(
                      "inline-flex min-h-9 items-center rounded-full border px-4 py-1.5 text-xs font-medium transition-colors duration-150",
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-secondary/60 text-secondary-foreground hover:bg-accent hover:text-accent-foreground",
                    )}
                    onClick={() => {
                      setActionFilter(action)
                      setPage(1)
                    }}
                    type="button"
                  >
                    {label}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-3 border-t pt-4">
            <div className="w-full min-w-0 space-y-1.5 sm:flex-1 sm:max-w-sm">
              <Label className="text-xs text-muted-foreground" htmlFor="log-actor">
                Filter Admin / Aktor
              </Label>
              <div className="flex gap-2">
                <Input
                  className="min-w-0"
                  id="log-actor"
                  maxLength={254}
                  onChange={(e) => setActorInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault()
                      setActorFilter(actorInput.trim())
                      setPage(1)
                    }
                  }}
                  placeholder="UUID atau nama admin"
                  value={actorInput}
                />
                <Button
                  onClick={() => {
                    setActorFilter(actorInput.trim())
                    setPage(1)
                  }}
                  type="button"
                  variant="outline"
                >
                  Terapkan
                </Button>
              </div>
            </div>

            <Button
              disabled={!actionFilter && !actorFilter && !actorInput}
              onClick={() => {
                setActionFilter("")
                setActorInput("")
                setActorFilter("")
                setPage(1)
              }}
              type="button"
              variant="outline"
            >
              Reset Filter
            </Button>
          </div>
        </CardContent>
      </Card>

      {auditQuery.error ? (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>Gagal memuat log aktivitas</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>
              {auditQuery.error instanceof Error
                ? auditQuery.error.message
                : "Terjadi kesalahan saat mengambil log."}
            </span>
            <Button onClick={() => void auditQuery.refetch()} size="sm" variant="outline">
              Coba Lagi
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      <Card className="overflow-hidden shadow-none" density="flush">
        <CardHeader className="border-b">
          <CardTitle className="font-display text-base font-semibold tracking-[-0.015em]">
            Riwayat Aksi
          </CardTitle>
          <CardDescription className="tabular-nums">
            {auditQuery.isLoading
              ? "Memuat catatan log..."
              : `Menampilkan ${formatAngka(items.length)} dari total ${formatAngka(total)} entri.`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {auditQuery.isLoading ? (
            <div className="space-y-2 p-5">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : items.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-muted-foreground">
              Tidak ada log yang cocok dengan filter saat ini.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-5">Waktu</TableHead>
                    <TableHead>Admin</TableHead>
                    <TableHead>Aksi</TableHead>
                    <TableHead>Entitas &amp; ID Target</TableHead>
                    <TableHead className="pr-5 text-right">Detail</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item) => {
                    const rowKey = String(item.id)
                    const isExpanded = Boolean(expandedIds[rowKey])
                    const meta = AUDIT_ACTION_META[item.action]
                    const actorName = item.actor_nama || "Admin"
                    const actionLabel = meta?.label ?? item.action
                    const entityText = item.entity
                      ? item.entity_id
                        ? `${item.entity} · ${item.entity_id}`
                        : item.entity
                      : item.entity_id || "—"
                    return (
                      <Fragment key={rowKey}>
                        <TableRow>
                          <TableCell className="pl-5 whitespace-nowrap text-xs text-muted-foreground tabular-nums">
                            {formatTanggalWaktuId(item.created_at)}
                          </TableCell>
                          <TableCell>
                            <div
                              className="max-w-[200px] truncate text-sm font-medium"
                              title={actorName}
                            >
                              {actorName}
                            </div>
                            {item.actor ? (
                              <div
                                className="max-w-[200px] truncate font-mono text-[11px] text-muted-foreground"
                                title={item.actor}
                              >
                                {item.actor}
                              </div>
                            ) : null}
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
                          <TableCell className="font-mono text-xs">
                            <div
                              className="max-w-[200px] truncate"
                              title={item.entity || item.entity_id ? entityText : undefined}
                            >
                              {item.entity ? (
                                <>
                                  <span>{item.entity}</span>
                                  {item.entity_id ? (
                                    <span className="text-muted-foreground">
                                      {" "}
                                      · {item.entity_id}
                                    </span>
                                  ) : null}
                                </>
                              ) : item.entity_id ? (
                                <span className="text-muted-foreground">{item.entity_id}</span>
                              ) : (
                                <span className="text-muted-foreground">—</span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="pr-5 text-right">
                            <Button
                              aria-expanded={isExpanded}
                              onClick={() => toggleRow(rowKey)}
                              size="sm"
                              type="button"
                              variant="ghost"
                            >
                              {isExpanded ? (
                                <>
                                  Tutup
                                  <ChevronUp aria-hidden="true" className="size-3.5" />
                                </>
                              ) : (
                                <>
                                  JSON
                                  <ChevronDown aria-hidden="true" className="size-3.5" />
                                </>
                              )}
                            </Button>
                          </TableCell>
                        </TableRow>
                        {isExpanded ? (
                          <TableRow className="bg-muted/30 hover:bg-muted/30">
                            <TableCell className="px-5 py-3" colSpan={5}>
                              <pre className="max-h-72 overflow-auto rounded-lg border bg-background p-3 font-mono text-xs whitespace-pre-wrap break-all [overflow-wrap:anywhere]">
                                {formatDetailJson(item.detail)}
                              </pre>
                            </TableCell>
                          </TableRow>
                        ) : null}
                      </Fragment>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t px-5 py-3">
            <p className="text-xs text-muted-foreground tabular-nums">
              Halaman {formatAngka(page)} dari {formatAngka(totalPages)}
            </p>
            <div className="flex gap-2">
              <Button
                disabled={page <= 1 || auditQuery.isLoading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                size="sm"
                type="button"
                variant="outline"
              >
                <ChevronLeft aria-hidden="true" className="size-4" />
                Sebelumnya
              </Button>
              <Button
                disabled={page >= totalPages || auditQuery.isLoading}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                size="sm"
                type="button"
                variant="outline"
              >
                Berikutnya
                <ChevronRight aria-hidden="true" className="size-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
