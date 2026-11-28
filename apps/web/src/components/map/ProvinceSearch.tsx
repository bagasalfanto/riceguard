import { useEffect, useId, useMemo, useRef, useState } from "react"
import { Search, X } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { ProvinceRecord } from "@/features/map/mapData"
import { formatAngka } from "@/lib/format"
import { tampilanStatus } from "@/lib/status"
import { cn } from "@/lib/utils"

const MAX_SEARCH_RESULTS = 50

export interface ProvinceSearchProps {
  provinces: ProvinceRecord[]
  selectedCode?: string | null
  onSelect: (province: ProvinceRecord) => void
  className?: string
}

export function ProvinceSearch({
  provinces,
  selectedCode = null,
  onSelect,
  className,
}: ProvinceSearchProps) {
  const listboxId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const blurTimerRef = useRef<number | null>(null)
  const [query, setQuery] = useState("")
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)

  const selectedProvinceName = useMemo(() => {
    if (!selectedCode) return null
    return provinces.find((p) => p.kode_bps === selectedCode)?.provinsi ?? null
  }, [provinces, selectedCode])

  useEffect(() => {
    if (!selectedCode) {
      setQuery("")
      return
    }
    if (selectedProvinceName !== null) {
      setQuery(selectedProvinceName)
    }
  }, [selectedCode, selectedProvinceName])

  useEffect(() => {
    return () => {
      if (blurTimerRef.current !== null) {
        window.clearTimeout(blurTimerRef.current)
      }
    }
  }, [])

  const clearBlurTimer = () => {
    if (blurTimerRef.current !== null) {
      window.clearTimeout(blurTimerRef.current)
      blurTimerRef.current = null
    }
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const sorted = [...provinces].sort((a, b) =>
      (a.provinsi ?? "").localeCompare(b.provinsi ?? "", "id-ID"),
    )
    if (!q) return sorted
    return sorted.filter(
      (p) =>
        (p.provinsi ?? "").toLowerCase().includes(q) ||
        (p.pulau ?? "").toLowerCase().includes(q) ||
        (p.kode_bps ?? "").toLowerCase().includes(q),
    )
  }, [provinces, query])

  const visibleOptions = useMemo(() => filtered.slice(0, MAX_SEARCH_RESULTS), [filtered])

  const commitSelection = (province: ProvinceRecord) => {
    clearBlurTimer()
    setQuery(province.provinsi ?? "")
    setOpen(false)
    onSelect(province)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setOpen(true)
      setActiveIndex((prev) =>
        visibleOptions.length === 0 ? 0 : (prev + 1) % visibleOptions.length,
      )
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setOpen(true)
      setActiveIndex((prev) =>
        visibleOptions.length === 0
          ? 0
          : (prev - 1 + visibleOptions.length) % visibleOptions.length,
      )
    } else if (e.key === "Enter") {
      if (visibleOptions.length > 0) {
        e.preventDefault()
        const target = visibleOptions[Math.min(activeIndex, visibleOptions.length - 1)]
        commitSelection(target)
      }
    } else if (e.key === "Escape") {
      setOpen(false)
    }
  }

  const activeOption =
    open && visibleOptions[activeIndex]
      ? `${listboxId}-opt-${visibleOptions[activeIndex].kode_bps}`
      : undefined

  return (
    <div className={cn("relative", className)}>
      <div className="relative">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          aria-activedescendant={activeOption}
          aria-autocomplete="list"
          aria-controls={listboxId}
          aria-expanded={open}
          aria-label="Cari provinsi"
          className="rounded-xl border-(--hud-border) bg-(--hud-bg) pr-8 pl-8 shadow-(--hud-shadow) backdrop-blur-md"
          onBlur={() => {
            clearBlurTimer()
            blurTimerRef.current = window.setTimeout(() => {
              setOpen(false)
              blurTimerRef.current = null
            }, 150)
          }}
          onChange={(e) => {
            setQuery(e.target.value)
            setActiveIndex(0)
            setOpen(true)
          }}
          onFocus={() => {
            clearBlurTimer()
            setOpen(true)
          }}
          onKeyDown={handleKeyDown}
          placeholder="Cari provinsi (Enter untuk buka)..."
          ref={inputRef}
          role="combobox"
          type="text"
          value={query}
        />
        {query ? (
          <Button
            aria-label="Hapus pencarian provinsi"
            className="absolute top-1/2 right-1 size-7 -translate-y-1/2 rounded-full"
            onClick={() => {
              clearBlurTimer()
              setQuery("")
              setActiveIndex(0)
              setOpen(true)
              inputRef.current?.focus()
            }}
            size="icon-xs"
            type="button"
            variant="ghost"
          >
            <X aria-hidden="true" className="size-3.5" />
          </Button>
        ) : null}
      </div>

      {open ? (
        <ul
          aria-label="Daftar provinsi"
          className="absolute z-50 mt-1.5 max-h-64 w-full overflow-y-auto rounded-xl border bg-popover p-1 text-popover-foreground shadow-(--hud-shadow)"
          id={listboxId}
          role="listbox"
        >
          {visibleOptions.length === 0 ? (
            <li className="px-2.5 py-2 text-xs text-muted-foreground">
              Provinsi tidak ditemukan.
            </li>
          ) : (
            <>
              {visibleOptions.map((province, index) => {
                const statusInfo = tampilanStatus(province.status)
                const isActive = index === activeIndex
                const isSelected = province.kode_bps === selectedCode
                const namaTeks = province.provinsi ?? "—"
                const pulauTeks = province.pulau ?? "—"
                const kodeTeks = province.kode_bps ?? "—"
                const metaTeks = `${pulauTeks} · BPS ${kodeTeks}`

                return (
                  <li
                    aria-selected={isSelected}
                    className={cn(
                      "flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs transition-colors",
                      isActive ? "bg-accent text-accent-foreground" : "hover:bg-accent/60",
                      isSelected && "font-semibold",
                    )}
                    id={`${listboxId}-opt-${province.kode_bps}`}
                    key={province.kode_bps}
                    onMouseDown={(e) => {
                      e.preventDefault()
                      commitSelection(province)
                    }}
                    onMouseEnter={() => setActiveIndex(index)}
                    role="option"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate" title={namaTeks}>
                        {namaTeks}
                      </div>
                      <div className="truncate text-[11px] text-muted-foreground" title={metaTeks}>
                        <span>{pulauTeks}</span> &middot;{" "}
                        <span className="font-mono tabular-nums">BPS {kodeTeks}</span>
                      </div>
                    </div>
                    <Badge
                      className={cn("shrink-0 text-[10px]", statusInfo.kelas)}
                      variant="outline"
                    >
                      {statusInfo.label}
                    </Badge>
                  </li>
                )
              })}
              {filtered.length > MAX_SEARCH_RESULTS ? (
                <li
                  className="border-t px-2.5 py-1.5 text-[11px] text-muted-foreground tabular-nums"
                  role="presentation"
                >
                  Menampilkan {MAX_SEARCH_RESULTS} dari {formatAngka(filtered.length)} hasil
                </li>
              ) : null}
            </>
          )}
        </ul>
      ) : null}
    </div>
  )
}
