import { useEffect, useState } from "react"
import { Info, X } from "lucide-react"
import { Link } from "react-router-dom"

import { Button } from "@/components/ui/button"

const STORAGE_KEY = "riceguard-disclaimer-dismissed"

function wasDismissed(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === "1"
  } catch {
    return false
  }
}

function markDismissed(): void {
  try {
    localStorage.setItem(STORAGE_KEY, "1")
  } catch {
    // Abaikan jika penyimpanan lokal dibatasi browser.
  }
}

/**
 * Banner batasan klaim. Hanya tampil pada kunjungan pertama (tersimpan
 * di localStorage). Bisa ditutup. Teks lengkap tetap di /data#batasan.
 */
export function LimitationBanner() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (!wasDismissed()) setVisible(true)
  }, [])

  if (!visible) return null

  return (
    <div
      className="w-full border-b border-(--primary-tint-2,var(--border)) bg-(--primary-tint,var(--secondary)) text-(--primary-deep,var(--foreground)) dark:border-border dark:bg-card/90 dark:text-muted-foreground"
      role="note"
    >
      <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-2 text-xs leading-relaxed sm:px-6 sm:text-[13px]">
        <Info
          aria-hidden="true"
          className="size-4 shrink-0 text-primary dark:text-muted-foreground"
        />
        <p className="flex-1 text-pretty">
          Neraca Beras = produksi &minus; estimasi kebutuhan konsumsi, bukan stok aktual.
          Rekomendasi bersifat potensial, bukan rencana logistik.{" "}
          <Link
            className="font-medium text-primary underline decoration-primary/50 underline-offset-4 transition-colors hover:text-primary/80 dark:text-foreground dark:decoration-border dark:hover:text-primary"
            to="/data#batasan"
          >
            Baca batasan lengkap
          </Link>
        </p>
        <Button
          aria-label="Tutup banner batasan"
          className="shrink-0 rounded-full text-muted-foreground hover:text-foreground"
          onClick={() => {
            markDismissed()
            setVisible(false)
          }}
          size="icon-sm"
          type="button"
          variant="ghost"
        >
          <X aria-hidden="true" className="size-3.5" />
        </Button>
      </div>
    </div>
  )
}
