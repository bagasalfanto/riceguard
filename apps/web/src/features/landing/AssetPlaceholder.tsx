import { Image as ImageIcon } from "lucide-react"

import { cn } from "@/lib/utils"

/** Data URI transparan 1x1 agar <img> valid secara semantik & siap diganti path foto asli. */
const TRANSPARENT_PLACEHOLDER_SRC =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1'/%3E"

export interface AssetPlaceholderProps {
  label: string
  hint?: string
  alt: string
  width: number
  height: number
  compact?: boolean
  className?: string
  children?: React.ReactNode
}

/**
 * Placeholder aset resmi sesuai spesifikasi desain RiceGuard:
 * bingkai putus-putus --line-dashed + arsir diagonal halus + elemen <img> ber-alt/width/height tetap.
 */
export function AssetPlaceholder({
  label,
  hint,
  alt,
  width,
  height,
  compact = false,
  className,
  children,
}: AssetPlaceholderProps) {
  return (
    <div
      className={cn(
        "riceguard-asset-placeholder relative overflow-hidden",
        compact ? "inline-flex items-center justify-center" : "flex items-center justify-center",
        className,
      )}
    >
      <img
        alt={alt}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
        decoding="async"
        height={height}
        loading="lazy"
        src={TRANSPARENT_PLACEHOLDER_SRC}
        width={width}
      />

      <div
        className={cn(
          "relative z-10 flex flex-col items-center justify-center text-center select-none",
          compact ? "px-2.5 py-0.5" : "gap-1.5 px-4 py-6",
        )}
      >
        <div
          className={cn(
            "inline-flex items-center gap-1.5 font-mono font-semibold tracking-[0.08em] uppercase text-(--muted-ink)",
            compact ? "text-[10px]" : "text-xs",
          )}
        >
          <ImageIcon
            aria-hidden="true"
            className={cn("shrink-0 text-(--primary)", compact ? "size-3" : "size-4")}
          />
          <span>{label}</span>
        </div>
        {hint && !compact ? (
          <p className="max-w-[34ch] text-xs leading-relaxed text-(--muted-soft)">{hint}</p>
        ) : null}
      </div>

      {children}
    </div>
  )
}
