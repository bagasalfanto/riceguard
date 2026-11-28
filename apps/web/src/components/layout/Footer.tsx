import { Link } from "react-router-dom"

export function Footer() {
  return (
    <footer className="border-t bg-muted/50">
      <div className="mx-auto flex max-w-7xl flex-col gap-2.5 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p className="leading-relaxed">
          Sumber: BPS (produksi, penduduk), Bapanas (konsumsi), referensi provinsi tim WebGIS
          RiceGuard.
        </p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span>Versi dataset tampil di setiap halaman data.</span>
          <Link
            className="font-medium text-foreground/80 underline decoration-border underline-offset-4 transition-colors hover:text-primary"
            to="/data"
          >
            Metodologi
          </Link>
          <a
            className="font-medium text-foreground/80 underline decoration-border underline-offset-4 transition-colors hover:text-primary"
            href="https://github.com/bagasalfanto/riceguard"
            rel="noreferrer"
            target="_blank"
          >
            Repositori GitHub
          </a>
        </div>
      </div>
    </footer>
  )
}
