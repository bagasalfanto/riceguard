import { useQuery } from "@tanstack/react-query"
import { FileDown, Menu, Moon, Sun } from "lucide-react"
import { useState } from "react"
import { Link, NavLink } from "react-router-dom"

import { YearSelect } from "@/components/layout/YearSelect"
import { Button } from "@/components/ui/button"
import { RiceGuardLogo } from "@/components/ui/RiceGuardLogo"
import { Separator } from "@/components/ui/separator"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { useForecastStatus } from "@/features/forecast/forecastData"
import { useTahun } from "@/hooks/useTahun"
import { useTema } from "@/hooks/useTema"
import { apiGet } from "@/lib/api"
import type { MetaYears } from "@/lib/tipe-api"
import { cn } from "@/lib/utils"

interface MenuItem {
  to: string
  label: string
  butuhDuaTahun?: boolean
}

const MENU: MenuItem[] = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/peta", label: "Peta Beras" },
  { to: "/analisis", label: "Analisis Wilayah" },
  { to: "/distribusi", label: "Distribusi" },
  { to: "/rekomendasi", label: "Rekomendasi" },
  { to: "/tren", label: "Tren Historis", butuhDuaTahun: true },
  { to: "/data", label: "Data & Metodologi" },
]

function ToggleTema() {
  const { tema, toggle } = useTema()
  const gelap = tema === "gelap"
  return (
    <Button
      aria-label={gelap ? "Aktifkan tema terang" : "Aktifkan tema gelap"}
      onClick={toggle}
      size="icon"
      type="button"
      variant="ghost"
    >
      {gelap ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
    </Button>
  )
}

function TautanMenu({
  items,
  onKlik,
}: {
  items: MenuItem[]
  onKlik?: () => void
}) {
  const { tahun } = useTahun()
  const suffix = tahun ? `?tahun=${tahun}` : ""
  return (
    <>
      {items.map((item) => (
        <NavLink
          className={({ isActive }) =>
            cn(
              "rounded-md px-2.5 py-1.5 text-[13px] font-medium whitespace-nowrap transition-colors hover:bg-accent hover:text-accent-foreground",
              isActive
                ? "bg-accent-lime font-semibold text-accent-lime-foreground"
                : "text-muted-foreground",
            )
          }
          key={item.to}
          onClick={onKlik}
          to={`${item.to}${suffix}`}
        >
          {item.label}
        </NavLink>
      ))}
    </>
  )
}

export function Header() {
  const { data: metaYears } = useQuery({
    queryKey: ["meta-years"],
    queryFn: () => apiGet<MetaYears>("/meta/years"),
    staleTime: 5 * 60 * 1000,
  })
  const forecastStatus = useForecastStatus()
  const [menuTerbuka, setMenuTerbuka] = useState(false)
  const { tahun } = useTahun()
  const suffix = tahun ? `?tahun=${tahun}` : ""

  const showMultiYearMenu = metaYears?.butuh_minimal_2_tahun === false
  const visibleMenu: MenuItem[] = [
    ...MENU.filter((item) => !item.butuhDuaTahun || showMultiYearMenu),
    ...(forecastStatus.isSuccess ? [{ to: "/prediksi", label: "Prediksi AI" }] : []),
  ]

  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex min-h-14 max-w-7xl items-center gap-2 px-4 sm:px-6">
        <Link
          aria-label="RiceGuard — Kembali ke beranda"
          className="flex shrink-0 items-center transition-opacity hover:opacity-85"
          to={`/${suffix}`}
        >
          <RiceGuardLogo className="h-6.5 w-auto" variant="lockup" />
        </Link>

        <Separator className="mx-2 hidden h-6 xl:block" orientation="vertical" />

        <nav aria-label="Navigasi utama" className="hidden min-w-0 flex-1 items-center gap-1 overflow-x-auto xl:flex">
          <TautanMenu items={visibleMenu} />
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2">
          <YearSelect />
          <Button
            asChild
            className="bg-accent-lime font-semibold text-accent-lime-foreground hover:bg-accent-lime hover:brightness-95"
          >
            <Link aria-label="Unduh Laporan" to={`/laporan${suffix}`}>
              <FileDown aria-hidden="true" />
              <span className="hidden 2xl:inline">Unduh Laporan</span>
            </Link>
          </Button>
          <ToggleTema />
          <Sheet onOpenChange={setMenuTerbuka} open={menuTerbuka}>
            <SheetTrigger asChild>
              <Button aria-label="Buka menu" className="xl:hidden" size="icon" variant="ghost">
                <Menu aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right">
              <SheetHeader className="border-b">
                <SheetTitle className="font-display">Menu</SheetTitle>
              </SheetHeader>
              <nav aria-label="Navigasi utama (seluler)" className="flex flex-col gap-1 p-4">
                <TautanMenu items={visibleMenu} onKlik={() => setMenuTerbuka(false)} />
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
