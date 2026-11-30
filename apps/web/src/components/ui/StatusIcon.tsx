import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react"

import { cn } from "@/lib/utils"

/** Ikon arah status neraca beras (`surplus`, `balanced`, `defisit`). */
export function StatusIcon({
  status,
  className = "size-3.5",
}: {
  status: string
  className?: string
}) {
  const iconClass = cn("shrink-0", className)
  if (status === "surplus") return <ArrowUpRight aria-hidden="true" className={iconClass} />
  if (status === "balanced") return <Minus aria-hidden="true" className={iconClass} />
  return <ArrowDownRight aria-hidden="true" className={iconClass} />
}
