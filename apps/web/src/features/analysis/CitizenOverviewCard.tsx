import { Fragment } from "react"
import { ArrowDownRight, ArrowRight, ArrowUpRight, Home, Minus } from "lucide-react"
import { Link } from "react-router-dom"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { formatJiwa, formatPersen, formatTon } from "@/lib/format"
import { tampilanStatus } from "@/lib/status"
import type { ProvinceDetailResponse, ProvinceRelatedRecommendation } from "@/lib/tipe-api"
import { cn } from "@/lib/utils"

function StatusIcon({ status }: { status: string }) {
  if (status === "surplus") return <ArrowUpRight aria-hidden="true" className="size-3.5" />
  if (status === "balanced") return <Minus aria-hidden="true" className="size-3.5" />
  return <ArrowDownRight aria-hidden="true" className="size-3.5" />
}

function PartnerProvinceLinks({
  items,
  direction,
  tahunSuffix,
}: {
  items: ProvinceRelatedRecommendation[]
  direction: "pemasok" | "penerima"
  tahunSuffix: string
}) {
  const sorted = [...items].sort((a, b) => b.ton - a.ton)
  const topItems = sorted.slice(0, 2)
  const sisa = sorted.length - topItems.length

  return (
    <>
      {topItems.map((rec, idx) => {
        const kode = direction === "pemasok" ? rec.dari_kode : rec.ke_kode
        const nama = direction === "pemasok" ? rec.dari : rec.ke
        return (
          <Fragment key={`${kode}-${rec.urutan}`}>
            {idx > 0 ? (sisa === 0 && idx === topItems.length - 1 ? " dan " : ", ") : null}
            <Link
              className="font-semibold text-foreground underline decoration-primary/40 underline-offset-2 hover:text-primary"
              to={`/analisis/${kode}${tahunSuffix}`}
            >
              {nama}
            </Link>
          </Fragment>
        )
      })}
      {sisa > 0 ? <span>, serta {sisa} provinsi lainnya</span> : null}
    </>
  )
}

export interface CitizenOverviewCardProps {
  detail: ProvinceDetailResponse
  tahunSuffix: string
  showDetailLink?: boolean
}

export function CitizenOverviewCard({
  detail,
  tahunSuffix,
  showDetailLink = false,
}: CitizenOverviewCardProps) {
  const statusInfo = tampilanStatus(detail.status)
  const rasioValid = Number.isFinite(detail.rasio_swasembada)
  const rasioTeks = rasioValid ? formatPersen(detail.rasio_swasembada * 100, 1) : "—"
  const recs = detail.rekomendasi_terkait ?? []

  return (
    <Card className="min-w-0 justify-between gap-4 py-5 shadow-none">
      <CardHeader className="gap-2 border-b pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
            <Home aria-hidden="true" className="size-3.5 shrink-0" />
            <span>Provinsiku, Versi Sederhana</span>
          </div>
          <Badge className={cn("gap-1 text-[11px]", statusInfo.kelas)} variant="outline">
            <StatusIcon status={detail.status} />
            {statusInfo.label}
          </Badge>
        </div>

        <div>
          <CardTitle className="font-display text-lg font-bold tracking-tight [overflow-wrap:anywhere]">
            {detail.provinsi}
          </CardTitle>
          <CardDescription className="text-xs [overflow-wrap:anywhere]">
            Gambaran praktis ketahanan pasokan beras untuk warga tahun {detail.tahun}.
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between gap-4">
        <div className="space-y-3">
          <div className="rounded-xl border border-border/80 bg-muted/35 p-4 text-sm leading-relaxed text-foreground [overflow-wrap:anywhere]">
            {detail.status === "defisit" ? (
              recs.length > 0 ? (
                <p>
                  Provinsi ini memproduksi <strong className="tabular-nums">{rasioTeks}</strong>{" "}
                  dari kebutuhan konsumsi penduduknya dan berpotensi dipasok dari{" "}
                  <PartnerProvinceLinks
                    direction="pemasok"
                    items={recs}
                    tahunSuffix={tahunSuffix}
                  />
                  .
                </p>
              ) : (
                <p>
                  Provinsi ini memproduksi <strong className="tabular-nums">{rasioTeks}</strong>{" "}
                  dari kebutuhan konsumsi penduduknya, sehingga memerlukan tambahan pasokan dari
                  provinsi lain.
                </p>
              )
            ) : detail.status === "surplus" ? (
              recs.length > 0 ? (
                <p>
                  Provinsi ini memproduksi <strong className="tabular-nums">{rasioTeks}</strong>{" "}
                  dari kebutuhan konsumsi penduduknya sehingga memiliki kelebihan beras dan
                  berpotensi memasok ke{" "}
                  <PartnerProvinceLinks
                    direction="penerima"
                    items={recs}
                    tahunSuffix={tahunSuffix}
                  />
                  .
                </p>
              ) : (
                <p>
                  Provinsi ini memproduksi <strong className="tabular-nums">{rasioTeks}</strong>{" "}
                  dari kebutuhan konsumsi penduduknya sehingga memiliki kelebihan beras untuk
                  menopang daerah defisit lain.
                </p>
              )
            ) : (
              <p>
                Provinsi ini sudah memproduksi <strong className="tabular-nums">{rasioTeks}</strong>{" "}
                dari kebutuhan konsumsi penduduknya (memenuhi ambang minimal 90%), sehingga
                kebutuhan umumnya tercukupi secara mandiri tanpa alokasi pasokan rutin dari luar.
              </p>
            )}
          </div>

          <dl className="grid grid-cols-1 gap-2 rounded-xl bg-muted/25 p-3 text-xs sm:grid-cols-3">
            <div className="min-w-0">
              <dt className="text-muted-foreground">Penduduk</dt>
              <dd className="mt-0.5 font-semibold text-foreground tabular-nums [overflow-wrap:anywhere]">
                {formatJiwa(detail.penduduk_jiwa)}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-muted-foreground">Produksi Beras</dt>
              <dd className="mt-0.5 font-semibold text-foreground tabular-nums [overflow-wrap:anywhere]">
                {formatTon(detail.produksi_beras_ton)}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-muted-foreground">Kebutuhan Beras</dt>
              <dd className="mt-0.5 font-semibold text-foreground tabular-nums [overflow-wrap:anywhere]">
                {formatTon(detail.kebutuhan_beras_ton)}
              </dd>
            </div>
          </dl>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-[11px] text-muted-foreground">
          <span>Sumber estimasi tahunan BPS &amp; Bapanas (bukan stok gudang).</span>
          {showDetailLink ? (
            <Button asChild className="h-7 px-2.5 text-xs" size="sm" variant="outline">
              <Link to={`/analisis/${detail.kode_bps}${tahunSuffix}`}>
                Lihat Rincian Rumus
                <ArrowRight aria-hidden="true" className="size-3.5" />
              </Link>
            </Button>
          ) : null}
        </div>
      </CardContent>
    </Card>
  )
}
