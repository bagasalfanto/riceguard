import { cn } from "@/lib/utils"

interface RiceGuardLogoProps {
  /** `lockup`: ikon + wordmark penuh; `mark`: hanya monogram R + tangkai padi */
  variant?: "lockup" | "mark"
  /** Tandai dekoratif jika teks pendamping sudah membacakan "RiceGuard" */
  decorative?: boolean
  className?: string
}

/**
 * Logo resmi RiceGuard dengan varian adaptif mode terang dan mode gelap (`.dark`).
 */
export function RiceGuardLogo({
  variant = "lockup",
  decorative = false,
  className,
}: RiceGuardLogoProps) {
  const isMark = variant === "mark"
  const lightSrc = isMark ? "/images/logo-mark.png" : "/images/logo-riceguard.png"
  const darkSrc = isMark ? "/images/logo-mark-dark.png" : "/images/logo-riceguard-dark.png"
  const width = isMark ? 196 : 872
  const height = isMark ? 196 : 194
  const altText = decorative ? "" : "RiceGuard"

  return (
    <span className="inline-flex shrink-0 items-center select-none">
      <img
        alt={altText}
        aria-hidden={decorative || undefined}
        className={cn(
          "block object-contain dark:hidden",
          isMark ? "size-7" : "h-7 w-auto",
          className,
        )}
        decoding="async"
        draggable={false}
        height={height}
        src={lightSrc}
        width={width}
      />
      <img
        alt={altText}
        aria-hidden={decorative || undefined}
        className={cn(
          "hidden object-contain dark:block",
          isMark ? "size-7" : "h-7 w-auto",
          className,
        )}
        decoding="async"
        draggable={false}
        height={height}
        src={darkSrc}
        width={width}
      />
    </span>
  )
}
