import { useState, type ChangeEvent, type DragEvent } from "react"
import { useQueryClient } from "@tanstack/react-query"
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ExternalLink,
  FileSpreadsheet,
  Loader2,
  RotateCcw,
  Save,
  ShieldCheck,
  UploadCloud,
  X,
  XCircle,
} from "lucide-react"
import { Link } from "react-router-dom"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import {
  invalidateDatasetQueries,
  VALIDATION_STYLE,
  type AdminCreateVersionResponse,
  type AdminValidateResponse,
  type AdminVersionItem,
} from "@/features/admin/adminData"
import {
  formatValidationDetail,
  type ValidationRuleItem,
  type ValidationRuleStatus,
} from "@/features/data/dataTransparencyData"
import { ApiError, apiPostForm } from "@/lib/api"
import { formatAngka, formatJiwa, formatKm, formatPersen, formatTon } from "@/lib/format"
import { tampilanStatus } from "@/lib/status"
import { cn } from "@/lib/utils"

const MAX_UPLOAD_BYTES = 2 * 1024 * 1024
const ACCEPTED_EXTENSIONS = [".csv", ".txt"]

type WizardStep = 1 | 2 | 3

type FileSlotKey = "produksi" | "penduduk" | "konsumsi" | "referensi"

const FILE_SLOTS: Array<{
  key: FileSlotKey
  label: string
  required: boolean
  hint: string
}> = [
  {
    key: "produksi",
    label: "Data Produksi Padi & Beras (BPS)",
    required: true,
    hint: "Berkas .csv atau .txt berisi produksi padi (GKG) / beras per provinsi beserta baris total Indonesia.",
  },
  {
    key: "penduduk",
    label: "Data Penduduk (BPS SUPAS)",
    required: true,
    hint: "Berkas .csv atau .txt berisi jumlah penduduk per provinsi beserta baris total Indonesia.",
  },
  {
    key: "konsumsi",
    label: "Data Konsumsi Beras per Kapita (Bapanas)",
    required: true,
    hint: "Berkas .csv atau .txt berisi konsumsi beras kg/kapita/tahun per provinsi.",
  },
  {
    key: "referensi",
    label: "Referensi Provinsi & Titik Pusat",
    required: false,
    hint: "Opsional. Kosongkan untuk memakai tabel referensi 38 provinsi yang tersimpan di sistem.",
  },
]

const STEP_LABELS: Array<{ step: WizardStep; title: string }> = [
  { step: 1, title: "Pilih Berkas & Tahun" },
  { step: 2, title: "Hasil Validasi" },
  { step: 3, title: "Simpan Draf & Pratinjau" },
]

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function isAllowedFile(file: File): boolean {
  const lower = file.name.toLowerCase()
  return ACCEPTED_EXTENSIONS.some((ext) => lower.endsWith(ext))
}

function filterRuleItems(value: unknown): ValidationRuleItem[] {
  if (!Array.isArray(value)) return []
  return value.filter(
    (item): item is ValidationRuleItem =>
      typeof item === "object" && item !== null && "kode" in item && "label" in item,
  )
}

function extractValidationRulesFromDetails(details: unknown): ValidationRuleItem[] {
  if (!details || typeof details !== "object") return []
  if (Array.isArray(details)) return filterRuleItems(details)
  const record = details as { aturan?: unknown; validasi?: { aturan?: unknown } | null }
  const direct = filterRuleItems(record.aturan)
  if (direct.length > 0) return direct
  if (record.validasi && typeof record.validasi === "object") {
    return filterRuleItems(record.validasi.aturan)
  }
  return []
}

function RuleStatusBadge({ status }: { status: ValidationRuleStatus }) {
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

export function AdminUploadWizardPage() {
  const queryClient = useQueryClient()

  const [step, setStep] = useState<WizardStep>(1)
  const [tahunInput, setTahunInput] = useState("2025")
  const [notes, setNotes] = useState("")
  const [files, setFiles] = useState<Record<FileSlotKey, File | null>>({
    produksi: null,
    penduduk: null,
    konsumsi: null,
    referensi: null,
  })
  const [fileErrors, setFileErrors] = useState<Partial<Record<FileSlotKey, string>>>({})
  const [dragOverSlot, setDragOverSlot] = useState<FileSlotKey | null>(null)

  const [validating, setValidating] = useState(false)
  const [validateError, setValidateError] = useState<{
    message: string
    code?: string
    failedRules: ValidationRuleItem[]
    rawDetails?: unknown
  } | null>(null)
  const [validateResult, setValidateResult] = useState<AdminValidateResponse | null>(null)

  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [createdVersion, setCreatedVersion] = useState<AdminVersionItem | null>(null)

  const parsedTahun = Number(tahunInput)
  const isTahunValid =
    Number.isInteger(parsedTahun) && parsedTahun >= 2000 && parsedTahun <= 2100
  const hasRequiredFiles = Boolean(files.produksi && files.penduduk && files.konsumsi)
  const hasFileErrors = Object.values(fileErrors).some(Boolean)
  const isStep1Valid = isTahunValid && notes.trim().length > 0 && hasRequiredFiles && !hasFileErrors

  function applySelectedFile(key: FileSlotKey, selected: File | null) {
    setValidateResult(null)
    setValidateError(null)
    setSaveError(null)
    setCreatedVersion(null)

    if (!selected) {
      setFiles((prev) => ({ ...prev, [key]: null }))
      setFileErrors((prev) => ({ ...prev, [key]: undefined }))
      return
    }

    if (!isAllowedFile(selected)) {
      setFiles((prev) => ({ ...prev, [key]: null }))
      setFileErrors((prev) => ({
        ...prev,
        [key]: `Format "${selected.name}" tidak didukung. Gunakan berkas .csv atau .txt.`,
      }))
      return
    }

    if (selected.size > MAX_UPLOAD_BYTES) {
      setFiles((prev) => ({ ...prev, [key]: null }))
      setFileErrors((prev) => ({
        ...prev,
        [key]: `Ukuran berkas ${formatFileSize(selected.size)} melebihi batas maksimal 2 MB.`,
      }))
      return
    }

    setFiles((prev) => ({ ...prev, [key]: selected }))
    setFileErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  function handleFileChange(key: FileSlotKey, event: ChangeEvent<HTMLInputElement>) {
    applySelectedFile(key, event.target.files?.[0] ?? null)
    event.target.value = ""
  }

  function handleDrop(key: FileSlotKey, event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setDragOverSlot(null)
    const dropped = event.dataTransfer.files?.[0] ?? null
    if (dropped) {
      applySelectedFile(key, dropped)
    }
  }

  function buildFormData(includeNotes: boolean): FormData {
    const formData = new FormData()
    formData.append("tahun", String(parsedTahun))
    if (includeNotes) {
      formData.append("notes", notes.trim())
    }
    if (files.produksi) formData.append("produksi", files.produksi)
    if (files.penduduk) formData.append("penduduk", files.penduduk)
    if (files.konsumsi) formData.append("konsumsi", files.konsumsi)
    if (files.referensi) formData.append("referensi", files.referensi)
    return formData
  }

  async function runValidation() {
    if (!isStep1Valid) return
    setValidating(true)
    setValidateError(null)
    setValidateResult(null)
    setSaveError(null)

    try {
      const res = await apiPostForm<AdminValidateResponse>(
        "/admin/versions/validate",
        buildFormData(false),
      )
      setValidateResult(res)
    } catch (err) {
      if (err instanceof ApiError) {
        const failedRules = extractValidationRulesFromDetails(err.details)
        setValidateError({
          message: err.message,
          code: err.code,
          failedRules,
          rawDetails: err.details,
        })
      } else {
        setValidateError({
          message: err instanceof Error ? err.message : "Gagal memvalidasi berkas.",
          failedRules: [],
        })
      }
    } finally {
      setValidating(false)
    }
  }

  async function handleSaveDraft() {
    if (!validateResult?.validasi.lulus) return
    setSaving(true)
    setSaveError(null)

    try {
      const res = await apiPostForm<AdminCreateVersionResponse>(
        "/admin/versions",
        buildFormData(true),
      )
      await invalidateDatasetQueries(queryClient, parsedTahun)
      setCreatedVersion(res.version)
      toast.success(
        `Draf Tahun ${res.version.tahun} v${res.version.version_no} berhasil disimpan.`,
      )
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Gagal menyimpan versi draf ke server."
      setSaveError(msg)
      toast.error(msg)
    } finally {
      setSaving(false)
    }
  }

  function handleResetWizard() {
    setStep(1)
    setNotes("")
    setFiles({ produksi: null, penduduk: null, konsumsi: null, referensi: null })
    setFileErrors({})
    setValidateResult(null)
    setValidateError(null)
    setSaveError(null)
    setCreatedVersion(null)
  }

  const ringkasan = validateResult?.ringkasan

  return (
    <div className="space-y-6">
      <header className="space-y-3">
        <Button asChild size="sm" variant="outline">
          <Link to="/admin/versi">
            <ArrowLeft aria-hidden="true" className="size-4" />
            Kembali ke Daftar Versi
          </Link>
        </Button>
        <div className="space-y-1">
          <h1 className="font-display text-2xl leading-[1.2] font-bold tracking-[-0.02em] sm:text-[1.75rem]">
            Unggah &amp; Validasi Versi Baru
          </h1>
          <p className="text-sm text-muted-foreground">
            Validasi berkas mentah BPS dan Bapanas (.csv atau .txt, maks. 2 MB per berkas) sebelum
            menyimpannya sebagai versi Draf.
          </p>
        </div>
      </header>

      <ol aria-label="Tahapan unggah dataset" className="grid gap-3 sm:grid-cols-3">
        {STEP_LABELS.map((item) => {
          const isCurrent = step === item.step
          const isDone = step > item.step || (item.step === 3 && Boolean(createdVersion))
          return (
            <li
              key={item.step}
              aria-current={isCurrent ? "step" : undefined}
              className={cn(
                "flex min-w-0 items-center gap-3 rounded-xl border px-4 py-3 text-sm transition-colors duration-150",
                isCurrent && "border-primary bg-primary/8 font-semibold text-foreground",
                isDone && "border-status-surplus/40 bg-status-surplus/8 text-foreground",
                !isCurrent && !isDone && "bg-card text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums",
                  isCurrent && "bg-primary text-primary-foreground",
                  isDone && "bg-status-surplus text-primary-foreground",
                  !isCurrent && !isDone && "bg-muted text-muted-foreground",
                )}
              >
                {isDone ? <Check aria-hidden="true" className="size-3.5" /> : item.step}
              </span>
              <span className="truncate" title={item.title}>
                {item.title}
              </span>
            </li>
          )
        })}
      </ol>

      {step === 1 ? (
        <Card className="shadow-none">
          <CardHeader>
            <CardTitle className="font-display text-base font-semibold tracking-[-0.015em]">
              1. Pilih Berkas &amp; Tahun Dataset
            </CardTitle>
            <CardDescription>
              Lengkapi tahun, catatan perubahan, serta 3 berkas wajib (produksi, penduduk, konsumsi)
              dan 1 berkas referensi opsional. Format yang diterima: .csv atau .txt, maksimal 2 MB
              per berkas.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-[180px_1fr]">
              <div className="min-w-0 space-y-1.5">
                <Label htmlFor="wizard-tahun">Tahun Dataset</Label>
                <Input
                  id="wizard-tahun"
                  max={2100}
                  min={2000}
                  onChange={(e) => {
                    setTahunInput(e.target.value)
                    setValidateResult(null)
                    setValidateError(null)
                  }}
                  required
                  type="number"
                  value={tahunInput}
                />
                {!isTahunValid ? (
                  <p className="text-xs text-destructive">
                    Masukkan tahun antara 2000 hingga 2100.
                  </p>
                ) : null}
              </div>

              <div className="min-w-0 space-y-1.5">
                <Label htmlFor="wizard-notes">Catatan Perubahan (Wajib)</Label>
                <Textarea
                  id="wizard-notes"
                  maxLength={1000}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Contoh: Pemutakhiran angka produksi padi BPS 2025 dan konsumsi Bapanas"
                  required
                  rows={2}
                  value={notes}
                />
                {notes.trim().length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Catatan perubahan wajib diisi untuk jejak audit sebelum validasi.
                  </p>
                ) : null}
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {FILE_SLOTS.map((slot) => {
                const selected = files[slot.key]
                const err = fileErrors[slot.key]
                const isDragActive = dragOverSlot === slot.key

                return (
                  <div
                    key={slot.key}
                    className={cn(
                      "flex min-w-0 flex-col justify-between gap-3 rounded-xl border border-dashed p-4 transition-colors duration-150",
                      isDragActive && "border-primary bg-primary/5",
                      err && "border-destructive bg-destructive/5",
                      !isDragActive && !err && selected && "border-status-surplus/50 bg-status-surplus/5",
                      !isDragActive && !err && !selected && "border-border bg-muted/20",
                    )}
                    onDragLeave={() => setDragOverSlot(null)}
                    onDragOver={(e) => {
                      e.preventDefault()
                      setDragOverSlot(slot.key)
                    }}
                    onDrop={(e) => handleDrop(slot.key, e)}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <Label className="min-w-0 text-sm font-semibold" htmlFor={`file-${slot.key}`}>
                          {slot.label}
                        </Label>
                        <Badge variant={slot.required ? "default" : "secondary"}>
                          {slot.required ? "Wajib" : "Opsional"}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">{slot.hint}</p>
                    </div>

                    <div className="min-w-0 space-y-2">
                      {selected ? (
                        <div className="flex min-w-0 items-center justify-between gap-2 rounded-lg border bg-card px-3 py-2 text-xs">
                          <div className="flex min-w-0 items-center gap-2 text-status-surplus-fg">
                            <FileSpreadsheet aria-hidden="true" className="size-4 shrink-0" />
                            <span className="truncate font-medium" title={selected.name}>
                              {selected.name}
                            </span>
                            <span className="shrink-0 text-muted-foreground tabular-nums">
                              ({formatFileSize(selected.size)})
                            </span>
                          </div>
                          <Button
                            aria-label={`Hapus berkas ${slot.label}`}
                            className="shrink-0"
                            onClick={() => applySelectedFile(slot.key, null)}
                            size="icon-sm"
                            type="button"
                            variant="ghost"
                          >
                            <X aria-hidden="true" className="size-3.5" />
                          </Button>
                        </div>
                      ) : (
                        <label
                          className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border bg-card px-3 py-4 text-center text-xs text-muted-foreground transition-colors duration-150 hover:border-primary/50 hover:text-foreground"
                          htmlFor={`file-${slot.key}`}
                        >
                          <UploadCloud aria-hidden="true" className="size-5 text-primary" />
                          <span className="font-medium text-foreground">
                            Seret berkas ke sini atau klik untuk memilih
                          </span>
                          <span>Format .csv / .txt · Maksimal 2 MB</span>
                        </label>
                      )}

                      <input
                        accept=".csv,.txt"
                        aria-invalid={Boolean(err)}
                        className="sr-only"
                        id={`file-${slot.key}`}
                        onChange={(e) => handleFileChange(slot.key, e)}
                        type="file"
                      />

                      {err ? (
                        <p className="text-xs font-medium text-destructive [overflow-wrap:anywhere]">
                          {err}
                        </p>
                      ) : null}
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
              <p className="text-xs text-muted-foreground">
                Validasi berjalan secara dry-run tanpa mengubah data publik maupun database.
              </p>
              <Button
                disabled={!isStep1Valid}
                onClick={() => {
                  setStep(2)
                  void runValidation()
                }}
                type="button"
              >
                Validasi Berkas
                <ShieldCheck aria-hidden="true" className="size-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {step === 2 ? (
        <Card className="shadow-none">
          <CardHeader>
            <CardTitle className="font-display text-base font-semibold tracking-[-0.015em]">
              2. Hasil Validasi Data (Dry-Run)
            </CardTitle>
            <CardDescription>
              Server mem-parse berkas, menghitung 38 provinsi dan rekomendasi alokasi, serta
              menjalankan 5 aturan validasi tanpa menyimpan ke database.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {validating ? (
              <div className="flex items-center gap-3 rounded-xl border bg-muted/20 p-6">
                <Loader2 aria-hidden="true" className="size-5 animate-spin text-primary" />
                <div>
                  <p className="font-medium">Memvalidasi dan menghitung pratinjau...</p>
                  <p className="text-xs text-muted-foreground">
                    Memeriksa 38 provinsi, agregat BPS, nilai valid, dan perubahan antar-versi.
                  </p>
                </div>
              </div>
            ) : null}

            {validateError ? (
              <div className="space-y-4">
                <Alert variant="destructive">
                  <AlertCircle aria-hidden="true" />
                  <AlertTitle>
                    {validateError.code === "VALIDATION_FAILED"
                      ? "Validasi Data Gagal (422)"
                      : validateError.code === "FILE_TOO_LARGE"
                        ? "Ukuran Berkas Melebihi Batas (413)"
                        : "Validasi Gagal"}
                  </AlertTitle>
                  <AlertDescription className="space-y-2">
                    <p className="[overflow-wrap:anywhere]">{validateError.message}</p>
                    {validateError.failedRules.length === 0 && validateError.rawDetails ? (
                      <pre className="mt-2 max-h-48 overflow-auto rounded-md border bg-background p-3 font-mono text-xs whitespace-pre-wrap break-all text-foreground">
                        {typeof validateError.rawDetails === "string"
                          ? validateError.rawDetails
                          : JSON.stringify(validateError.rawDetails, null, 2)}
                      </pre>
                    ) : null}
                  </AlertDescription>
                </Alert>

                {validateError.failedRules.length > 0 ? (
                  <div className="divide-y rounded-xl border">
                    {validateError.failedRules.map((rule) => {
                      const formatted = formatValidationDetail(rule)
                      return (
                        <div key={rule.kode} className="space-y-2 p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="font-medium">{rule.label}</p>
                              <p className="font-mono text-xs text-muted-foreground">
                                {rule.kode}
                              </p>
                            </div>
                            <RuleStatusBadge status={rule.status} />
                          </div>
                          <p className="text-sm text-muted-foreground [overflow-wrap:anywhere]">
                            {formatted.summary}
                          </p>
                          {formatted.rows.length > 0 ? (
                            <dl className="grid gap-1.5 rounded-lg bg-muted/40 p-2.5 text-xs sm:grid-cols-2">
                              {formatted.rows.map((row) => (
                                <div key={row.label} className="flex min-w-0 justify-between gap-2">
                                  <dt className="min-w-0 text-muted-foreground [overflow-wrap:anywhere]">
                                    {row.label}
                                  </dt>
                                  <dd
                                    className={cn(
                                      "min-w-0 text-right [overflow-wrap:anywhere]",
                                      row.mono
                                        ? "font-mono tabular-nums"
                                        : "font-medium tabular-nums",
                                    )}
                                  >
                                    {row.value}
                                  </dd>
                                </div>
                              ))}
                            </dl>
                          ) : null}
                        </div>
                      )
                    })}
                  </div>
                ) : null}
              </div>
            ) : null}

            {validateResult ? (
              <div className="space-y-4">
                <Alert variant={validateResult.validasi.lulus ? "default" : "destructive"}>
                  {validateResult.validasi.lulus ? (
                    <CheckCircle2 aria-hidden="true" className="text-status-surplus-fg" />
                  ) : (
                    <XCircle aria-hidden="true" />
                  )}
                  <AlertTitle>
                    {validateResult.validasi.lulus
                      ? "Seluruh Aturan Wajib Validasi Lulus"
                      : "Validasi Belum Lulus"}
                  </AlertTitle>
                  <AlertDescription className="tabular-nums">
                    {validateResult.validasi.lulus
                      ? `Ditemukan ${formatAngka(validateResult.pratinjau.length)} provinsi dan ${formatAngka(validateResult.rekomendasi.length)} rekomendasi distribusi.`
                      : "Perbaiki berkas yang gagal aturan sebelum melanjutkan ke penyimpanan draf."}
                  </AlertDescription>
                </Alert>

                <div className="divide-y rounded-xl border">
                  {validateResult.validasi.aturan.map((rule) => {
                    const formatted = formatValidationDetail(rule)
                    return (
                      <div key={rule.kode} className="space-y-2 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="font-medium">{rule.label}</p>
                            <p className="font-mono text-xs text-muted-foreground">{rule.kode}</p>
                          </div>
                          <RuleStatusBadge status={rule.status} />
                        </div>
                        <p className="text-sm text-muted-foreground [overflow-wrap:anywhere]">
                          {formatted.summary}
                        </p>
                        {formatted.rows.length > 0 ? (
                          <dl className="grid gap-1.5 rounded-lg bg-muted/40 p-2.5 text-xs sm:grid-cols-2">
                            {formatted.rows.map((row) => (
                              <div key={row.label} className="flex min-w-0 justify-between gap-2">
                                <dt className="min-w-0 text-muted-foreground [overflow-wrap:anywhere]">
                                  {row.label}
                                </dt>
                                <dd
                                  className={cn(
                                    "min-w-0 text-right [overflow-wrap:anywhere]",
                                    row.mono
                                      ? "font-mono tabular-nums"
                                      : "font-medium tabular-nums",
                                  )}
                                >
                                  {row.value}
                                </dd>
                              </div>
                            ))}
                          </dl>
                        ) : null}
                      </div>
                    )
                  })}
                </div>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4">
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => setStep(1)} type="button" variant="outline">
                  <ArrowLeft aria-hidden="true" className="size-4" />
                  Ubah Berkas
                </Button>
                <Button
                  disabled={validating}
                  onClick={() => void runValidation()}
                  type="button"
                  variant="secondary"
                >
                  <RotateCcw aria-hidden="true" className="size-4" />
                  Ulangi Validasi
                </Button>
              </div>
              <Button
                disabled={!validateResult?.validasi.lulus || validating}
                onClick={() => setStep(3)}
                type="button"
              >
                Lanjut ke Pratinjau &amp; Simpan
                <ArrowRight aria-hidden="true" className="size-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {step === 3 && validateResult ? (
        <div className="space-y-6">
          {createdVersion ? (
            <Alert>
              <CheckCircle2 aria-hidden="true" className="text-status-surplus-fg" />
              <AlertTitle>
                Draf Tahun {createdVersion.tahun} (v{createdVersion.version_no}) Berhasil Disimpan
              </AlertTitle>
              <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
                <span>
                  Versi baru tersimpan dengan status Draf dan belum tampil di situs publik hingga
                  dipublikasikan.
                </span>
                <div className="flex flex-wrap gap-2">
                  <Button asChild size="sm">
                    <Link to={`/admin/versi/${createdVersion.id}`}>
                      Buka Detail Versi Draf
                      <ExternalLink aria-hidden="true" className="size-3.5" />
                    </Link>
                  </Button>
                  <Button onClick={handleResetWizard} size="sm" variant="outline">
                    Unggah Versi Lain
                  </Button>
                </div>
              </AlertDescription>
            </Alert>
          ) : null}

          {saveError ? (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertTitle>Gagal Menyimpan Draf</AlertTitle>
              <AlertDescription className="[overflow-wrap:anywhere]">{saveError}</AlertDescription>
            </Alert>
          ) : null}

          <Card className="shadow-none">
            <CardHeader>
              <CardTitle className="font-display text-base font-semibold tracking-[-0.015em]">
                3. Pratinjau Hasil Hitung &amp; Simpan Draf
              </CardTitle>
              <CardDescription
                className="line-clamp-2 tabular-nums [overflow-wrap:anywhere]"
                title={`Tahun ${parsedTahun} · Catatan: ${notes.trim()}`}
              >
                Tahun {parsedTahun} · Catatan: {notes.trim()}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {ringkasan ? (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="min-w-0 rounded-xl bg-muted/25 p-4">
                    <p className="text-xs text-muted-foreground">Produksi Beras Nasional</p>
                    <p className="mt-1 text-lg font-semibold tabular-nums">
                      {formatTon(ringkasan.produksi_beras_ton)}
                    </p>
                  </div>
                  <div className="min-w-0 rounded-xl bg-muted/25 p-4">
                    <p className="text-xs text-muted-foreground">Kebutuhan Beras Nasional</p>
                    <p className="mt-1 text-lg font-semibold tabular-nums">
                      {formatTon(ringkasan.kebutuhan_beras_ton)}
                    </p>
                  </div>
                  <div className="min-w-0 rounded-xl bg-muted/25 p-4">
                    <p className="text-xs text-muted-foreground">Neraca Beras</p>
                    <p className="mt-1 text-lg font-semibold tabular-nums">
                      {formatTon(ringkasan.rice_balance_ton)}
                    </p>
                  </div>
                  <div className="min-w-0 rounded-xl bg-muted/25 p-4">
                    <p className="text-xs text-muted-foreground">Rasio &amp; Status Provinsi</p>
                    <p className="mt-1 text-lg font-semibold tabular-nums">
                      {ringkasan.rasio_swasembada !== undefined &&
                      ringkasan.rasio_swasembada !== null
                        ? formatAngka(ringkasan.rasio_swasembada, 3)
                        : "—"}
                    </p>
                    {ringkasan.jumlah_status ? (
                      <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                        Surplus {formatAngka(ringkasan.jumlah_status.surplus)} · Seimbang{" "}
                        {formatAngka(ringkasan.jumlah_status.balanced)} · Defisit{" "}
                        {formatAngka(ringkasan.jumlah_status.defisit)}
                      </p>
                    ) : null}
                  </div>
                </div>
              ) : null}

              <Tabs className="gap-4" defaultValue="provinces">
                <TabsList>
                  <TabsTrigger className="tabular-nums" value="provinces">
                    Pratinjau Provinsi ({formatAngka(validateResult.pratinjau.length)})
                  </TabsTrigger>
                  <TabsTrigger className="tabular-nums" value="recommendations">
                    Rekomendasi Distribusi ({formatAngka(validateResult.rekomendasi.length)})
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="provinces">
                  {validateResult.pratinjau.length === 0 ? (
                    <div className="rounded-xl border bg-card py-10 text-center text-sm text-muted-foreground">
                      Tidak ada baris provinsi pada hasil pratinjau.
                    </div>
                  ) : (
                    <div className="isolate z-0 max-h-[440px] overflow-auto rounded-xl border">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="pl-4">Kode</TableHead>
                            <TableHead>Provinsi</TableHead>
                            <TableHead className="text-right">Penduduk</TableHead>
                            <TableHead className="text-right">Konsumsi</TableHead>
                            <TableHead className="text-right">Produksi Beras</TableHead>
                            <TableHead className="text-right">Kebutuhan</TableHead>
                            <TableHead className="text-right">Neraca Beras</TableHead>
                            <TableHead className="text-right">Rasio</TableHead>
                            <TableHead className="pr-4">Status</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {validateResult.pratinjau.map((row) => {
                            const st = tampilanStatus(row.status)
                            return (
                              <TableRow key={row.kode_bps}>
                                <TableCell className="pl-4 font-mono text-xs">
                                  {row.kode_bps}
                                </TableCell>
                                <TableCell className="font-medium">
                                  <div
                                    className="max-w-[200px] whitespace-normal line-clamp-2 [overflow-wrap:anywhere]"
                                    title={row.provinsi}
                                  >
                                    {row.provinsi}
                                  </div>
                                </TableCell>
                                <TableCell className="text-right tabular-nums">
                                  {formatJiwa(row.penduduk_jiwa)}
                                </TableCell>
                                <TableCell className="text-right tabular-nums">
                                  {formatAngka(row.konsumsi_kg_kapita_tahun, 1)} kg/kap/thn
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
                                <TableCell className="pr-4">
                                  <Badge className={st.kelas} variant="outline">
                                    {st.label}
                                  </Badge>
                                </TableCell>
                              </TableRow>
                            )
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="recommendations">
                  {validateResult.rekomendasi.length === 0 ? (
                    <div className="rounded-xl border bg-card py-10 text-center text-sm text-muted-foreground">
                      Tidak ada rekomendasi distribusi pada pratinjau ini.
                    </div>
                  ) : (
                    <div className="isolate z-0 max-h-[440px] overflow-auto rounded-xl border">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="pl-4">#</TableHead>
                            <TableHead>Dari (Surplus)</TableHead>
                            <TableHead>Ke (Defisit)</TableHead>
                            <TableHead className="text-right">Alokasi</TableHead>
                            <TableHead className="text-right">Jarak Garis Lurus</TableHead>
                            <TableHead className="pr-4 text-right">Tutup Defisit</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {validateResult.rekomendasi.map((rec) => (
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
                              <TableCell className="pr-4 text-right tabular-nums">
                                {formatPersen(rec.persen_kebutuhan_penerima, 1)}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </TabsContent>
              </Tabs>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4">
                <Button onClick={() => setStep(2)} type="button" variant="outline">
                  <ArrowLeft aria-hidden="true" className="size-4" />
                  Kembali ke Validasi
                </Button>
                {createdVersion ? (
                  <Button asChild type="button">
                    <Link to={`/admin/versi/${createdVersion.id}`}>
                      Buka Detail Versi Draf
                      <ArrowRight aria-hidden="true" className="size-4" />
                    </Link>
                  </Button>
                ) : (
                  <Button disabled={saving} onClick={() => void handleSaveDraft()} type="button">
                    {saving ? (
                      <>
                        <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                        Menyimpan Draf...
                      </>
                    ) : (
                      <>
                        <Save aria-hidden="true" className="size-4" />
                        Simpan sebagai Draf
                      </>
                    )}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  )
}
