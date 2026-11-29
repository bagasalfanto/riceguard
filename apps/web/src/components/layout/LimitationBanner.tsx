import { AlertTriangle } from "lucide-react"
import { Link } from "react-router-dom"

/**
 * Banner satu baris batasan klaim. Wajib di Dasbor, Peta Beras, Distribusi, dan Rekomendasi.
 */
export function LimitationBanner() {
  return (
    <div
      className="w-full border-b bg-secondary/80 text-foreground"
      role="note"
    >
      <div className="mx-auto flex max-w-7xl items-start gap-3 px-4 py-2 text-xs leading-relaxed sm:items-center sm:px-6 sm:text-[13px]">
        <AlertTriangle
          aria-hidden="true"
          className="mt-0.5 size-4 shrink-0 text-status-balanced-fg sm:mt-0"
        />
        <p className="text-foreground/90">
          Neraca Beras = produksi − estimasi kebutuhan konsumsi, bukan stok aktual. Rekomendasi
          bersifat potensial, bukan rencana logistik.{" "}
          <Link
            className="font-medium text-primary underline decoration-primary/50 underline-offset-4 transition-colors hover:text-primary/80"
            to="/data#batasan"
          >
            Baca batasan lengkap
          </Link>
        </p>
      </div>
    </div>
  )
}
