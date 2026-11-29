import { Info } from "lucide-react"
import { Link } from "react-router-dom"

import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

/**
 * Ikon ⓘ di topbar yang membuka popover berisi ringkasan batasan klaim.
 * Menggantikan banner penuh LimitationBanner agar topbar lebih ringkas.
 */
export function DisclaimerPopover() {
  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            aria-label="Batasan klaim data"
            className="rounded-full text-muted-foreground hover:text-foreground"
            size="icon-sm"
            type="button"
            variant="ghost"
          >
            <Info aria-hidden="true" className="size-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent
          align="start"
          className="max-w-xs space-y-2 p-3 text-xs leading-relaxed"
          side="bottom"
        >
          <p>
            Neraca Beras = produksi − estimasi kebutuhan konsumsi, bukan stok
            aktual. Rekomendasi bersifat potensial, bukan rencana logistik.
          </p>
          <Link
            className="inline-flex items-center gap-1 font-medium text-primary underline decoration-primary/50 underline-offset-4 hover:text-primary/80"
            to="/data#batasan"
          >
            Baca batasan lengkap
          </Link>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}
