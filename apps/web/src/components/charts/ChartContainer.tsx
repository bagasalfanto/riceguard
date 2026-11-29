import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

/**
 * Bingkai grafik: tinggi tetap (wajib untuk Recharts v3) dan label aksesibel.
 * Semua grafik memakai ini supaya tinggi, tipografi angka, dan pembacaan seragam.
 */
export function ChartContainer({
  label,
  height = 320,
  className,
  children,
}: {
  label: string
  height?: number
  className?: string
  children: ReactNode
}) {
  return (
    <figure
      aria-label={label}
      className={cn(
        "m-0 w-full rounded-lg text-sm text-foreground tabular-nums",
        className,
      )}
      role="group"
    >
      <div className="w-full" style={{ height }}>
        {children}
      </div>
    </figure>
  )
}
