import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  MapPin,
  Minus,
  MousePointerClick,
  Scale,
  Users,
  X,
} from "lucide-react"
import { Link } from "react-router-dom"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { ProvinceRecord } from "@/features/map/mapData"
import { formatAngka, formatJiwa, formatPersen, formatTon } from "@/lib/format"
import { tampilanStatus } from "@/lib/status"
import type { HetProvinceItem } from "@/lib/tipe-api"
import { cn } from "@/lib/utils"

function zonaBadgeClass(zona: string): string {
  if (zona === "I") return "border-zona-1/35 bg-zona-1/12 text-zona-1-fg"
  if (zona === "II") return "border-zona-2/40 bg-zona-2/15 text-zona-2-fg"
  return "border-zona-3/35 bg-zona-3/12 text-zona-3-fg"
}

function StatusIcon({ status }: { status: string }) {
  if (status === "surplus") return <ArrowUpRight aria-hidden="true" className="size-3.5" />
  if (status === "balanced") return <Minus aria-hidden="true" className="size-3.5" />
  return <ArrowDownRight aria-hidden="true" className="size-3.5" />
}

export interface ProvinceDetailPanelProps {
  province: ProvinceRecord | null
  hetInfo?: HetProvinceItem
  summaryCounts: { surplus: number; balanced: number; defisit: number }
  totalProvinces: number
  tahun?: number
  onClose?: () => void
  inDrawer?: boolean
  floating?: boolean
}

export function ProvinceDetailPanel({
  province,
  hetInfo,
  summaryCounts,
  totalProvinces,
  tahun,
  onClose,
  inDrawer = false,
  floating = false,
}: ProvinceDetailPanelProps) {
  const tahunSuffix = tahun ? `?tahun=${tahun}` : ""
  const borderClass = floating ? "border-(--hud-border)" : "border-border"
  const containerClass = inDrawer
    ? "flex flex-col gap-4 bg-transparent p-5 text-card-foreground"
    : floating
      ? "flex flex-col gap-4 overflow-hidden rounded-2xl border border-(--hud-border) bg-(--hud-bg) p-4 text-card-foreground shadow-(--hud-shadow) backdrop-blur-md"
      : "flex flex-col gap-4 rounded-xl border bg-card p-5 text-card-foreground"

  if (!province) {
    return (
      <div className={containerClass}>
        <div className="space-y-2">
          <div className="flex items-center gap-2 font-display text-sm font-bold text-foreground">
            <MousePointerClick aria-hidden="true" className="size-4 shrink-0 text-primary" />
            <span className="min-w-0 [overflow-wrap:anywhere]">Pilih Provinsi di Peta</span>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Klik poligon provinsi di peta atau cari lewat kolom pencarian untuk membaca rincian neraca
            beras.
          </p>
        </div>

        <div className={cn("space-y-2 border-t pt-3", borderClass)}>
          <div className="text-[11px] font-medium text-muted-foreground tabular-nums">
            Cakupan Nasional ({formatAngka(totalProvinces)} Provinsi)
          </div>
          <div className="grid grid-cols-3 divide-x divide-border rounded-xl bg-muted/45 py-2 text-center">
            <div className="min-w-0 px-2">
              <div className="min-w-0 text-base font-bold text-status-surplus-fg tabular-nums [overflow-wrap:anywhere]">
                {formatAngka(summaryCounts.surplus)}
              </div>
              <div className="min-w-0 text-[11px] text-muted-foreground [overflow-wrap:anywhere]">
                Surplus
              </div>
            </div>
            <div className="min-w-0 px-2">
              <div className="min-w-0 text-base font-bold text-status-balanced-fg tabular-nums [overflow-wrap:anywhere]">
                {formatAngka(summaryCounts.balanced)}
              </div>
              <div className="min-w-0 text-[11px] text-muted-foreground [overflow-wrap:anywhere]">
                Seimbang
              </div>
            </div>
            <div className="min-w-0 px-2">
              <div className="min-w-0 text-base font-bold text-status-defisit-fg tabular-nums [overflow-wrap:anywhere]">
                {formatAngka(summaryCounts.defisit)}
              </div>
              <div className="min-w-0 text-[11px] text-muted-foreground [overflow-wrap:anywhere]">
                Defisit
              </div>
            </div>
          </div>
        </div>

        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Gunakan pil layer di bagian bawah untuk beralih antara{" "}
          <strong className="text-foreground">Status Neraca</strong>,{" "}
          <strong className="text-foreground">Produksi Beras</strong>, dan{" "}
          <strong className="text-foreground">Kebutuhan Beras</strong>.
        </p>
      </div>
    )
  }

  const statusInfo = tampilanStatus(province.status)
  const balanceSign =
    Number.isFinite(province.rice_balance_ton) && province.rice_balance_ton > 0 ? "+" : ""
  const rasioTeks =
    typeof province.rasio_swasembada === "number" && Number.isFinite(province.rasio_swasembada)
      ? formatPersen(province.rasio_swasembada * 100, 1)
      : "—"
  const konsumsiTeks =
    typeof province.konsumsi_kg_kapita_tahun === "number" &&
    Number.isFinite(province.konsumsi_kg_kapita_tahun)
      ? `${formatAngka(province.konsumsi_kg_kapita_tahun, 1)} kg/thn`
      : "—"

  const roleNote =
    province.status === "surplus"
      ? "Provinsi ini memiliki surplus dan berpotensi menjadi pemasok terdekat (jarak garis lurus) bagi provinsi defisit."
      : province.status === "defisit"
        ? "Provinsi ini mengalami defisit dan berpotensi menerima alokasi dari provinsi surplus terdekat berdasarkan jarak garis lurus."
        : "Produksi beras provinsi ini memenuhi 90-100% kebutuhan (ambang batas seimbang kriteria swasembada FAO 1999)."

  return (
    <div className={containerClass}>
      {/* Header Provinsi */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2
            className="truncate font-display text-lg font-bold tracking-tight text-foreground"
            title={province.provinsi}
          >
            {province.provinsi}
          </h2>
          <div className="mt-1 flex min-w-0 flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            <MapPin aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
            <span className="font-mono text-[11px]">BPS {province.kode_bps}</span>
            <span>&middot;</span>
            <span className="min-w-0 [overflow-wrap:anywhere]">{province.pulau}</span>
            <span>&middot;</span>
            <span className="tabular-nums">Tahun {province.tahun}</span>
          </div>
        </div>
        {onClose ? (
          <Button
            aria-label="Tutup panel detail provinsi"
            className="shrink-0 rounded-full"
            onClick={onClose}
            size="icon"
            type="button"
            variant="ghost"
          >
            <X aria-hidden="true" className="size-4" />
          </Button>
        ) : null}
      </div>

      {/* Ringkasan Neraca Beras & Status */}
      <div className="min-w-0 rounded-xl bg-muted/45 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground">Neraca Beras</span>
          <Badge className={cn("gap-1 text-[11px]", statusInfo.kelas)} variant="outline">
            <StatusIcon status={province.status} />
            {statusInfo.label}
          </Badge>
        </div>
        <div
          className={cn(
            "mt-2 min-w-0 text-2xl font-bold tracking-tight tabular-nums [overflow-wrap:anywhere]",
            province.status === "surplus"
              ? "text-status-surplus-fg"
              : province.status === "balanced"
                ? "text-status-balanced-fg"
                : "text-status-defisit-fg",
          )}
        >
          {balanceSign}
          {formatTon(province.rice_balance_ton)}
        </div>
        <p className="mt-1 text-xs leading-snug text-muted-foreground">{statusInfo.keterangan}</p>
      </div>

      {/* Grid 6 Metrik Utama + Info Zona HET */}
      <div className={cn("grid grid-cols-2 gap-x-4 gap-y-3 border-t pt-3 text-xs", borderClass)}>
        <div className="min-w-0">
          <div className="text-muted-foreground">Produksi Beras</div>
          <div className="mt-0.5 min-w-0 text-sm font-semibold text-foreground tabular-nums [overflow-wrap:anywhere]">
            {formatTon(province.produksi_beras_ton)}
          </div>
        </div>
        <div className="min-w-0">
          <div className="text-muted-foreground">Estimasi Kebutuhan</div>
          <div className="mt-0.5 min-w-0 text-sm font-semibold text-foreground tabular-nums [overflow-wrap:anywhere]">
            {formatTon(province.kebutuhan_beras_ton)}
          </div>
        </div>
        <div className="min-w-0">
          <div className="text-muted-foreground">Rasio Swasembada</div>
          <div className="mt-0.5 min-w-0 text-sm font-semibold text-foreground tabular-nums [overflow-wrap:anywhere]">
            {rasioTeks}
          </div>
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1 text-muted-foreground">
            <Users aria-hidden="true" className="size-3 shrink-0" />
            <span>Penduduk</span>
          </div>
          <div className="mt-0.5 min-w-0 text-sm font-semibold text-foreground tabular-nums [overflow-wrap:anywhere]">
            {formatJiwa(province.penduduk_jiwa)}
          </div>
        </div>
        <div className="min-w-0">
          <div className="text-muted-foreground">Konsumsi / Kapita</div>
          <div className="mt-0.5 min-w-0 text-sm font-semibold text-foreground tabular-nums [overflow-wrap:anywhere]">
            {konsumsiTeks}
          </div>
        </div>
        <div className="min-w-0">
          <div className="text-muted-foreground">Produksi Padi (GKG)</div>
          <div className="mt-0.5 min-w-0 text-sm font-semibold text-foreground tabular-nums [overflow-wrap:anywhere]">
            {formatTon(province.produksi_padi_ton_gkg)}
          </div>
        </div>
      </div>

      {hetInfo ? (
        <div className={cn("space-y-2 border-t pt-3 text-xs", borderClass)}>
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-muted-foreground">Acuan HET (Kepbadan 299/2025)</span>
            <Badge className={cn("text-[11px]", zonaBadgeClass(hetInfo.zona_het))} variant="outline">
              Zona {hetInfo.zona_het}
            </Badge>
          </div>
          <div className="grid grid-cols-2 gap-3 rounded-xl bg-muted/40 p-2.5 tabular-nums">
            <div className="min-w-0">
              <div className="text-[11px] text-muted-foreground">HET Medium</div>
              <div className="mt-0.5 font-semibold text-foreground">
                Rp{formatAngka(hetInfo.het_medium_rp_kg)}/kg
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-[11px] text-muted-foreground">HET Premium</div>
              <div className="mt-0.5 font-semibold text-foreground">
                Rp{formatAngka(hetInfo.het_premium_rp_kg)}/kg
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Peran Potensial */}
      <p className={cn("border-t pt-3 text-xs leading-relaxed text-muted-foreground", borderClass)}>
        <strong className="font-semibold text-foreground">Peran potensial: </strong>
        {roleNote}
      </p>

      {/* CTA ke Analisis Detail & Cek Harga HET */}
      <div className="flex flex-col gap-2">
        <Button asChild className="w-full rounded-xl">
          <Link to={`/analisis/${province.kode_bps}${tahunSuffix}`}>
            Analisis Lengkap
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </Button>
        <Button asChild className="w-full rounded-xl" variant="outline">
          <Link to={`/analisis/${province.kode_bps}${tahunSuffix}#cek-harga`}>
            <Scale aria-hidden="true" className="size-4" />
            Cek Harga Wajar (HET)
          </Link>
        </Button>
      </div>
    </div>
  )
}
