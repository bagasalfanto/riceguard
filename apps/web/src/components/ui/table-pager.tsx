import { useMemo, useState } from "react"

import { Button } from "@/components/ui/button"
import { formatAngka } from "@/lib/format"

export const UKURAN_HALAMAN = 25

/** Paginasi klien: halaman kembali ke 1 saat `resetKey` berubah (mis. filter atau urutan). */
export function usePaginasi<T>(items: T[], resetKey = "", ukuran = UKURAN_HALAMAN) {
  const [state, setState] = useState({ key: resetKey, page: 1 })
  const total = items.length
  const totalHalaman = Math.max(1, Math.ceil(total / ukuran))
  const requested = state.key === resetKey ? state.page : 1
  const page = Math.min(Math.max(1, requested), totalHalaman)
  const offset = (page - 1) * ukuran
  // Identitas array stabil: TanStack Table me-reset state tiap `data` baru, memicu loop render tanpa akhir.
  const pageItems = useMemo(() => items.slice(offset, offset + ukuran), [items, offset, ukuran])

  return {
    page,
    totalHalaman,
    total,
    ukuran,
    offset,
    pageItems,
    setPage: (next: number) => setState({ key: resetKey, page: next }),
  }
}

export interface TablePagerProps {
  page: number
  totalHalaman: number
  total: number
  ukuran: number
  offset: number
  onPageChange: (page: number) => void
  className?: string
}

export function TablePager({
  page,
  totalHalaman,
  total,
  ukuran,
  offset,
  onPageChange,
  className,
}: TablePagerProps) {
  if (total <= ukuran) return null
  const awal = offset + 1
  const akhir = Math.min(total, offset + ukuran)

  return (
    <nav
      aria-label="Paginasi tabel"
      className={
        className ??
        "flex flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs text-muted-foreground sm:px-5"
      }
    >
      <span className="tabular-nums">
        Menampilkan {formatAngka(awal)}-{formatAngka(akhir)} dari {formatAngka(total)}
      </span>
      <div className="flex items-center gap-2">
        <Button
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          size="sm"
          type="button"
          variant="outline"
        >
          Sebelumnya
        </Button>
        <span className="tabular-nums">
          {formatAngka(page)} / {formatAngka(totalHalaman)}
        </span>
        <Button
          disabled={page >= totalHalaman}
          onClick={() => onPageChange(page + 1)}
          size="sm"
          type="button"
          variant="outline"
        >
          Berikutnya
        </Button>
      </div>
    </nav>
  )
}
