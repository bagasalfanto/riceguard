import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { FileDown, Menu, Moon, Sprout, Sun } from "lucide-react"
import { Link, NavLink, Outlet } from "react-router-dom"

import { YearSelect } from "@/components/layout/YearSelect"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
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

function ToggleTemaButton() {
  const { tema, toggle } = useTema()
  const gelap = tema === "gelap"
  return (
    <Button
      aria-label={gelap ? "Aktifkan tema terang" : "Aktifkan tema gelap"}
      className="rounded-full"
      onClick={toggle}
      size="icon"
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
  const { tahun } = useTahun()
  const suffix = tahun ? `?tahun=${tahun}` : ""

  const { data: metaYears } = useQuery({
    queryKey: ["meta-years"],
    queryFn: () => apiGet<MetaYears>("/meta/years"),
    staleTime: 5 * 60 * 1000,
  })

  const showMultiYearMenu = metaYears?.butuh_minimal_2_tahun === false
  const primaryLinks: LandingMenuItem[] = [
    { to: "/", label: "Beranda", end: true },
    { to: "/dashboard", label: "Dashboard" },
    { to: "/peta", label: "Peta Beras" },
    { to: "/analisis", label: "Analisis Wilayah" },
    { to: "/distribusi", label: "Distribusi" },
    { to: "/rekomendasi", label: "Rekomendasi" },
    ...(showMultiYearMenu ? [{ to: "/tren", label: "Tren Historis" }] : []),
    { to: "/data", label: "Data & Metodologi" },
  ]

  return (
    <div className="flex min-h-svh flex-col bg-(--bg) text-(--ink)">
      <a
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-4 focus:z-50 focus:rounded-full focus:bg-(--primary) focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        href="#tentang"
      >
        Lewati ke konten utama
      </a>

      <header className="sticky top-3 z-40 mx-auto w-full max-w-7xl px-4 sm:px-6">
        <div className="flex min-w-0 items-center justify-between gap-2 rounded-full border border-(--line) bg-(--hud-bg) px-3 py-2 shadow-[0_8px_24px_-12px_rgba(16,38,26,0.12)] backdrop-blur-md">
          <Link
            className="flex shrink-0 items-center gap-2 rounded-full px-2 py-1 font-display text-sm font-bold tracking-tight text-(--ink) transition-colors hover:text-(--primary-deep)"
            to={`/${suffix}`}
          >
            <span className="flex size-7 items-center justify-center rounded-full bg-(--primary) text-white">
              <Sprout aria-hidden="true" className="size-4" />
            </span>
            <span>RiceGuard</span>
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="hidden min-w-0 items-center gap-0.5 lg:flex xl:gap-1"
          >
            {primaryLinks.map((item) => (
              <NavLink
                className={({ isActive }) =>
                  cn(
                    "rounded-full px-2.5 py-2 text-[13px] font-medium whitespace-nowrap transition-colors duration-150 xl:px-3",
                    isActive
                      ? "bg-(--primary-tint) font-semibold text-(--primary-deep)"
                      : "text-(--text) hover:bg-(--bg-muted) hover:text-(--ink)",
                  )
                }
                end={item.end}
                key={item.to}
                to={`${item.to}${suffix}`}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <ToggleTemaButton />

            <Button
              asChild
              className="rounded-full bg-(--primary) px-4 text-xs font-semibold text-white hover:bg-(--primary-deep) sm:text-[13px]"
            >
              <Link to={`/laporan${suffix}`}>
                <FileDown aria-hidden="true" className="size-4" />
                <span className="hidden sm:inline">Unduh Laporan</span>
                <span className="sm:hidden">Unduh</span>
              </Link>
            </Button>

            <Sheet onOpenChange={setMobileOpen} open={mobileOpen}>
              <SheetTrigger asChild>
                <Button
                  aria-label="Buka menu navigasi"
                  className="rounded-full text-(--ink) hover:bg-(--bg-muted) lg:hidden"
                  size="icon"
                  type="button"
                  variant="ghost"
                >
                  <Menu aria-hidden="true" className="size-5" />
                </Button>
              </SheetTrigger>
              <SheetContent className="flex flex-col gap-0 p-0" side="right">
                <div className="flex h-14 shrink-0 items-center gap-2 border-b border-(--line) px-4">
                  <span className="flex size-7 items-center justify-center rounded-full bg-(--primary) text-white">
                    <Sprout aria-hidden="true" className="size-4" />
                  </span>
                  <SheetTitle className="font-display text-base font-bold text-(--ink)">
                    RiceGuard
                  </SheetTitle>
                </div>

                <div className="shrink-0 border-b border-(--line) px-4 py-3">
                  <YearSelect />
                </div>

                <nav
                  aria-label="Navigasi utama (seluler)"
                  className="flex flex-1 flex-col gap-1 overflow-y-auto p-3"
                >
                  {primaryLinks.map((item) => (
                    <NavLink
                      className={({ isActive }) =>
                        cn(
                          "rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                          isActive
                            ? "bg-(--primary-tint) font-semibold text-(--primary-deep)"
                            : "text-(--text) hover:bg-(--bg-muted) hover:text-(--ink)",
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
                    className="w-full rounded-full bg-(--primary) font-semibold text-white hover:bg-(--primary-deep)"
                  >
                    <Link onClick={() => setMobileOpen(false)} to={`/laporan${suffix}`}>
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
    </div>
  )
}
