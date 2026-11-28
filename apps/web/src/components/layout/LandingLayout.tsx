import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { ChevronDown, FileDown, Menu, Moon, Sprout, Sun } from "lucide-react"
import { Link, NavLink, Outlet, useLocation } from "react-router-dom"

import { Footer } from "@/components/layout/Footer"
import { YearSelect } from "@/components/layout/YearSelect"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Separator } from "@/components/ui/separator"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { useForecastStatus } from "@/features/forecast/forecastData"
import { useTahun } from "@/hooks/useTahun"
import { useTema } from "@/hooks/useTema"
import { apiGet } from "@/lib/api"
import type { MetaYears } from "@/lib/tipe-api"
import { cn } from "@/lib/utils"

interface LandingMenuItem {
  to: string
  label: string
  end?: boolean
}

const PRIMARY_LINKS: LandingMenuItem[] = [
  { to: "/", label: "Beranda", end: true },
  { to: "/dashboard", label: "Dasbor" },
  { to: "/peta", label: "Peta Beras" },
  { to: "/analisis", label: "Analisis Wilayah" },
  { to: "/distribusi", label: "Distribusi" },
  { to: "/data", label: "Data & Metodologi" },
]

function ToggleTemaButton() {
  const { tema, toggle } = useTema()
  const gelap = tema === "gelap"
  return (
    <Button
      aria-label={gelap ? "Aktifkan tema terang" : "Aktifkan tema gelap"}
      className="rounded-full"
      onClick={toggle}
      size="icon-sm"
      type="button"
      variant="ghost"
    >
      {gelap ? (
        <Sun aria-hidden="true" className="size-4" />
      ) : (
        <Moon aria-hidden="true" className="size-4" />
      )}
    </Button>
  )
}

export function LandingLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const { pathname } = useLocation()
  const { tahun } = useTahun()
  const suffix = tahun ? `?tahun=${tahun}` : ""

  const { data: metaYears } = useQuery({
    queryKey: ["meta-years"],
    queryFn: () => apiGet<MetaYears>("/meta/years"),
    staleTime: 5 * 60 * 1000,
  })
  const forecastStatus = useForecastStatus()

  const showMultiYearMenu = metaYears?.butuh_minimal_2_tahun === false
  const extraLinks: LandingMenuItem[] = [
    { to: "/rekomendasi", label: "Rekomendasi" },
    ...(showMultiYearMenu ? [{ to: "/tren", label: "Tren Historis" }] : []),
    ...(forecastStatus.isSuccess ? [{ to: "/prediksi", label: "Prediksi AI" }] : []),
  ]

  const allMobileLinks: LandingMenuItem[] = [
    { to: "/", label: "Beranda", end: true },
    { to: "/dashboard", label: "Dasbor" },
    { to: "/peta", label: "Peta Beras" },
    { to: "/analisis", label: "Analisis Wilayah" },
    { to: "/distribusi", label: "Distribusi" },
    { to: "/rekomendasi", label: "Rekomendasi" },
    ...(showMultiYearMenu ? [{ to: "/tren", label: "Tren Historis" }] : []),
    { to: "/data", label: "Data & Metodologi" },
    ...(forecastStatus.isSuccess ? [{ to: "/prediksi", label: "Prediksi AI" }] : []),
  ]

  const isExtraActive = extraLinks.some((item) => pathname.startsWith(item.to))

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <header className="sticky top-3 z-40 mx-auto w-full max-w-6xl px-4">
        <div className="flex min-w-0 items-center justify-between gap-2 rounded-full border border-(--hud-border) bg-(--hud-bg) px-3 py-1.5 shadow-(--hud-shadow) backdrop-blur-md">
          <Link
            className="flex shrink-0 items-center gap-2 rounded-full px-2 py-1 font-display text-sm font-bold tracking-tight text-foreground transition-colors hover:text-primary"
            to={`/${suffix}`}
          >
            <span className="flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Sprout aria-hidden="true" className="size-4" />
            </span>
            <span>RiceGuard</span>
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="hidden min-w-0 items-center gap-0 lg:flex xl:gap-0.5"
          >
            {PRIMARY_LINKS.map((item) => (
              <NavLink
                className={({ isActive }) =>
                  cn(
                    "rounded-full px-2 py-1.5 text-[13px] font-medium whitespace-nowrap transition-colors duration-150 xl:px-3",
                    isActive
                      ? "bg-primary/12 font-semibold text-primary"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                  )
                }
                end={item.end}
                key={item.to}
                to={`${item.to}${suffix}`}
              >
                {item.label}
              </NavLink>
            ))}

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2 py-1.5 xl:px-3 text-[13px] font-medium whitespace-nowrap transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isExtraActive
                      ? "bg-primary/12 font-semibold text-primary"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                  )}
                  type="button"
                >
                  <span>Fitur Lain</span>
                  <ChevronDown aria-hidden="true" className="size-3.5" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-44 rounded-xl">
                {extraLinks.map((item) => (
                  <DropdownMenuItem asChild key={item.to}>
                    <Link
                      className="cursor-pointer font-medium"
                      to={`${item.to}${suffix}`}
                    >
                      {item.label}
                    </Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5">
            <ToggleTemaButton />

            <Button
              asChild
              className="rounded-full bg-accent-lime px-3.5 text-xs font-semibold text-accent-lime-foreground hover:bg-accent-lime hover:brightness-95 sm:text-[13px]"
              size="sm"
            >
              <Link to={`/laporan${suffix}`}>
                <FileDown aria-hidden="true" className="size-3.5" />
                <span className="hidden sm:inline">Unduh Laporan</span>
                <span className="sm:hidden">Unduh</span>
              </Link>
            </Button>

            <Sheet onOpenChange={setMobileOpen} open={mobileOpen}>
              <SheetTrigger asChild>
                <Button
                  aria-label="Buka menu navigasi"
                  className="rounded-full lg:hidden"
                  size="icon-sm"
                  type="button"
                  variant="ghost"
                >
                  <Menu aria-hidden="true" className="size-5" />
                </Button>
              </SheetTrigger>
              <SheetContent className="flex flex-col p-0" side="right">
                <div className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
                  <span className="flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Sprout aria-hidden="true" className="size-4" />
                  </span>
                  <SheetTitle className="font-display text-base font-bold">RiceGuard</SheetTitle>
                </div>

                <div className="shrink-0 border-b px-4 py-3">
                  <YearSelect />
                </div>

                <nav
                  aria-label="Navigasi utama (seluler)"
                  className="flex flex-1 flex-col gap-1 overflow-y-auto p-3"
                >
                  {allMobileLinks.map((item) => (
                    <NavLink
                      className={({ isActive }) =>
                        cn(
                          "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                          isActive
                            ? "bg-accent-lime font-semibold text-accent-lime-foreground"
                            : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                        )
                      }
                      end={item.end}
                      key={item.to}
                      onClick={() => setMobileOpen(false)}
                      to={`${item.to}${suffix}`}
                    >
                      {item.label}
                    </NavLink>
                  ))}
                </nav>

                <Separator />
                <div className="shrink-0 p-4">
                  <Button
                    asChild
                    className="w-full rounded-full bg-accent-lime font-semibold text-accent-lime-foreground hover:bg-accent-lime hover:brightness-95"
                  >
                    <Link
                      onClick={() => setMobileOpen(false)}
                      to={`/laporan${suffix}`}
                    >
                      <FileDown aria-hidden="true" className="size-4" />
                      Unduh Laporan
                    </Link>
                  </Button>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <Footer />
    </div>
  )
}
