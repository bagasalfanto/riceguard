import { useQuery } from "@tanstack/react-query"
import { CalendarDays } from "lucide-react"

import { useTahun } from "@/hooks/useTahun"
import { apiGet } from "@/lib/api"
import type { MetaYears } from "@/lib/tipe-api"

/**
 * Pemilih tahun global. Selama hanya ada satu tahun, tampil sebagai pil statis "Data 2025".
 */
export function YearSelect() {
  const { tahun, setTahun } = useTahun()
  const { data } = useQuery({
    queryKey: ["meta-years"],
    queryFn: () => apiGet<MetaYears>("/meta/years"),
    staleTime: 5 * 60 * 1000,
  })

  const daftar = data?.tahun ?? []
  const aktif = tahun ?? data?.tahun_terbaru ?? undefined

  if (daftar.length <= 1) {
    return (
      <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border/80 bg-card px-3 text-xs font-medium text-foreground tabular-nums">
        <CalendarDays aria-hidden="true" className="size-3.5 text-primary" />
        <span>{aktif ? `Data ${aktif}` : "Belum ada data"}</span>
      </span>
    )
  }

  return (
    <label className="inline-flex h-8 items-center gap-1.5 rounded-full border border-input bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-accent/60">
      <CalendarDays aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
      <span className="sr-only">Pilih tahun data</span>
      <select
        className="cursor-pointer bg-transparent pr-1 text-xs font-medium text-foreground tabular-nums outline-none"
        onChange={(e) => setTahun(Number(e.target.value))}
        value={aktif ?? ""}
      >
        {daftar.map((t) => (
          <option className="bg-popover text-popover-foreground" key={t.tahun} value={t.tahun}>
            Data {t.tahun}
          </option>
        ))}
      </select>
    </label>
  )
}
