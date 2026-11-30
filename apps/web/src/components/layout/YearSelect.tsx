import { useQuery } from "@tanstack/react-query"
import { CalendarDays } from "lucide-react"

import { Skeleton } from "@/components/ui/skeleton"
import { useTahun } from "@/hooks/useTahun"
import { apiGet } from "@/lib/api"
import type { MetaYears } from "@/lib/tipe-api"

/**
 * Pemilih tahun global. Selama hanya ada satu tahun, tampil sebagai pil statis "Data 2025".
 */
export function YearSelect() {
  const { tahun, setTahun } = useTahun()
  const { data, isLoading, isError } = useQuery({
    queryKey: ["meta-years"],
    queryFn: () => apiGet<MetaYears>("/meta/years"),
    staleTime: 5 * 60 * 1000,
  })

  const daftar = data?.tahun ?? []
  // Tahun dari URL yang tidak ada di daftar: jatuh ke tahun terbaru agar select tidak kosong.
  const tahunValid = tahun !== undefined && daftar.some((t) => t.tahun === tahun)
  const aktif =
    tahunValid || daftar.length === 0 ? (tahun ?? data?.tahun_terbaru ?? undefined) : (data?.tahun_terbaru ?? daftar[0]?.tahun)

  if (isLoading) {
    return <Skeleton aria-label="Memuat tahun data" className="h-9 min-h-9 w-24 rounded-full" />
  }

  if (isError) {
    return (
      <span className="inline-flex min-h-9 items-center gap-2 rounded-full border border-border/80 bg-card px-3 text-xs font-medium text-muted-foreground">
        <CalendarDays aria-hidden="true" className="size-3.5 shrink-0 text-primary dark:text-muted-foreground" />
        <span>{tahun ? `Data ${tahun}` : "Tahun tidak termuat"}</span>
      </span>
    )
  }

  if (daftar.length <= 1) {
    return (
      <span className="inline-flex min-h-9 items-center gap-2 rounded-full border border-border/80 bg-card px-3 text-xs font-medium text-foreground tabular-nums">
        <CalendarDays aria-hidden="true" className="size-3.5 shrink-0 text-primary dark:text-muted-foreground" />
        <span>{aktif ? `Data ${aktif}` : "Belum ada data"}</span>
      </span>
    )
  }

  return (
    <label className="inline-flex min-h-9 items-center gap-2 rounded-full border border-input bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent/60">
      <CalendarDays aria-hidden="true" className="size-3.5 shrink-0 text-primary dark:text-muted-foreground" />
      <span className="sr-only">Pilih tahun data</span>
      <select
        className="min-w-0 cursor-pointer bg-transparent pr-1 text-xs font-medium text-foreground tabular-nums outline-none"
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
