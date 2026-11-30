import { useEffect, useState } from "react"
import { FileDown, Menu, Moon, Sprout, Sun } from "lucide-react"
import { Link, Outlet } from "react-router-dom"

import { YearSelect } from "@/components/layout/YearSelect"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { useTahun } from "@/hooks/useTahun"
import { useTema } from "@/hooks/useTema"
import { cn } from "@/lib/utils"

interface LandingSectionLink {
  id: string
  href: string
  label: string
}

const SECTION_LINKS: LandingSectionLink[] = [
  { id: "tentang", href: "#tentang", label: "Tentang" },
  { id: "masalah", href: "#masalah", label: "Masalah" },
  { id: "peta", href: "#peta", label: "Peta" },
  { id: "cara-kerja", href: "#cara-kerja", label: "Cara Kerja" },
  { id: "data", href: "#data", label: "Data" },
]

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
  const [activeSection, setActiveSection] = useState<string>("")
  const { tahun } = useTahun()
  const suffix = tahun ? `?tahun=${tahun}` : ""

  // Sorot otomatis tautan section yang sedang aktif di viewport
  useEffect(() => {
    const ids = SECTION_LINKS.map((item) => item.id)

    const updateActive = () => {
      if (window.scrollY < 260) {
        setActiveSection("")
        return
      }
      const probeY = window.scrollY + window.innerHeight * 0.34
      let current = ""
      for (const id of ids) {
        const el = document.getElementById(id)
        if (!el) continue
        if (el.offsetTop <= probeY) {
          current = id
        }
      }
      setActiveSection(current)
    }

    updateActive()
    window.addEventListener("scroll", updateActive, { passive: true })
    window.addEventListener("resize", updateActive, { passive: true })
    return () => {
      window.removeEventListener("scroll", updateActive)
      window.removeEventListener("resize", updateActive)
    }
  }, [])

  const scrollToTop = () => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    window.scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "smooth" })
  }

  return (
    <div className="flex min-h-svh flex-col bg-(--bg) text-(--ink)">
      <a
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-4 focus:z-50 focus:rounded-full focus:bg-(--primary) focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        href="#tentang"
      >
        Lewati ke konten utama
      </a>

      <header className="sticky top-3 z-40 mx-auto w-full max-w-4xl px-4 sm:px-6">
        <div className="flex min-w-0 items-center justify-between gap-2 rounded-full border border-(--line) bg-(--hud-bg) px-3 py-2 shadow-[0_8px_24px_-12px_rgba(16,38,26,0.12)] backdrop-blur-md">
          <Link
            className="flex shrink-0 items-center gap-2 rounded-full px-2 py-1 font-display text-sm font-bold tracking-tight text-(--ink) transition-colors hover:text-(--primary-deep)"
            onClick={scrollToTop}
            to={`/${suffix}`}
          >
            <span className="flex size-7 items-center justify-center rounded-full bg-(--primary) text-white">
              <Sprout aria-hidden="true" className="size-4" />
            </span>
            <span>RiceGuard</span>
          </Link>

          <nav
            aria-label="Navigasi bagian beranda"
            className="hidden min-w-0 items-center gap-1 md:flex"
          >
            {SECTION_LINKS.map((item) => {
              const isActive = activeSection === item.id
              return (
                <a
                  aria-current={isActive ? "location" : undefined}
                  className={cn(
                    "rounded-full px-3.5 py-2 text-[13px] font-medium whitespace-nowrap transition-colors duration-150",
                    isActive
                      ? "bg-(--primary-tint) font-semibold text-(--primary-deep)"
                      : "text-(--text) hover:bg-(--bg-muted) hover:text-(--ink)",
                  )}
                  href={item.href}
                  key={item.id}
                >
                  {item.label}
                </a>
              )
            })}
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
                  className="rounded-full text-(--ink) hover:bg-(--bg-muted) md:hidden"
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
                  aria-label="Navigasi bagian beranda (seluler)"
                  className="flex flex-1 flex-col gap-1 overflow-y-auto p-3"
                >
                  {SECTION_LINKS.map((item) => {
                    const isActive = activeSection === item.id
                    return (
                      <a
                        className={cn(
                          "rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                          isActive
                            ? "bg-(--primary-tint) font-semibold text-(--primary-deep)"
                            : "text-(--text) hover:bg-(--bg-muted) hover:text-(--ink)",
                        )}
                        href={item.href}
                        key={item.id}
                        onClick={() => setMobileOpen(false)}
                      >
                        {item.label}
                      </a>
                    )
                  })}
                </nav>

                <Separator />
                <div className="shrink-0 space-y-2 p-4">
                  <Button
                    asChild
                    className="w-full rounded-full bg-(--primary) font-semibold text-white hover:bg-(--primary-deep)"
                  >
                    <Link onClick={() => setMobileOpen(false)} to={`/dashboard${suffix}`}>
                      Buka Dashboard
                    </Link>
                  </Button>
                  <Button
                    asChild
                    className="w-full rounded-full border-(--line-strong) font-semibold text-(--ink)"
                    variant="outline"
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
