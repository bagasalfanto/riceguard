/**
 * Query TanStack untuk halaman Regional Analysis (`/analisis` dan `/analisis/:kode`).
 * Semua angka, pengurutan, filter, dan perhitungan berasal dari API FastAPI.
 */
import { useMemo } from "react"
import { useQuery } from "@tanstack/react-query"

import { ApiError, apiGet } from "@/lib/api"
import type {
  HetCheckResponse,
  HetListResponse,
  HetProvinceItem,
  HetSumberInfo,
  ProvinceDetailResponse,
  ProvincesResponse,
  RankingsResponse,
} from "@/lib/tipe-api"

export type AnalysisSortField =
  | "provinsi"
  | "penduduk"
  | "produksi"
  | "kebutuhan"
  | "balance"
  | "rasio"
  | "peringkat"

export type SortOrder = "asc" | "desc"
export type AnalysisRankingBy = "produksi" | "kebutuhan" | "balance"

export interface AnalysisFilterParams {
  tahun?: number
  status?: string
  pulau?: string
  q?: string
  sort?: AnalysisSortField
  order?: SortOrder
}

export function useAnalysisProvinces(params: AnalysisFilterParams) {
  const { tahun, status, pulau, q, sort = "peringkat", order = "desc" } = params

  return useQuery({
    queryKey: ["analysis-provinces", tahun, status || "", pulau || "", q || "", sort, order],
    queryFn: () =>
      apiGet<ProvincesResponse>("/provinces", {
        tahun,
        status: status || undefined,
        pulau: pulau || undefined,
        q: q || undefined,
        sort,
        order,
        limit: 100,
      }),
  })
}

export function usePulauOptions(tahun?: number) {
  const query = useAllProvinceOptions(tahun)

  const pulauList = useMemo(() => {
    const set = new Set<string>()
    for (const item of query.data?.items ?? []) {
      if (item.pulau) set.add(item.pulau)
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "id-ID"))
  }, [query.data])

  return pulauList
}

export function useAllProvinceOptions(tahun?: number) {
  return useQuery({
    queryKey: ["analysis-all-provinces", tahun],
    queryFn: () =>
      apiGet<ProvincesResponse>("/provinces", {
        tahun,
        sort: "provinsi",
        order: "asc",
        limit: 100,
      }),
    staleTime: 5 * 60 * 1000,
  })
}

interface StaticHetJson {
  sumber: HetSumberInfo
  satuan: string
  provinsi: HetProvinceItem[]
}

export function useHetProvinces() {
  const query = useQuery({
    queryKey: ["het-provinces", 2025],
    queryFn: async (): Promise<HetListResponse> => {
      try {
        return await apiGet<HetListResponse>("/het")
      } catch {
        const res = await fetch("/data/het-2025.json", {
          headers: { Accept: "application/json" },
        })
        if (!res.ok) {
          throw new Error(`Gagal memuat referensi HET (${res.status})`)
        }
        const raw = (await res.json()) as StaticHetJson
        return {
          sumber: raw.sumber,
          satuan: raw.satuan,
          items: raw.provinsi,
          total: raw.provinsi.length,
        }
      }
    },
    staleTime: Number.POSITIVE_INFINITY,
  })

  const byCode = useMemo(() => {
    const map = new Map<string, HetProvinceItem>()
    for (const item of query.data?.items ?? []) {
      map.set(item.kode_bps, item)
    }
    return map
  }, [query.data])

  return { ...query, byCode }
}

export function checkHargaHet(params: {
  kodeBps: string
  jenis: "medium" | "premium"
  harga: number
}): Promise<HetCheckResponse> {
  return apiGet<HetCheckResponse>("/het/check", {
    kode_bps: params.kodeBps,
    jenis: params.jenis,
    harga: params.harga,
  })
}

export function useAnalysisRankings(by: AnalysisRankingBy, tahun?: number, limit = 100) {
  return useQuery({
    queryKey: ["analysis-rankings", by, tahun, limit],
    queryFn: () => apiGet<RankingsResponse>("/rankings", { by, tahun, limit }),
  })
}

export interface MetricGlossaryItem {
  field: string
  label: string
  satuan?: string
  tooltip: string
  penjelasan: string
  rumus?: string
  sumber?: string
}

export interface MetricsDictionary {
  tahun: number
  catatan_umum: string
  metrik: MetricGlossaryItem[]
  template_ringkasan: Record<"surplus" | "balanced" | "defisit", string>
  catatan_jarak?: string
}

export function useMetricsDictionary() {
  return useQuery({
    queryKey: ["metrics-dictionary", 2025],
    queryFn: async () => {
      const res = await fetch("/data/metrics-2025.json", {
        headers: { Accept: "application/json" },
      })
      if (!res.ok) return null
      return (await res.json()) as MetricsDictionary
    },
    staleTime: Number.POSITIVE_INFINITY,
  })
}

export function useProvinceDetail(kodeBps: string, tahun?: number) {
  return useQuery({
    queryKey: ["province-detail", kodeBps, tahun],
    queryFn: () => apiGet<ProvinceDetailResponse>(`/provinces/${encodeURIComponent(kodeBps)}`, { tahun }),
    enabled: Boolean(kodeBps),
    retry: (failureCount, err) => {
      if (err instanceof ApiError && err.status === 404) return false
      return failureCount < 1
    },
  })
}
