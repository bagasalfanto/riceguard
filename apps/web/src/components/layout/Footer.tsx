import { Link } from "react-router-dom"

import { useForecastStatus } from "@/features/forecast/forecastData"

export function Footer() {
  const forecastStatus = useForecastStatus()

  return (
    <footer className="border-t bg-muted/50">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="leading-relaxed">
          Sumber: BPS (produksi, penduduk), Bapanas (konsumsi), referensi provinsi tim WebGIS
          RiceGuard.
        </p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span>Versi dataset tampil di setiap halaman data.</span>
          <Link
            className="inline-flex min-h-9 items-center font-medium text-foreground/80 underline decoration-border underline-offset-4 transition-colors hover:text-primary sm:min-h-0"
            to="/data"
          >
            Metodologi
          </Link>
          {forecastStatus.isSuccess ? (
            <Link
              className="inline-flex min-h-9 items-center font-medium text-foreground/80 underline decoration-border underline-offset-4 transition-colors hover:text-primary sm:min-h-0"
              to="/prediksi"
            >
              Prediksi AI
            </Link>
          ) : null}
          <a
            className="inline-flex min-h-9 items-center font-medium text-foreground/80 underline decoration-border underline-offset-4 transition-colors hover:text-primary sm:min-h-0"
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
