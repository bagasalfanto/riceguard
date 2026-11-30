import { Moon, Sun } from "lucide-react"

import { Button } from "@/components/ui/button"
import { useTema } from "@/hooks/useTema"
import { cn } from "@/lib/utils"

/** Tombol pengalih tema terang/gelap yang konsisten di seluruh shell publik dan admin. */
export function ThemeToggle({
  showLabel = false,
  className,
  variant = "ghost",
  size,
}: {
  showLabel?: boolean
  className?: string
  variant?: "ghost" | "outline"
  size?: "icon" | "sm"
}) {
  const { tema, toggle } = useTema()
  const gelap = tema === "gelap"
  const resolvedSize = size ?? (showLabel ? "sm" : "icon")

  return (
    <Button
      aria-label={gelap ? "Aktifkan tema terang" : "Aktifkan tema gelap"}
      className={cn("rounded-full transition-colors duration-150", className)}
      onClick={toggle}
      size={resolvedSize}
      type="button"
      variant={variant}
    >
      {gelap ? (
        <Sun aria-hidden="true" className="size-4" />
      ) : (
        <Moon aria-hidden="true" className="size-4" />
      )}
      {showLabel ? <span>{gelap ? "Terang" : "Gelap"}</span> : null}
    </Button>
  )
}
