import { AlertTriangle } from "lucide-react"
import { Link } from "react-router-dom"

/**
 * Banner satu baris batasan klaim. Wajib di Dashboard, Peta Beras, Distribusi, dan Rekomendasi.
 */
export function LimitationBanner() {
  return (
    <div className="w-full border-b border-(--primary-tint-2) bg-(--primary-tint) text-(--primary-deep)" role="note">
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-2 px-4 py-2 text-center text-xs leading-relaxed sm:px-6 sm:text-[13px]">
        <AlertTriangle
          aria-hidden="true"
          className="size-4 shrink-0 text-(--primary)"
        />
        <p className="text-(--primary-deep)">
          Neraca Beras = produksi - estimasi kebutuhan konsumsi, bukan stok aktual. Rekomendasi
          bersifat potensial, bukan rencana logistik.{" "}
          <Link
            className="font-semibold text-(--primary-deep) underline decoration-(--primary)/45 underline-offset-4 transition-colors hover:text-(--primary)"
            to="/data#batasan"
          >
            Baca batasan lengkap
          </Link>
        </p>
      </div>
    </div>
  )
}
