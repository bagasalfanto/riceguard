/**
 * Query TanStack untuk Dashboard. Semua angka dari API, tidak ada rumus di FE.
 */
import { useQuery } from "@tanstack/react-query"

import { apiGet } from "@/lib/api"
import type {
  ProvincesResponse,
  RankingsResponse,
  SummaryResponse,
} from "@/lib/tipe-api"

export type ByRanking = "produksi" | "kebutuhan" | "surplus" | "defisit"

export function useSummary(tahun?: number) {
  return useQuery({
    queryKey: ["summary", tahun],
    queryFn: () => apiGet<SummaryResponse>("/summary", { tahun }),
  })
}

export function useProvinces(tahun?: number) {
  return useQuery({
    queryKey: ["provinces", tahun],
    queryFn: async () => {
      const pageSize = 100
      const first = await apiGet<ProvincesResponse>("/provinces", {
        tahun,
        limit: pageSize,
        offset: 0,
      })

      const total = first.total ?? first.items.length
      if (first.items.length >= total || first.items.length === 0) {
        return first
      }

      const allItems = [...first.items]
      const maxPages = 20
      for (let page = 1; page < maxPages && allItems.length < total; page += 1) {
        const next = await apiGet<ProvincesResponse>("/provinces", {
          tahun,
          limit: pageSize,
          offset: allItems.length,
        })
        if (next.items.length === 0) break
        allItems.push(...next.items)
      }

      return { ...first, items: allItems }
    },
  })
}

export function useRankings(by: ByRanking, tahun?: number, limit = 5) {
  return useQuery({
    queryKey: ["rankings", by, tahun],
    queryFn: () => apiGet<RankingsResponse>("/rankings", { by, tahun, limit }),
  })
}
