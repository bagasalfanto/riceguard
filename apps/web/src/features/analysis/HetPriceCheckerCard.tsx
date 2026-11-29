import { type FormEvent, type RefObject, useEffect, useState } from "react"
import { AlertCircle, ArrowDownRight, ArrowUpRight, Loader2, Minus, Scale } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { checkHargaHet } from "@/features/analysis/analysisData"
import { formatAngka, formatPersen } from "@/lib/format"
import type { HetCheckResponse, HetProvinceItem, HetSumberInfo } from "@/lib/tipe-api"
import { cn } from "@/lib/utils"

function zonaBadgeClass(zona?: string): string {
  if (zona === "I") return "border-zona-1/35 bg-zona-1/12 text-zona-1-fg"
  if (zona === "II") return "border-zona-2/40 bg-zona-2/15 text-zona-2-fg"
  return "border-zona-3/35 bg-zona-3/12 text-zona-3-fg"
}

function statusHargaMeta(statusHarga: HetCheckResponse["status_harga"]) {
  if (statusHarga === "di_bawah_het") {
    return {
      label: "Di bawah HET",
      badgeClass: "border-status-surplus/35 bg-status-surplus/12 text-status-surplus-fg",
      textClass: "text-status-surplus-fg",
      Icon: ArrowDownRight,
    }
  }
  if (statusHarga === "sesuai_het") {
    return {
      label: "Sesuai batas HET",
      badgeClass: "border-status-balanced/40 bg-status-balanced/15 text-status-balanced-fg",
      textClass: "text-status-balanced-fg",
      Icon: Minus,
    }
  }
  return {
    label: "Di atas HET",
    badgeClass: "border-status-defisit/35 bg-status-defisit/12 text-status-defisit-fg",
    textClass: "text-status-defisit-fg",
    Icon: ArrowUpRight,
  }
}

function parseHargaInput(raw: string): number | null {
  const cleaned = raw.trim().replaceAll(".", "").replaceAll(" ", "")
  if (!/^\d+$/.test(cleaned)) return null
  const num = Number(cleaned)
  if (!Number.isSafeInteger(num) || num < 1000 || num > 100000) return null
  return num
}

export interface HetPriceCheckerCardProps {
  kodeBps: string
  provinsiNama: string
  hetInfo?: HetProvinceItem
  sumber?: HetSumberInfo
  id?: string
  inputRef?: RefObject<HTMLInputElement | null>
}

export function HetPriceCheckerCard({
  kodeBps,
  provinsiNama,
  hetInfo,
  sumber,
  id = "cek-harga",
  inputRef,
}: HetPriceCheckerCardProps) {
  const [jenis, setJenis] = useState<"medium" | "premium">("medium")
  const [hargaRaw, setHargaRaw] = useState("")
  const [validationError, setValidationError] = useState<string | null>(null)
  const [apiError, setApiError] = useState<string | null>(null)
  const [isChecking, setIsChecking] = useState(false)
  const [result, setResult] = useState<HetCheckResponse | null>(null)

  useEffect(() => {
    setResult(null)
    setValidationError(null)
    setApiError(null)
  }, [kodeBps])

  const jalankanCek = async (jenisDipilih: "medium" | "premium", rawHarga: string) => {
    const harga = parseHargaInput(rawHarga)
    if (harga === null) {
      setValidationError(
        "Masukkan nominal harga dalam Rupiah per kg antara Rp1.000 hingga Rp100.000.",
      )
      setResult(null)
      return
    }

    setValidationError(null)
    setApiError(null)
    setIsChecking(true)
    try {
      const res = await checkHargaHet({ kodeBps, jenis: jenisDipilih, harga })
      setResult(res)
    } catch (err) {
      setResult(null)
      setApiError(
        err instanceof Error ? err.message : "Terjadi kesalahan saat memeriksa harga terhadap HET.",
      )
    } finally {
      setIsChecking(false)
    }
  }

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    void jalankanCek(jenis, hargaRaw)
  }

  const handlePilihJenis = (nextJenis: "medium" | "premium") => {
    setJenis(nextJenis)
    if (result && hargaRaw.trim()) {
      void jalankanCek(nextJenis, hargaRaw)
    }
  }

  const inputId = `het-harga-input-${kodeBps}`
  const metaResult = result ? statusHargaMeta(result.status_harga) : null

  return (
    <Card className="min-w-0 justify-between gap-4 py-5 shadow-none" id={id}>
      <CardHeader className="gap-2 border-b pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
            <Scale aria-hidden="true" className="size-3.5 shrink-0" />
            <span>Cek Harga Wajar (HET)</span>
          </div>
          {hetInfo ? (
            <Badge className={cn("text-[11px]", zonaBadgeClass(hetInfo.zona_het))} variant="outline">
              Zona HET {hetInfo.zona_het}
            </Badge>
          ) : null}
        </div>

        <div>
          <CardTitle className="font-display text-lg font-bold tracking-tight [overflow-wrap:anywhere]">
            Bandingkan Harga di {provinsiNama}
          </CardTitle>
          <CardDescription className="text-xs [overflow-wrap:anywhere]">
            {hetInfo
              ? `HET Medium Rp${formatAngka(hetInfo.het_medium_rp_kg)}/kg · HET Premium Rp${formatAngka(hetInfo.het_premium_rp_kg)}/kg.`
              : "Bandingkan harga eceran beras yang Anda bayar dengan HET resmi zonanya."}
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between gap-4">
        <form className="space-y-3" onSubmit={handleSubmit}>
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-foreground">Jenis beras</span>
            <div
              aria-label="Pilih jenis beras"
              className="grid grid-cols-2 gap-2"
              role="radiogroup"
            >
              {(["medium", "premium"] as const).map((opt) => {
                const active = jenis === opt
                const nominal =
                  hetInfo &&
                  (opt === "medium" ? hetInfo.het_medium_rp_kg : hetInfo.het_premium_rp_kg)
                return (
                  <button
                    aria-checked={active}
                    className={cn(
                      "flex flex-col items-start rounded-xl border px-3 py-2 text-left text-xs transition-colors",
                      active
                        ? "border-transparent bg-accent-lime font-semibold text-accent-lime-foreground"
                        : "border-border bg-background text-muted-foreground hover:bg-accent hover:text-foreground",
                    )}
                    key={opt}
                    onClick={() => handlePilihJenis(opt)}
                    role="radio"
                    type="button"
                  >
                    <span className="capitalize">Beras {opt}</span>
                    {nominal ? (
                      <span className="mt-0.5 text-[11px] opacity-85 tabular-nums">
                        HET Rp{formatAngka(nominal)}/kg
                      </span>
                    ) : null}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium" htmlFor={inputId}>
              Harga yang dibayar (Rp/kg)
            </Label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xs font-medium text-muted-foreground"
                >
                  Rp
                </span>
                <Input
                  aria-describedby={validationError ? `${inputId}-err` : `${inputId}-hint`}
                  aria-invalid={Boolean(validationError)}
                  className="pl-9 pr-11 tabular-nums"
                  id={inputId}
                  inputMode="numeric"
                  onChange={(e) => {
                    setHargaRaw(e.target.value)
                    if (validationError) setValidationError(null)
                  }}
                  placeholder={hetInfo ? String(hetInfo.het_medium_rp_kg) : "13500"}
                  ref={inputRef}
                  type="text"
                  value={hargaRaw}
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted-foreground"
                >
                  /kg
                </span>
              </div>
              <Button className="shrink-0" disabled={isChecking} type="submit">
                {isChecking ? (
                  <>
                    <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                    Memeriksa...
                  </>
                ) : (
                  "Cek Harga"
                )}
              </Button>
            </div>
            {validationError ? (
              <p className="text-xs text-destructive" id={`${inputId}-err`}>
                {validationError}
              </p>
            ) : (
              <p className="text-[11px] text-muted-foreground" id={`${inputId}-hint`}>
                Contoh: ketik 14000 atau 14.000 untuk harga Rp14.000 per kilogram.
              </p>
            )}
          </div>
        </form>

        {apiError ? (
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertTitle>Gagal memeriksa harga HET</AlertTitle>
            <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
              <span>{apiError}</span>
              <Button
                onClick={() => void jalankanCek(jenis, hargaRaw)}
                size="sm"
                type="button"
                variant="outline"
              >
                Coba lagi
              </Button>
            </AlertDescription>
          </Alert>
        ) : null}

        {result && metaResult ? (
          <div
            aria-live="polite"
            className="space-y-2 rounded-xl border border-border/80 bg-muted/35 p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge className={cn("gap-1 text-xs", metaResult.badgeClass)} variant="outline">
                <metaResult.Icon aria-hidden="true" className="size-3.5" />
                {metaResult.label}
              </Badge>
              <span className="text-[11px] font-medium text-muted-foreground">
                Zona {result.zona_het} &middot; Beras {result.jenis_beras}
              </span>
            </div>

            <div className={cn("text-base font-bold tabular-nums", metaResult.textClass)}>
              {result.status_harga === "sesuai_het" ? (
                <span>Tepat pada batas HET (0,0%)</span>
              ) : (
                <span>
                  Rp{formatAngka(Math.abs(result.selisih_rp))}/kg (
                  {result.selisih_rp > 0 ? "+" : "−"}
                  {formatPersen(Math.abs(result.selisih_persen), 1)}) {metaResult.label.toLowerCase()}
                </span>
              )}
            </div>

            <p className="text-xs text-muted-foreground tabular-nums [overflow-wrap:anywhere]">
              Harga dibayar{" "}
              <strong className="text-foreground">
                Rp{formatAngka(result.harga_dibayar_rp_kg)}/kg
              </strong>{" "}
              dibandingkan batas HET zonanya sebesar{" "}
              <strong className="text-foreground">Rp{formatAngka(result.het_rp_kg)}/kg</strong>.
            </p>
          </div>
        ) : null}

        <div className="space-y-1 border-t pt-3 text-[11px] leading-relaxed text-muted-foreground">
          <p>
            <strong className="text-foreground">Catatan:</strong> HET adalah batas atas harga
            eceran, bukan harga pasar wajar.
          </p>
          <p>
            Mengacu pada Keputusan Kepala Bapanas No. 299 Tahun 2025 (berlaku untuk beras medium
            &amp; premium, bukan beras SPHP).
            {sumber?.url ? (
              <>
                {" "}
                <a
                  className="font-medium text-primary underline underline-offset-2"
                  href={sumber.url}
                  rel="noreferrer"
                  target="_blank"
                >
                  Dokumen resmi
                </a>
                .
              </>
            ) : null}
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
