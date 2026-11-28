import { useMemo } from "react"
import { useQuery } from "@tanstack/react-query"
import {
  AlertCircle,
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Database,
  ExternalLink,
  Leaf,
  ListOrdered,
  Map as MapIcon,
  Minus,
  Sprout,
} from "lucide-react"
import { Link, useNavigate } from "react-router-dom"

import { BaseMap, ProvinceLayer } from "@/components/map"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  buildLayerFromProvinces,
  useMapProvinces,
  useProvincesGeoJSON,
} from "@/features/map/mapData"
import { useTahun } from "@/hooks/useTahun"
import { apiGet } from "@/lib/api"
import { formatAngka, formatTon } from "@/lib/format"
import { SEMUA_STATUS, tampilanStatus, type StatusProvinsi } from "@/lib/status"
import type { ContentItem, SourceItem, SummaryResponse } from "@/lib/tipe-api"
import { cn } from "@/lib/utils"

function StatusIcon({ status }: { status: StatusProvinsi }) {
  if (status === "surplus") return <ArrowUpRight aria-hidden="true" className="size-3.5" />
  if (status === "balanced") return <Minus aria-hidden="true" className="size-3.5" />
  return <ArrowDownRight aria-hidden="true" className="size-3.5" />
}

function Teks({ children, className }: { children: string; className?: string }) {
  return (
    <p
      className={cn(
        "max-w-[70ch] text-sm leading-relaxed whitespace-pre-line text-muted-foreground",
        className,
      )}
    >
      {children}
    </p>
  )
}

/** Langkah bernomor dari `body_md` (`1. ...` per baris). */
function Langkah({ body }: { body: string }) {
  const langkah = body
    .split("\n")
    .map((baris) => baris.trim())
    .filter(Boolean)
    .map((baris) => baris.replace(/^\d+\.\s*/, ""))

  return (
    <ol className="grid gap-3 sm:grid-cols-2">
      {langkah.map((isi, i) => (
        <li
          className="flex items-start gap-3 rounded-xl border bg-card p-4 text-sm text-muted-foreground"
          key={isi}
        >
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/12 text-xs font-bold text-primary tabular-nums">
            {i + 1}
          </span>
          <span className="leading-relaxed">{isi}</span>
        </li>
      ))}
    </ol>
  )
}

function AngkaHero({
  label,
  nilai,
  keterangan,
  valueClassName,
}: {
  label: string
  nilai: string
  keterangan: string
  valueClassName?: string
}) {
  return (
    <div className="rounded-xl border bg-card p-5">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p
        className={cn(
          "mt-1.5 text-2xl font-bold tracking-tight tabular-nums sm:text-[1.75rem]",
          valueClassName,
        )}
      >
        {nilai}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">{keterangan}</p>
    </div>
  )
}

export function LandingPage() {
  const navigate = useNavigate()
  const { tahun } = useTahun()
  const tahunSuffix = tahun ? `?tahun=${tahun}` : ""

  const summary = useQuery({
    queryKey: ["summary", tahun],
    queryFn: () => apiGet<SummaryResponse>("/summary", { tahun }),
  })
  const content = useQuery({
    queryKey: ["content"],
    queryFn: () => apiGet<ContentItem[]>("/content"),
  })
  const sources = useQuery({
    queryKey: ["sources"],
    queryFn: () => apiGet<SourceItem[]>("/sources"),
  })

  const activeYear = summary.data?.tahun ?? tahun ?? 2025
  const geoQuery = useProvincesGeoJSON()
  const mapProvincesQuery = useMapProvinces(activeYear)

  const miniLayerData = useMemo(() => {
    if (!mapProvincesQuery.data) return undefined
    return buildLayerFromProvinces(mapProvincesQuery.data, "status", activeYear)
  }, [mapProvincesQuery.data, activeYear])

  const allCodes = useMemo(() => {
    const set = new Set<string>()
    for (const p of mapProvincesQuery.data ?? []) set.add(p.kode_bps)
    return set
  }, [mapProvincesQuery.data])

  const teks = new Map((content.data ?? []).map((c) => [c.key, c]))
  const error = summary.error ?? content.error ?? sources.error
  const loading = summary.isLoading || content.isLoading

  if (error) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-12">
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>Gagal memuat halaman</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>
              {error instanceof Error ? error.message : "Terjadi kesalahan saat memuat data."}
            </span>
            <Button
              onClick={() => {
                void summary.refetch()
                void content.refetch()
                void sources.refetch()
              }}
              size="sm"
              type="button"
              variant="outline"
            >
              Coba lagi
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  if (loading || !summary.data) {
    return (
      <div className="mx-auto w-full max-w-7xl space-y-8 px-4 py-6 sm:px-6">
        <Skeleton className="h-[360px] w-full rounded-3xl lg:h-[460px]" />
        <div className="grid gap-4 sm:grid-cols-3">
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
        </div>
        <div className="grid gap-6 lg:grid-cols-12">
          <Skeleton className="h-72 w-full rounded-xl lg:col-span-7" />
          <Skeleton className="h-72 w-full rounded-xl lg:col-span-5" />
        </div>
      </div>
    )
  }

  const data = summary.data
  const hero = teks.get("hero")
  const about = teks.get("about")
  const sdg2 = teks.get("sdg2")
  const caraKerja = teks.get("how_it_works")
  const batasan = teks.get("limitations")
  const balanceSign = data.rice_balance_ton > 0 ? "+" : ""

  return (
    <div className="mx-auto w-full max-w-7xl space-y-12 px-4 pt-4 pb-16 sm:px-6">
      {/* Hero Editorial Terasering */}
      <section
        aria-label="Pengantar RiceGuard"
        className="relative overflow-hidden rounded-3xl bg-primary/95 text-white"
      >
        <div className="relative h-[360px] w-full sm:h-[410px] lg:h-[460px]">
          <img
            alt="Hamparan sawah terasering hijau di Indonesia pada pagi hari"
            className="absolute inset-0 h-full w-full object-cover"
            fetchPriority="high"
            src="/images/hero-terasering.webp"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(105deg, oklch(0.18 0.04 150 / 0.88) 0%, oklch(0.18 0.04 150 / 0.62) 55%, oklch(0.18 0.04 150 / 0.28) 100%)",
            }}
          />

          <div className="relative z-10 flex h-full flex-col justify-between p-6 sm:p-10 lg:p-12">
            <div className="my-auto max-w-2xl">
              {hero ? (
                <>
                  <h1 className="font-display text-3xl leading-[1.08] font-bold tracking-[-0.025em] text-white sm:text-4xl lg:text-5xl">
                    {hero.title}
                  </h1>
                  <p className="mt-3.5 max-w-xl text-sm leading-relaxed text-white/88 sm:text-base">
                    {hero.body_md}
                  </p>
                </>
              ) : null}

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Button
                  asChild
                  className="rounded-full bg-accent-lime px-5 font-semibold text-accent-lime-foreground hover:bg-accent-lime hover:brightness-95"
                  size="lg"
                >
                  <Link to={`/dashboard${tahunSuffix}`}>
                    Buka Dasbor
                    <ArrowRight aria-hidden="true" className="size-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  className="rounded-full border-white/30 bg-white/14 px-5 font-medium text-white backdrop-blur-md hover:bg-white/24 hover:text-white"
                  size="lg"
                  variant="outline"
                >
                  <Link to={`/peta${tahunSuffix}`}>
                    <MapIcon aria-hidden="true" className="size-4" />
                    Lihat Peta Beras
                  </Link>
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3">
              {sdg2 ? (
                <Badge
                  className="gap-1.5 rounded-full border-white/25 bg-white/14 px-3 py-1 text-xs font-medium text-white backdrop-blur-md"
                  variant="outline"
                >
                  <Sprout aria-hidden="true" className="size-3.5" />
                  {sdg2.title}
                </Badge>
              ) : (
                <span />
              )}
              <span className="text-[11px] text-white/75">
                Foto: Terasering sawah Indonesia (arsip lokal RiceGuard)
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Strip 3 KPI Nasional & Sebaran Status */}
      <section aria-label={`Angka nasional ${data.tahun}`} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <AngkaHero
            keterangan={`Total 38 provinsi, data ${data.tahun}`}
            label="Produksi Beras"
            nilai={formatTon(data.produksi_beras_ton)}
          />
          <AngkaHero
            keterangan="Penduduk × konsumsi per kapita"
            label="Estimasi Kebutuhan Beras"
            nilai={formatTon(data.kebutuhan_beras_ton)}
          />
          <AngkaHero
            keterangan={data.rice_balance_ton >= 0 ? "Surplus nasional" : "Defisit nasional"}
            label="Neraca Beras"
            nilai={`${balanceSign}${formatTon(data.rice_balance_ton)}`}
            valueClassName={
              data.rice_balance_ton >= 0 ? "text-status-surplus-fg" : "text-status-defisit-fg"
            }
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-muted-foreground">Sebaran status:</span>
            {SEMUA_STATUS.map((status) => {
              const info = tampilanStatus(status)
              return (
                <Link
                  key={status}
                  to={`/analisis?status=${status}${tahun ? `&tahun=${tahun}` : ""}`}
                >
                  <Badge
                    className={cn("gap-1 transition-opacity hover:opacity-85", info.kelas)}
                    variant="outline"
                  >
                    <StatusIcon status={status} />
                    <span>
                      {info.label} {data.jumlah_status[status]}
                    </span>
                  </Badge>
                </Link>
              )
            })}
          </div>

          <div className="text-muted-foreground tabular-nums">
            Rasio swasembada{" "}
            <strong className="font-semibold text-foreground">
              {formatAngka(data.rasio_swasembada, 4)}
            </strong>
          </div>
        </div>
      </section>

      {/* Editorial 2-Kolom Asimetris: Tentang & Cara Kerja (7) + Pratinjau Mini Peta (5) */}
      <section aria-label="Tentang, cara kerja, dan pratinjau peta" className="grid items-start gap-6 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-7">
          {about ? (
            <div className="rounded-xl border bg-card p-6">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold tracking-tight text-foreground">
                <Leaf aria-hidden="true" className="size-4 text-primary" />
                {about.title}
              </h2>
              <Teks className="mt-3">{about.body_md}</Teks>
            </div>
          ) : null}

          {caraKerja ? (
            <div className="space-y-4">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold tracking-tight text-foreground">
                <ListOrdered aria-hidden="true" className="size-4 text-primary" />
                {caraKerja.title}
              </h2>
              <Langkah body={caraKerja.body_md} />
            </div>
          ) : null}
        </div>

        <div className="overflow-hidden rounded-xl border bg-card lg:col-span-5">
          <div className="px-5 pt-5 pb-3">
            <h2 className="font-display text-lg font-bold tracking-tight text-foreground">
              Pratinjau Peta 38 Provinsi
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Klik provinsi di peta untuk langsung membuka detail neraca beras tahun {activeYear}.
            </p>
          </div>

          <div className="px-4">
            {geoQuery.data && mapProvincesQuery.data ? (
              <BaseMap
                ariaLabel={`Pratinjau peta keseimbangan beras 38 provinsi tahun ${activeYear}`}
                basemap="esri-light"
                className="h-[300px] w-full lg:h-[320px]"
              >
                <ProvinceLayer
                  geoData={geoQuery.data}
                  layerData={miniLayerData}
                  matchingCodes={allCodes}
                  onSelectProvince={(kode) =>
                    navigate(`/peta?prov=${kode}${tahun ? `&tahun=${tahun}` : ""}`)
                  }
                  provincesByCode={mapProvincesQuery.byCode}
                  selectedCode={null}
                />
              </BaseMap>
            ) : (
              <Skeleton className="h-[300px] w-full rounded-xl lg:h-[320px]" />
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t bg-muted/30 px-5 py-3.5">
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
              {SEMUA_STATUS.map((st) => {
                const info = tampilanStatus(st)
                return (
                  <span className="inline-flex items-center gap-1.5" key={st}>
                    <span
                      aria-hidden="true"
                      className="size-2.5 rounded-xs"
                      style={{ backgroundColor: info.warna }}
                    />
                    {info.label}
                  </span>
                )
              })}
            </div>

            <Button asChild size="sm" variant="outline">
              <Link to={`/peta${tahunSuffix}`}>
                Buka Peta Beras Lengkap
                <ArrowRight aria-hidden="true" className="size-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Sumber Data Resmi */}
      {sources.data && sources.data.length > 0 ? (
        <section aria-label="Sumber data resmi" className="space-y-4">
          <h2 className="flex items-center gap-2 font-display text-xl font-bold tracking-tight text-foreground">
            <Database aria-hidden="true" className="size-5 text-primary" />
            Sumber Data Resmi
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {sources.data.map((s) => (
              <Card className="gap-3 py-5 shadow-none" key={s.id}>
                <CardHeader className="px-5">
                  <CardDescription className="text-xs font-medium text-primary">
                    {s.instansi}
                  </CardDescription>
                  <CardTitle className="font-display text-base font-bold">{s.nama}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-1.5 px-5 text-xs text-muted-foreground">
                  <p>{s.tabel_resmi ?? "—"}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="tabular-nums">
                      {s.tahun ? `Tahun ${s.tahun}` : "Tahun —"}
                      {s.diperbarui ? ` · diperbarui ${s.diperbarui}` : ""}
                    </span>
                    {s.url ? (
                      <a
                        className="inline-flex items-center gap-1 font-medium text-primary underline decoration-primary/40 underline-offset-4 hover:text-primary/80"
                        href={s.url}
                        rel="noreferrer"
                        target="_blank"
                      >
                        Rujukan
                        <ExternalLink aria-hidden="true" className="size-3" />
                      </a>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      ) : null}

      {/* Batasan Klaim */}
      {batasan ? (
        <section aria-label="Batasan klaim">
          <Alert className="rounded-xl border bg-secondary/70 px-5 py-4">
            <AlertTriangle aria-hidden="true" className="text-status-balanced-fg" />
            <AlertTitle className="font-display font-bold text-foreground">
              {batasan.title}
            </AlertTitle>
            <AlertDescription className="mt-1 space-y-2">
              <Teks>{batasan.body_md}</Teks>
              <Link
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary underline decoration-primary/50 underline-offset-4 hover:text-primary/80"
                to="/data#batasan"
              >
                Baca batasan lengkap
                <ArrowRight aria-hidden="true" className="size-3.5" />
              </Link>
            </AlertDescription>
          </Alert>
        </section>
      ) : null}
    </div>
  )
}
