import { useMemo, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import {
  AlertCircle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  ExternalLink,
  Minus,
} from "lucide-react"
import { Link, useNavigate } from "react-router-dom"

import { RiceFlowHero } from "@/components/hero/RiceFlowHero"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { AssetPlaceholder } from "@/features/landing/AssetPlaceholder"
import { LandingFooter } from "@/features/landing/LandingFooter"
import {
  useDistributionFlows,
  useMapProvinces,
  useProvincesGeoJSON,
} from "@/features/map/mapData"
import { useTahun } from "@/hooks/useTahun"
import { apiGet } from "@/lib/api"
import { formatAngka, formatKm, formatTon } from "@/lib/format"
import { tampilanStatus, type StatusProvinsi } from "@/lib/status"
import type { ContentItem, SourceItem, SummaryResponse } from "@/lib/tipe-api"
import { cn } from "@/lib/utils"

type PreviewLayerKey = "status" | "produksi" | "kebutuhan"

const PREVIEW_LAYERS: Array<{ key: PreviewLayerKey; label: string; hint: string }> = [
  {
    key: "status",
    label: "Status Neraca",
    hint: "Pratinjau Peta Beras (tangkapan layar atau foto). Ganti dengan aset pilihanmu.",
  },
  {
    key: "produksi",
    label: "Produksi Beras",
    hint: "Lapisan produksi beras tahunan 38 provinsi (skala sekuensial 5 kelas).",
  },
  {
    key: "kebutuhan",
    label: "Kebutuhan Beras",
    hint: "Lapisan estimasi kebutuhan konsumsi beras rumah tangga per provinsi.",
  },
]

const WORK_STEP_META = [
  { title: "Gabungkan data", formula: "BPS + Bapanas → per provinsi" },
  { title: "Hitung kebutuhan", formula: "penduduk × konsumsi/kapita" },
  { title: "Tentukan status", formula: "neraca = produksi − kebutuhan" },
  { title: "Cocokkan pemasok", formula: "defisit ← surplus terdekat" },
] as const

function SectionPill({ label, id }: { label: string; id?: string }) {
  return (
    <span
      className="inline-flex items-center gap-2 rounded-full border border-(--line) bg-(--bg) px-3.5 py-1.5 text-[12.5px] font-semibold text-(--ink)"
      id={id}
    >
      <span aria-hidden="true" className="size-2 rounded-full bg-(--primary)" />
      <span>{label}</span>
    </span>
  )
}

function StatusIcon({ status, className }: { status: StatusProvinsi; className?: string }) {
  if (status === "surplus") return <ArrowUpRight aria-hidden="true" className={className} />
  if (status === "balanced") return <Minus aria-hidden="true" className={className} />
  return <ArrowDownRight aria-hidden="true" className={className} />
}

/** Format ton ke jutaan singkat yang akurat untuk ubin & kartu sorotan (misal 34,69 jt). */
function formatJutaTon(nilai: number): string {
  if (!Number.isFinite(nilai)) return "—"
  const juta = nilai / 1_000_000
  return formatAngka(juta, 2)
}

/** Pisahkan teks `about` menjadi pembuka (--ink) dan kalimat lanjutan (--muted-soft). */
function splitEditorialLead(body: string): { beforePill: string; afterPill: string; rest: string } {
  const cleaned = body.replace(/\s+/g, " ").trim()
  const idx = cleaned.indexOf(". ")
  const firstSentence = idx > 20 ? cleaned.slice(0, idx + 1) : cleaned
  const rest = idx > 20 ? cleaned.slice(idx + 2) : ""

  const words = firstSentence.split(" ")
  if (words.length >= 8) {
    const splitAt = Math.min(6, Math.floor(words.length / 2))
    return {
      beforePill: words.slice(0, splitAt).join(" "),
      afterPill: words.slice(splitAt).join(" "),
      rest,
    }
  }
  return { beforePill: firstSentence, afterPill: "", rest }
}

/** Pecah daftar bernomor `how_it_works` dari `body_md`. */
function parseWorkSteps(body: string): string[] {
  return body
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.replace(/^\d+\.\s*/, ""))
}

/** Pecah paragraf `limitations` menjadi poin-poin bernomor. */
function parseLimitationPoints(body: string): string[] {
  const byLines = body
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
  if (byLines.length >= 2) return byLines

  return body
    .split(/(?<=\.)\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean)
    .slice(0, 5)
}

export function LandingPage() {
  const navigate = useNavigate()
  const { tahun } = useTahun()
  const tahunSuffix = tahun ? `?tahun=${tahun}` : ""
  const [activePreviewLayer, setActivePreviewLayer] = useState<PreviewLayerKey>("status")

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
  const flowsQuery = useDistributionFlows(activeYear)

  const topDeficitProvinces = useMemo(() => {
    const rows = mapProvincesQuery.data ?? []
    return [...rows]
      .filter((p) => p.status === "defisit" || p.rice_balance_ton < 0)
      .sort((a, b) => a.rice_balance_ton - b.rice_balance_ton)
      .slice(0, 3)
  }, [mapProvincesQuery.data])

  const primaryDeficit = topDeficitProvinces[0] ?? null

  const primaryDeficitSupplier = useMemo(() => {
    if (!primaryDeficit) return null
    const incoming = (flowsQuery.data ?? []).filter((f) => f.ke_kode === primaryDeficit.kode_bps)
    if (incoming.length === 0) return null
    return [...incoming].sort((a, b) => b.ton - a.ton)[0]
  }, [primaryDeficit, flowsQuery.data])

  /** Provinsi contoh untuk kartu melayang di bagian Peta (Kalimantan Tengah atau defisit kedua). */
  const mapPreviewDeficit = useMemo(() => {
    const kalteng = mapProvincesQuery.byCode.get("62")
    if (kalteng && kalteng.status === "defisit") return kalteng
    return topDeficitProvinces[1] ?? primaryDeficit
  }, [mapProvincesQuery.byCode, topDeficitProvinces, primaryDeficit])

  const mapPreviewSupplier = useMemo(() => {
    if (!mapPreviewDeficit) return null
    const incoming = (flowsQuery.data ?? []).filter((f) => f.ke_kode === mapPreviewDeficit.kode_bps)
    if (incoming.length === 0) return null
    return [...incoming].sort((a, b) => b.ton - a.ton)[0]
  }, [mapPreviewDeficit, flowsQuery.data])

  /** Contoh nyata untuk bagian Cara Kerja: pasangan alokasi volume terbesar (Jawa Barat -> DKI Jakarta). */
  const topExampleFlow = useMemo(() => {
    const flows = flowsQuery.data ?? []
    if (flows.length === 0) return null
    return [...flows].sort((a, b) => b.ton - a.ton)[0]
  }, [flowsQuery.data])

  const exampleFromProv = topExampleFlow
    ? mapProvincesQuery.byCode.get(topExampleFlow.dari_kode)
    : undefined
  const exampleToProv = topExampleFlow
    ? mapProvincesQuery.byCode.get(topExampleFlow.ke_kode)
    : undefined

  const teks = new Map((content.data ?? []).map((c) => [c.key, c]))
  const error = summary.error ?? content.error ?? sources.error
  const loading = summary.isLoading || content.isLoading

  if (error) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>Gagal memuat halaman</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span className="min-w-0 [overflow-wrap:anywhere]">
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

  const hero = teks.get("hero")
  const sdg2 = teks.get("sdg2")
  const heroTitle = hero?.title || "RiceGuard"
  const heroSubtitle =
    hero?.body_md ||
    "Beras surplus secara nasional, tetapi tidak merata. RiceGuard memetakan keseimbangan produksi dan kebutuhan beras 38 provinsi, lalu menunjukkan dari mana kekurangan bisa ditutup."
  const heroSdg2 = sdg2?.title || "SDG 2 — Tanpa Kelaparan"

  const summaryCount = summary.data
    ? summary.data.jumlah_status.surplus +
      summary.data.jumlah_status.balanced +
      summary.data.jumlah_status.defisit
    : 38
  const provinceCount = mapProvincesQuery.data?.length ?? summaryCount
  const provinceCountText = formatAngka(provinceCount)

  const handleSelectHeroProvince = (kode: string) => {
    navigate(`/peta?prov=${kode}${tahun ? `&tahun=${tahun}` : ""}`)
  }

  if (loading || !summary.data) {
    return (
      <div className="w-full bg-(--bg)">
        <RiceFlowHero
          activeYear={activeYear}
          dashboardTo={`/dashboard${tahunSuffix}`}
          flows={flowsQuery.data ?? []}
          geoData={geoQuery.data}
          mapTo={`/peta${tahunSuffix}`}
          onSelectProvince={handleSelectHeroProvince}
          provinces={mapProvincesQuery.data ?? []}
          provincesByCode={mapProvincesQuery.byCode}
          sdg2Title={heroSdg2}
          subtitle={heroSubtitle}
          title={heroTitle}
        />
        <div className="mx-auto w-full max-w-[1200px] space-y-12 px-6 py-20 sm:px-8">
          <Skeleton className="h-36 w-full rounded-[28px]" />
          <Skeleton className="h-[380px] w-full rounded-[32px]" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Skeleton className="h-28 w-full rounded-[16px]" />
            <Skeleton className="h-28 w-full rounded-[16px]" />
            <Skeleton className="h-28 w-full rounded-[16px]" />
            <Skeleton className="h-28 w-full rounded-[16px]" />
          </div>
        </div>
      </div>
    )
  }

  const data = summary.data
  const about = teks.get("about")
  const caraKerja = teks.get("how_it_works")
  const batasan = teks.get("limitations")
  const balanceSign = Number.isFinite(data.rice_balance_ton) && data.rice_balance_ton > 0 ? "+" : ""

  const aboutLead = splitEditorialLead(
    about?.body_md ||
      "RiceGuard menggabungkan data produksi BPS, penduduk BPS, dan konsumsi Bapanas menjadi satu angka kebutuhan beras per provinsi. Hasilnya tampil di peta: provinsi mana yang surplus, mana yang defisit, dan calon pemasok terdekat untuk menutup kekurangannya.",
  )
  const workSteps = parseWorkSteps(caraKerja?.body_md || "")
  const limitationPoints = parseLimitationPoints(batasan?.body_md || "")
  const selectedPreviewMeta =
    PREVIEW_LAYERS.find((l) => l.key === activePreviewLayer) ?? PREVIEW_LAYERS[0]
  const mapPreviewStatusInfo = mapPreviewDeficit
    ? tampilanStatus(mapPreviewDeficit.status)
    : null

  const totalProv = Math.max(provinceCount, 1)
  const surplusPct = (data.jumlah_status.surplus / totalProv) * 100
  const balancedPct = (data.jumlah_status.balanced / totalProv) * 100
  const defisitPct = (data.jumlah_status.defisit / totalProv) * 100

  const coveragePct =
    topExampleFlow && exampleToProv && exampleToProv.kebutuhan_beras_ton > 0
      ? Math.min(100, (topExampleFlow.ton / exampleToProv.kebutuhan_beras_ton) * 100)
      : null

  return (
    <div className="w-full bg-(--bg) text-(--ink)">
      {/* 1. HERO (struktur & 3D dipertahankan penuh, hanya warna diselaraskan ke palet baru) */}
      <RiceFlowHero
        activeYear={activeYear}
        dashboardTo={`/dashboard${tahunSuffix}`}
        flows={flowsQuery.data ?? []}
        geoData={geoQuery.data}
        jumlahStatus={data.jumlah_status}
        mapTo={`/peta${tahunSuffix}`}
        onSelectProvince={handleSelectHeroProvince}
        provinces={mapProvincesQuery.data ?? []}
        provincesByCode={mapProvincesQuery.byCode}
        sdg2Title={heroSdg2}
        subtitle={heroSubtitle}
        title={heroTitle}
      />

      {/* 2. TENTANG (id="tentang") — latar --bg-soft, paragraf editorial besar + pil foto inline */}
      <section
        aria-labelledby="judul-tentang"
        className="bg-(--bg-soft) py-20 sm:py-28"
        id="tentang"
      >
        <div className="mx-auto max-w-[1200px] px-6 sm:px-8">
          <SectionPill id="judul-tentang" label={about?.title || "Tentang RiceGuard"} />

          <p className="mt-7 max-w-[34ch] text-[clamp(26px,3.4vw,42px)] leading-[1.24] font-medium tracking-[-0.02em] text-(--ink)">
            <span>{aboutLead.beforePill}</span>{" "}
            {/* GANTI ASET: Foto horizontal sawah/padi kecil inline (rasio ~2.3:1, misal 220x96px) */}
            <AssetPlaceholder
              alt="Hamparan sawah hijau Indonesia"
              className="mx-1 my-1 h-[1.06em] w-[2.65em] rounded-full align-middle"
              compact
              height={96}
              label="FOTO"
              width={220}
            />{" "}
            {aboutLead.afterPill ? <span>{aboutLead.afterPill} </span> : null}
            {aboutLead.rest ? (
              <span className="text-(--muted-soft)">{aboutLead.rest}</span>
            ) : null}
          </p>
        </div>
      </section>

      {/* 3. MASALAH (id="masalah") — latar --bg, header 2 kolom + placeholder besar + 2 widget mengambang + 4 ubin */}
      <section
        aria-labelledby="judul-masalah"
        className="bg-(--bg) py-24 sm:py-28"
        id="masalah"
      >
        <div className="mx-auto max-w-[1200px] px-6 sm:px-8">
          <div className="grid items-end gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <SectionPill label="Masalahnya" />
              <h2
                className="mt-4 text-[clamp(32px,4.4vw,52px)] leading-[1.08] font-medium tracking-[-0.02em] text-(--ink)"
                id="judul-masalah"
              >
                Surplus di atas kertas,
                <span className="block font-serif font-medium italic text-(--primary)">
                  belum tentu sampai ke provinsimu.
                </span>
              </h2>
            </div>

            <p className="text-base leading-relaxed text-(--text) lg:col-span-5 lg:pb-1">
              Beras nasional lebih dari cukup, tetapi {formatAngka(data.jumlah_status.defisit)}{" "}
              provinsi masih defisit.{" "}
              {primaryDeficit
                ? `${primaryDeficit.provinsi}, misalnya, hampir tidak berproduksi dan bergantung pada pasokan provinsi lain.`
                : "Wilayah defisit bergantung pada pasokan dari provinsi sentra surplus terdekat."}
            </p>
          </div>

          {/* Placeholder ilustrasi lahan padi + 2 widget mengambang */}
          <div className="relative mt-10 sm:mt-12">
            {/* GANTI ASET: Foto udara lahan padi / sawah terasering Indonesia (rasio 16:9, min 1600x900px) */}
            <AssetPlaceholder
              alt="Hamparan lahan padi terasering Indonesia"
              className="min-h-[340px] w-full rounded-[28px] sm:min-h-[420px]"
              height={900}
              hint="Foto udara lahan padi / sawah terasering Indonesia (16:9)"
              label="PLACEHOLDER ASET UTAMA"
              width={1600}
            >
              <span className="absolute bottom-4 left-4 z-10 rounded-full border border-(--line) bg-(--bg)/90 px-3.5 py-1.5 text-[11.5px] font-semibold text-(--muted-ink) backdrop-blur-xs sm:bottom-5 sm:left-5">
                Placeholder · ganti dengan foto sawah terasering
              </span>
            </AssetPlaceholder>

            {/* Widget Kiri-Atas: Provinsi defisit terbesar aktual */}
            {primaryDeficit ? (
              <div className="mt-4 rounded-[18px] border border-(--line-strong) bg-(--bg) p-5 shadow-[0_18px_44px_-14px_rgba(16,38,26,0.22)] sm:absolute sm:top-6 sm:left-6 sm:mt-0 sm:w-72">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-semibold text-(--ink)">
                    {primaryDeficit.provinsi}
                  </p>
                  <Badge
                    className="shrink-0 gap-1 rounded-full border-(--defisit)/25 bg-(--defisit-bg) px-2.5 py-0.5 text-[12px] font-semibold text-(--defisit-ink)"
                    variant="outline"
                  >
                    <ArrowDownRight aria-hidden="true" className="size-3.5" />
                    <span>Defisit</span>
                  </Badge>
                </div>
                <p className="mt-2 font-serif text-3xl leading-none font-semibold text-(--defisit-ink) tabular-nums">
                  {formatAngka(primaryDeficit.rice_balance_ton)}{" "}
                  <span className="font-sans text-sm font-normal text-(--muted-ink)">ton</span>
                </p>
                {primaryDeficitSupplier ? (
                  <p className="mt-2 text-xs text-(--muted-ink) tabular-nums">
                    dipasok {primaryDeficitSupplier.dari} · {formatKm(primaryDeficitSupplier.jarak_km)}
                  </p>
                ) : null}
              </div>
            ) : null}

            {/* Widget Kanan-Atas: Neraca beras nasional + bar proporsional status */}
            <div className="mt-3 rounded-[18px] border border-(--line-strong) bg-(--bg) p-5 shadow-[0_18px_44px_-14px_rgba(16,38,26,0.22)] sm:absolute sm:top-6 sm:right-6 sm:mt-0 sm:w-76">
              <p className="text-xs font-medium text-(--muted-ink)">
                Neraca beras nasional {data.tahun}
              </p>
              <p
                className={cn(
                  "mt-1.5 font-serif text-3xl leading-none font-semibold tabular-nums",
                  data.rice_balance_ton >= 0 ? "text-(--surplus-ink)" : "text-(--defisit-ink)",
                )}
              >
                {balanceSign}
                {formatJutaTon(data.rice_balance_ton)}{" "}
                <span className="font-sans text-sm font-normal text-(--muted-ink)">juta ton</span>
              </p>

              {/* Batang proporsional 3 status (hanya untuk data) */}
              <div
                aria-hidden="true"
                className="mt-3.5 flex h-2 w-full overflow-hidden rounded-full bg-(--bg-muted)"
              >
                <div style={{ width: `${surplusPct}%`, backgroundColor: "var(--surplus)" }} />
                <div style={{ width: `${balancedPct}%`, backgroundColor: "var(--seimbang)" }} />
                <div style={{ width: `${defisitPct}%`, backgroundColor: "var(--defisit)" }} />
              </div>

              <div className="mt-2 flex items-center justify-between text-xs font-semibold tabular-nums">
                <span className="text-(--surplus-ink)">
                  ↗ {formatAngka(data.jumlah_status.surplus)}
                </span>
                <span className="text-(--seimbang-ink)">
                  – {formatAngka(data.jumlah_status.balanced)}
                </span>
                <span className="text-(--defisit-ink)">
                  ↘ {formatAngka(data.jumlah_status.defisit)}
                </span>
              </div>
            </div>
          </div>

          {/* 4 Ubin Angka Sejajar */}
          <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-[16px] border border-(--line) bg-(--bg) p-5">
              <p className="font-serif text-[clamp(26px,2.6vw,34px)] leading-tight font-semibold text-(--ink) tabular-nums">
                {formatJutaTon(data.produksi_beras_ton)} jt
              </p>
              <p className="mt-1 text-sm text-(--muted-ink)">Produksi beras (ton)</p>
            </div>

            <div className="rounded-[16px] border border-(--line) bg-(--bg) p-5">
              <p className="font-serif text-[clamp(26px,2.6vw,34px)] leading-tight font-semibold text-(--ink) tabular-nums">
                {formatJutaTon(data.kebutuhan_beras_ton)} jt
              </p>
              <p className="mt-1 text-sm text-(--muted-ink)">Estimasi kebutuhan (ton)</p>
            </div>

            <div className="rounded-[16px] border border-(--line) bg-(--bg) p-5">
              <p className="font-serif text-[clamp(26px,2.6vw,34px)] leading-tight font-semibold text-(--surplus-ink) tabular-nums">
                {formatAngka(data.jumlah_status.surplus)}
              </p>
              <p className="mt-1 text-sm text-(--muted-ink)">Provinsi surplus</p>
            </div>

            <div className="rounded-[16px] border border-(--line) bg-(--bg) p-5">
              <p className="font-serif text-[clamp(26px,2.6vw,34px)] leading-tight font-semibold text-(--defisit-ink) tabular-nums">
                {formatAngka(data.jumlah_status.defisit)}
              </p>
              <p className="mt-1 text-sm text-(--muted-ink)">Provinsi defisit</p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. PETA (id="peta") — tata letak bento di latar --bg-soft */}
      <section
        aria-labelledby="judul-peta"
        className="border-t border-(--line) bg-(--bg-soft) py-24 sm:py-28"
        id="peta"
      >
        <div className="mx-auto max-w-[1200px] px-6 sm:px-8">
          <div className="grid items-end gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <SectionPill label="Peta" />
              <h2
                className="mt-4 text-[clamp(32px,4.4vw,52px)] leading-[1.08] font-medium tracking-[-0.02em] text-(--ink)"
                id="judul-peta"
              >
                Klik provinsi,
                <span className="block font-serif font-medium italic text-(--primary)">
                  baca neracanya.
                </span>
              </h2>
            </div>

            <p className="text-base leading-relaxed text-(--text) lg:col-span-5 lg:pb-1">
              Pratinjau peta {provinceCountText} provinsi. Buka Peta Beras untuk lapisan lengkap,
              filter pulau, dan rincian tiap provinsi.
            </p>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {/* Kiri (flex 2, min-height 600px): placeholder pratinjau Peta Beras */}
            <div className="relative flex min-h-[520px] flex-col justify-between rounded-[28px] lg:col-span-2 lg:min-h-[600px]">
              {/* GANTI ASET: Tangkapan layar / visual editorial Peta Beras RiceGuard (rasio 4:3, min 1200x900px) */}
              <AssetPlaceholder
                alt="Pratinjau antarmuka Peta Beras 38 provinsi RiceGuard"
                className="min-h-[520px] w-full flex-1 rounded-[28px] lg:min-h-[600px]"
                height={900}
                hint={selectedPreviewMeta.hint}
                label="PLACEHOLDER ASET UTAMA"
                width={1200}
              />

              {/* 3 pil lapisan di sudut kiri atas */}
              <div
                aria-label="Pilih lapisan pratinjau peta"
                className="absolute top-4 left-4 z-20 flex flex-wrap gap-2 sm:top-5 sm:left-5"
                role="group"
              >
                {PREVIEW_LAYERS.map((layer) => {
                  const active = activePreviewLayer === layer.key
                  return (
                    <button
                      aria-pressed={active}
                      className={cn(
                        "min-h-11 cursor-pointer rounded-full border px-4 text-[13.5px] transition-colors sm:min-h-9",
                        active
                          ? "border-(--primary) bg-(--primary) font-semibold text-white"
                          : "border-(--line-strong) bg-(--bg) font-medium text-(--text) hover:bg-(--bg-muted) hover:text-(--ink)",
                      )}
                      key={layer.key}
                      onClick={() => setActivePreviewLayer(layer.key)}
                      type="button"
                    >
                      {layer.label}
                    </button>
                  )
                })}
              </div>

              {/* Kartu putih melayang yang menjorok keluar tepi kiri pada desktop */}
              {mapPreviewDeficit && mapPreviewStatusInfo ? (
                <div className="z-20 mx-4 -mt-20 mb-4 rounded-[20px] border border-(--line-strong) bg-(--bg) p-5 text-left shadow-[0_18px_44px_-14px_rgba(16,38,26,0.32)] sm:mx-5 lg:absolute lg:bottom-6 lg:left-0 lg:mx-0 lg:mt-0 lg:mb-0 lg:-ml-6 lg:w-76">
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate text-base font-semibold text-(--ink)">
                      {mapPreviewDeficit.provinsi}
                    </p>
                    <Badge
                      className={cn(
                        "shrink-0 gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-semibold",
                        mapPreviewStatusInfo.kelas,
                      )}
                      variant="outline"
                    >
                      <StatusIcon className="size-3.5" status={mapPreviewDeficit.status} />
                      <span>{mapPreviewStatusInfo.label}</span>
                    </Badge>
                  </div>

                  <p className="mt-2 font-serif text-3xl leading-none font-semibold text-(--defisit-ink) tabular-nums">
                    {formatAngka(mapPreviewDeficit.rice_balance_ton)}{" "}
                    <span className="font-sans text-sm font-normal text-(--muted-ink)">ton</span>
                  </p>

                  {mapPreviewSupplier ? (
                    <p className="mt-2 text-xs text-(--muted-ink) tabular-nums">
                      dipasok {mapPreviewSupplier.dari} · {formatKm(mapPreviewSupplier.jarak_km)}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {/* Chip kecil di kanan bawah */}
              <Link
                className="absolute right-4 bottom-4 z-20 inline-flex min-h-11 items-center gap-1.5 rounded-full bg-(--primary-deep)/92 px-4 text-[12.5px] font-semibold text-white transition-colors hover:bg-(--primary) sm:right-5 sm:bottom-5 sm:min-h-9 dark:bg-(--primary) dark:text-[#09150f]"
                to={`/peta?layer=${activePreviewLayer}${tahun ? `&tahun=${tahun}` : ""}`}
              >
                <span>Klik provinsi untuk detail</span>
              </Link>
            </div>

            {/* Kanan (flex 1): 3 kartu bertingkat dengan karakter berbeda */}
            <div className="flex flex-col gap-5">
              {/* Kartu 1: Mint — Cakupan nasional · 38 provinsi */}
              <div className="rounded-[28px] border border-(--mint-border) bg-(--mint) p-6">
                <p className="text-xs font-semibold tracking-[0.06em] text-(--primary-deep) tabular-nums">
                  Cakupan nasional · {provinceCountText} provinsi
                </p>

                <div className="mt-5 grid grid-cols-3 gap-3">
                  <Link
                    className="rounded-2xl px-1 py-1 transition-opacity hover:opacity-80"
                    to={`/analisis?status=surplus${tahun ? `&tahun=${tahun}` : ""}`}
                  >
                    <p className="font-serif text-[34px] leading-none font-semibold text-(--surplus-ink) tabular-nums">
                      {formatAngka(data.jumlah_status.surplus)}
                    </p>
                    <p className="mt-2 text-xs font-semibold text-(--surplus-ink)">↗ Surplus</p>
                  </Link>

                  <Link
                    className="rounded-2xl px-1 py-1 transition-opacity hover:opacity-80"
                    to={`/analisis?status=balanced${tahun ? `&tahun=${tahun}` : ""}`}
                  >
                    <p className="font-serif text-[34px] leading-none font-semibold text-(--ink) tabular-nums">
                      {formatAngka(data.jumlah_status.balanced)}
                    </p>
                    <p className="mt-2 text-xs font-semibold text-(--muted-ink)">– Seimbang</p>
                  </Link>

                  <Link
                    className="rounded-2xl px-1 py-1 transition-opacity hover:opacity-80"
                    to={`/analisis?status=defisit${tahun ? `&tahun=${tahun}` : ""}`}
                  >
                    <p className="font-serif text-[34px] leading-none font-semibold text-(--defisit-ink) tabular-nums">
                      {formatAngka(data.jumlah_status.defisit)}
                    </p>
                    <p className="mt-2 text-xs font-semibold text-(--defisit-ink)">↘ Defisit</p>
                  </Link>
                </div>
              </div>

              {/* Kartu 2: Putih — 3 provinsi defisit terbesar */}
              <div className="flex-1 rounded-[28px] border border-(--line) bg-(--bg) p-6">
                <p className="text-sm font-semibold text-(--ink)">3 provinsi defisit terbesar</p>

                <ul className="mt-4 divide-y divide-(--line)">
                  {topDeficitProvinces.map((prov) => (
                    <li key={prov.kode_bps}>
                      <Link
                        className="flex min-h-12 items-center justify-between gap-3 py-3 text-sm transition-colors hover:text-(--primary-deep)"
                        to={`/peta?prov=${prov.kode_bps}${tahun ? `&tahun=${tahun}` : ""}`}
                      >
                        <span className="truncate font-medium text-(--ink)">{prov.provinsi}</span>
                        <span className="shrink-0 font-semibold text-(--defisit-ink) tabular-nums">
                          {formatAngka(prov.rice_balance_ton)}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Kartu 3: Putih berbingkai — Buka Peta Beras Lengkap + tombol bulat hijau */}
              <Link
                className="group flex min-h-22 items-center justify-between gap-4 rounded-[28px] border border-(--line-strong) bg-(--bg) px-6 py-5 transition-colors hover:border-(--primary) hover:bg-(--primary-tint)/35"
                to={`/peta?layer=${activePreviewLayer}${tahun ? `&tahun=${tahun}` : ""}`}
              >
                <span className="text-base font-semibold text-(--ink)">
                  Buka Peta Beras Lengkap
                </span>
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-(--primary) text-white transition-colors group-hover:bg-(--primary-deep)">
                  <ArrowRight aria-hidden="true" className="size-5" />
                </span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5. CARA KERJA (id="cara-kerja") — 4 langkah berderet + contoh nyata 2 kartu dari data aktual */}
      <section
        aria-labelledby="judul-cara-kerja"
        className="border-t border-(--line) bg-(--bg) py-24 sm:py-28"
        id="cara-kerja"
      >
        <div className="mx-auto max-w-[1200px] px-6 sm:px-8">
          <div className="grid items-end gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <SectionPill label={caraKerja?.title || "Cara kerja"} />
              <h2
                className="mt-4 text-[clamp(32px,4.4vw,52px)] leading-[1.08] font-medium tracking-[-0.02em] text-(--ink)"
                id="judul-cara-kerja"
              >
                Dari data mentah
                <span className="block font-serif font-medium italic text-(--primary)">
                  ke rekomendasi pemasok.
                </span>
              </h2>
            </div>

            <p className="text-base leading-relaxed text-(--text) lg:col-span-5 lg:pb-1">
              Empat langkah dari data BPS dan Bapanas sampai daftar pemasok terdekat untuk setiap
              provinsi defisit.
            </p>
          </div>

          <ol className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {WORK_STEP_META.map((meta, idx) => (
              <li className="flex flex-col" key={meta.title}>
                <div className="flex items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-(--primary-tint) text-sm font-bold text-(--primary-deep) tabular-nums">
                    {idx + 1}
                  </span>
                  <span
                    aria-hidden="true"
                    className="h-px flex-1 bg-(--primary-tint-2)"
                  />
                </div>
                <h3 className="mt-5 text-lg font-semibold tracking-tight text-(--ink)">
                  {meta.title}
                </h3>
                <div className="mt-2.5 rounded-[10px] bg-(--bg-muted) px-3 py-2 font-mono text-[12.5px] text-(--primary-deep)">
                  {meta.formula}
                </div>
                {workSteps[idx] ? (
                  <p className="mt-2.5 text-sm leading-relaxed text-(--muted-ink)">
                    {workSteps[idx]}
                  </p>
                ) : null}
              </li>
            ))}
          </ol>

          {/* Contoh nyata dari data aktual: pasangan alokasi utama */}
          {topExampleFlow ? (
            <div className="mt-14 rounded-[28px] border border-(--line) bg-(--bg-soft) p-6 sm:p-8">
              <p className="text-xs font-semibold tracking-[0.08em] uppercase text-(--muted-ink)">
                Contoh dari data: kekurangan {topExampleFlow.ke}
              </p>

              <div className="mt-5 grid items-center gap-5 lg:grid-cols-[1fr_auto_1fr]">
                {/* Kartu Pemasok */}
                <div className="rounded-[16px] border border-(--line) bg-(--bg) p-5">
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      className="text-lg font-semibold text-(--ink) hover:text-(--primary-deep) hover:underline"
                      to={`/analisis/${topExampleFlow.dari_kode}${tahunSuffix}`}
                    >
                      {topExampleFlow.dari}
                    </Link>
                    <Badge
                      className="gap-1 rounded-full border-(--surplus)/25 bg-(--surplus-bg) px-2.5 py-0.5 text-[12px] font-semibold text-(--surplus-ink)"
                      variant="outline"
                    >
                      <ArrowUpRight aria-hidden="true" className="size-3.5" />
                      <span>Surplus</span>
                    </Badge>
                  </div>

                  {exampleFromProv ? (
                    <dl className="mt-4 space-y-2 border-t border-(--line) pt-3 text-sm tabular-nums">
                      <div className="flex justify-between gap-2">
                        <dt className="text-(--muted-ink)">Produksi beras</dt>
                        <dd className="font-medium text-(--ink)">
                          {formatTon(exampleFromProv.produksi_beras_ton)}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-(--muted-ink)">Estimasi kebutuhan</dt>
                        <dd className="font-medium text-(--ink)">
                          {formatTon(exampleFromProv.kebutuhan_beras_ton)}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-(--muted-ink)">Neraca</dt>
                        <dd className="font-semibold text-(--surplus-ink)">
                          +{formatTon(exampleFromProv.rice_balance_ton)}
                        </dd>
                      </div>
                    </dl>
                  ) : null}
                </div>

                {/* Tengah: panah alokasi + ton + jarak garis lurus */}
                <div className="flex flex-col items-center justify-center px-2 text-center tabular-nums">
                  <span className="text-xs font-medium text-(--muted-ink)">dialokasikan</span>
                  <p className="mt-1 font-serif text-2xl font-semibold text-(--primary-deep)">
                    {formatTon(topExampleFlow.ton)}
                  </p>
                  <div className="mt-1.5 flex items-center gap-2 text-xs font-medium text-(--muted-ink)">
                    <span>{formatKm(topExampleFlow.jarak_km)}</span>
                    <ArrowRight aria-hidden="true" className="size-4 text-(--primary)" />
                  </div>
                </div>

                {/* Kartu Penerima */}
                <div className="rounded-[16px] border border-(--line) bg-(--bg) p-5">
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      className="text-lg font-semibold text-(--ink) hover:text-(--primary-deep) hover:underline"
                      to={`/analisis/${topExampleFlow.ke_kode}${tahunSuffix}`}
                    >
                      {topExampleFlow.ke}
                    </Link>
                    <Badge
                      className="gap-1 rounded-full border-(--defisit)/25 bg-(--defisit-bg) px-2.5 py-0.5 text-[12px] font-semibold text-(--defisit-ink)"
                      variant="outline"
                    >
                      <ArrowDownRight aria-hidden="true" className="size-3.5" />
                      <span>Defisit</span>
                    </Badge>
                  </div>

                  {exampleToProv ? (
                    <dl className="mt-4 space-y-2 border-t border-(--line) pt-3 text-sm tabular-nums">
                      <div className="flex justify-between gap-2">
                        <dt className="text-(--muted-ink)">Produksi beras</dt>
                        <dd className="font-medium text-(--ink)">
                          {formatTon(exampleToProv.produksi_beras_ton)}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-(--muted-ink)">Estimasi kebutuhan</dt>
                        <dd className="font-medium text-(--ink)">
                          {formatTon(exampleToProv.kebutuhan_beras_ton)}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-(--muted-ink)">Neraca</dt>
                        <dd className="font-semibold text-(--defisit-ink)">
                          {formatTon(exampleToProv.rice_balance_ton)}
                        </dd>
                      </div>
                    </dl>
                  ) : null}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm text-(--muted-ink)">
                <p className="max-w-[74ch] leading-relaxed tabular-nums">
                  {topExampleFlow.dari} dipilih karena merupakan provinsi surplus terdekat (
                  {formatKm(topExampleFlow.jarak_km)})
                  {coveragePct !== null
                    ? ` dan menutup ${formatAngka(coveragePct, 1)}% kebutuhan ${topExampleFlow.ke}`
                    : ""}
                  . Daftar lengkap {formatAngka(flowsQuery.data?.length ?? 0)} pasangan alokasi ada
                  di dashboard.
                </p>

                <Link
                  className="inline-flex min-h-11 shrink-0 items-center gap-1.5 font-semibold text-(--primary) underline-offset-4 hover:text-(--primary-deep) hover:underline sm:min-h-0"
                  to={`/rekomendasi${tahunSuffix}`}
                >
                  <span>Buka Rekomendasi</span>
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* 6. DATA & BATASAN (id="data") — tata letak editorial di latar --bg-soft */}
      <section
        aria-labelledby="judul-data"
        className="border-t border-(--line) bg-(--bg-soft) py-24 sm:py-28"
        id="data"
      >
        <div className="mx-auto max-w-[1200px] px-6 sm:px-8">
          <div className="grid items-end gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <SectionPill label="Data & batasan" />
              <h2
                className="mt-4 text-[clamp(32px,4.4vw,52px)] leading-[1.08] font-medium tracking-[-0.02em] text-(--ink)"
                id="judul-data"
              >
                Sumber resmi,
                <span className="block font-serif font-medium italic text-(--primary)">
                  batasan yang terbuka.
                </span>
              </h2>
            </div>

            <p className="text-base leading-relaxed text-(--text) lg:col-span-5 lg:pb-1">
              Setiap angka berasal dari data resmi. Batasannya ditulis terang agar hasilnya dibaca
              dengan tepat.
            </p>
          </div>

          {/* Tabel sumber data editorial tanpa kotak kartu */}
          {sources.data && sources.data.length > 0 ? (
            <div className="mt-10 overflow-x-auto">
              <table className="w-full min-w-[600px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-(--line-strong) text-xs font-semibold tracking-[0.08em] uppercase text-(--muted-ink)">
                    <th className="py-3 pr-6">Sumber data</th>
                    <th className="py-3 pr-6">Dataset</th>
                    <th className="py-3 text-right">Tahun</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-(--line)">
                  {sources.data.map((s) => (
                    <tr className="transition-colors hover:bg-(--bg-muted)/70" key={s.id}>
                      <td className="py-4 pr-6 font-semibold whitespace-nowrap text-(--primary-deep)">
                        {s.instansi}
                      </td>
                      <td className="py-4 pr-6 text-(--ink)">
                        <span className="font-medium">{s.nama}</span>
                        {s.tabel_resmi ? (
                          <span className="ml-2 text-(--muted-ink)">({s.tabel_resmi})</span>
                        ) : null}
                      </td>
                      <td className="py-4 text-right whitespace-nowrap text-(--muted-ink) tabular-nums">
                        <span>
                          {s.tahun ?? "—"}
                          {s.diperbarui ? ` · diperbarui ${s.diperbarui}` : ""}
                        </span>
                        {s.url ? (
                          <a
                            className="ml-3 inline-flex items-center gap-1 font-medium text-(--primary) underline-offset-4 hover:text-(--primary-deep) hover:underline"
                            href={s.url}
                            rel="noreferrer"
                            target="_blank"
                          >
                            <span>Rujukan</span>
                            <ExternalLink aria-hidden="true" className="size-3" />
                          </a>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}

          {/* Dua kolom editorial: kiri pernyataan serif + tautan, kanan daftar bernomor batasan klaim */}
          <div className="mt-14 grid gap-10 border-t border-(--line) pt-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold tracking-[0.08em] uppercase text-(--muted-ink)">
                {batasan?.title || "Batasan klaim"}
              </p>

              <blockquote className="mt-4 font-serif text-[clamp(26px,3vw,36px)] leading-[1.22] font-medium text-(--ink)">
                Neraca = produksi − estimasi konsumsi.
                <span className="mt-1 block italic text-(--primary)">
                  Bukan stok beras aktual.
                </span>
              </blockquote>

              <Link
                className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-(--primary-deep) underline-offset-4 transition-colors hover:text-(--primary) hover:underline sm:min-h-0"
                to={`/data${tahunSuffix}#batasan`}
              >
                <span>Baca metodologi lengkap</span>
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </div>

            {limitationPoints.length > 0 ? (
              <ol className="divide-y divide-(--line) lg:col-span-7">
                {limitationPoints.map((point, idx) => (
                  <li
                    className="flex items-start gap-4 py-4 first:pt-0 text-sm leading-relaxed text-(--text)"
                    key={`${idx}-${point.slice(0, 18)}`}
                  >
                    <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border border-(--line-strong) bg-(--bg) font-mono text-xs font-semibold text-(--primary-deep) tabular-nums">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="min-w-0 [overflow-wrap:anywhere]">{point}</span>
                  </li>
                ))}
              </ol>
            ) : null}
          </div>
        </div>
      </section>

      {/* 7. FOOTER TERANG EDITORIAL */}
      <LandingFooter
        activeYear={activeYear}
        deficitCount={data.jumlah_status.defisit}
        tahunSuffix={tahunSuffix}
      />
    </div>
  )
}
