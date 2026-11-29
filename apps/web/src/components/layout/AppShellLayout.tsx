import { useEffect, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import {
  BarChart3,
  Cpu,
  Database,
  FileDown,
  Home,
  LayoutDashboard,
  ListChecks,
  Map as MapIcon,
  Menu,
  Moon,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Sprout,
  Sun,
  TrendingUp,
  type LucideIcon,
} from "lucide-react"
import { Link, NavLink, Outlet, useLocation, useMatch, useResolvedPath } from "react-router-dom"

import { DisclaimerPopover } from "@/components/layout/DisclaimerPopover"
import { Footer } from "@/components/layout/Footer"
import { YearSelect } from "@/components/layout/YearSelect"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { useForecastStatus } from "@/features/forecast/forecastData"
import { useTahun } from "@/hooks/useTahun"
import { useTema } from "@/hooks/useTema"
import { apiGet } from "@/lib/api"
import type { MetaYears } from "@/lib/tipe-api"
import { cn } from "@/lib/utils"

const SIDEBAR_STORAGE_KEY = "riceguard-sidebar-collapsed"

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
}

const UTAMA_NAV: NavItem[] = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/peta", label: "Peta Beras", icon: MapIcon },
  { to: "/analisis", label: "Analisis Wilayah", icon: BarChart3 },
  { to: "/distribusi", label: "Distribusi", icon: Network },
]

function readInitialCollapsed(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true"
  } catch {
    return false
  }
}

function resolvePageContext(pathname: string): { section: string; detail?: string } {
  if (pathname === "/dashboard") return { section: "Dashboard" }
  if (pathname === "/peta") return { section: "Peta Beras" }
  if (pathname === "/analisis") return { section: "Analisis Wilayah" }
  if (pathname.startsWith("/analisis/")) {
    const mentah = pathname.slice("/analisis/".length)
    let kode = mentah
    try {
      kode = decodeURIComponent(mentah)
    } catch {
      // Segmen path tidak valid: tampilkan apa adanya.
    }
    return { section: "Analisis Wilayah", detail: `Kode BPS ${kode}` }
  }
  if (pathname === "/distribusi") return { section: "Distribusi" }
  if (pathname === "/rekomendasi") return { section: "Rekomendasi" }
  if (pathname === "/rekomendasi/simulasi") {
    return { section: "Rekomendasi", detail: "Simulasi Skenario" }
  }
  if (pathname === "/tren") return { section: "Tren Historis" }
  if (pathname === "/data") return { section: "Data & Metodologi" }
  if (pathname === "/laporan") return { section: "Unduh Laporan" }
  if (pathname === "/prediksi") return { section: "Prediksi AI" }
  return { section: "RiceGuard" }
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

function SidebarNavItem({
  item,
  suffix,
  collapsed,
  onNavigate,
}: {
  item: NavItem
  suffix: string
  collapsed: boolean
  onNavigate?: () => void
}) {
  const Icon = item.icon
  const resolved = useResolvedPath(item.to)
  const isActive = Boolean(useMatch({ path: resolved.pathname, end: false }))

  // Gunakan className string agar TooltipTrigger asChild (Radix Slot) tidak mengubah fungsi menjadi string mentah.
  const linkNode = (
    <NavLink
      aria-label={collapsed ? item.label : undefined}
      className={cn(
        "flex items-center rounded-lg text-sm font-medium transition-colors duration-150",
        collapsed ? "mx-auto size-10 justify-center" : "gap-2.5 px-3 py-2",
        isActive
          ? "bg-accent-lime font-semibold text-accent-lime-foreground"
          : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
      )}
      onClick={onNavigate}
      to={`${item.to}${suffix}`}
    >
      <Icon aria-hidden="true" className="size-4 shrink-0" />
      {!collapsed ? (
        <span className="truncate" title={item.label}>
          {item.label}
        </span>
      ) : null}
    </NavLink>
  )

  if (!collapsed) return linkNode

  return (
    <Tooltip>
      <TooltipTrigger asChild>{linkNode}</TooltipTrigger>
      <TooltipContent side="right" sideOffset={8}>
        {item.label}
      </TooltipContent>
    </Tooltip>
  )
}

function SidebarNavGroups({
  toolsNav,
  suffix,
  collapsed,
  onNavigate,
}: {
  toolsNav: NavItem[]
  suffix: string
  collapsed: boolean
  onNavigate?: () => void
}) {
  return (
    <nav
      aria-label="Navigasi aplikasi"
      className={cn("flex flex-col", collapsed ? "gap-3" : "gap-5")}
    >
      <div className={collapsed ? "space-y-1.5" : "space-y-1"}>
        {!collapsed ? (
          <p className="px-3 pb-1 text-[11px] font-semibold tracking-wider text-muted-foreground/80 uppercase">
            UTAMA
          </p>
        ) : null}
        {UTAMA_NAV.map((item) => (
          <SidebarNavItem
            collapsed={collapsed}
            item={item}
            key={item.to}
            onNavigate={onNavigate}
            suffix={suffix}
          />
        ))}
      </div>

      {collapsed ? <Separator className="mx-auto w-7" /> : null}

      <div className={collapsed ? "space-y-1.5" : "space-y-1"}>
        {!collapsed ? (
          <p className="px-3 pb-1 text-[11px] font-semibold tracking-wider text-muted-foreground/80 uppercase">
            ALAT &amp; DATA
          </p>
        ) : null}
        {toolsNav.map((item) => (
          <SidebarNavItem
            collapsed={collapsed}
            item={item}
            key={item.to}
            onNavigate={onNavigate}
            suffix={suffix}
          />
        ))}
      </div>
    </nav>
  )
}

export interface AppShellLayoutProps {
  mode?: "standard" | "full-canvas"
}

export function AppShellLayout({ mode = "standard" }: AppShellLayoutProps) {
  const [collapsed, setCollapsed] = useState<boolean>(() => readInitialCollapsed())
  const [mobileOpen, setMobileOpen] = useState(false)

  // Auto-collapse sidebar di bawah 1100 px
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1099px)")
    if (mq.matches) setCollapsed(true)
    const onChange = (e: MediaQueryListEvent) => {
      if (e.matches) setCollapsed(true)
    }
    mq.addEventListener("change", onChange)
    return () => mq.removeEventListener("change", onChange)
  }, [])
  const { pathname } = useLocation()
  const { tahun } = useTahun()
  const suffix = tahun ? `?tahun=${tahun}` : ""

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, String(collapsed))
    } catch {
      // Abaikan jika penyimpanan lokal dibatasi browser.
    }
  }, [collapsed])

  const { data: metaYears } = useQuery({
    queryKey: ["meta-years"],
    queryFn: () => apiGet<MetaYears>("/meta/years"),
    staleTime: 5 * 60 * 1000,
  })
  const forecastStatus = useForecastStatus()

  const showMultiYearMenu = metaYears?.butuh_minimal_2_tahun === false
  const toolsNav: NavItem[] = [
    { to: "/rekomendasi", label: "Rekomendasi", icon: ListChecks },
    ...(showMultiYearMenu
      ? [{ to: "/tren", label: "Tren Historis", icon: TrendingUp }]
      : []),
    { to: "/data", label: "Data & Metodologi", icon: Database },
    ...(forecastStatus.isSuccess
      ? [{ to: "/prediksi", label: "Prediksi AI", icon: Cpu }]
      : []),
  ]

  const context = resolvePageContext(pathname)
  const isFullCanvas = mode === "full-canvas"
  const isLaporanActive = pathname === "/laporan"

  const unduhLaporanButton = (
    <Button
      asChild
      className={cn(
        collapsed ? "mx-auto flex size-10 justify-center rounded-lg px-0" : "w-full justify-center",
        isLaporanActive
          ? "bg-accent-lime font-semibold text-accent-lime-foreground hover:bg-accent-lime hover:brightness-95"
          : "border-primary text-primary hover:bg-primary/10",
      )}
      size={collapsed ? "icon" : "sm"}
      variant={isLaporanActive ? "default" : "outline"}
    >
      <Link aria-label="Unduh Laporan" to={`/laporan${suffix}`}>
        <FileDown aria-hidden="true" className="size-4 shrink-0" />
        {!collapsed ? <span>Unduh Laporan</span> : null}
      </Link>
    </Button>
  )

  const berandaLink = (
    <Button
      asChild
      className={cn(
        "text-muted-foreground hover:text-foreground",
        collapsed ? "mx-auto flex size-10 justify-center rounded-lg px-0" : "w-full justify-start",
      )}
      size={collapsed ? "icon" : "sm"}
      variant="ghost"
    >
      <Link aria-label="Beranda" to={`/${suffix}`}>
        <Home aria-hidden="true" className="size-4 shrink-0" />
        {!collapsed ? <span>Beranda</span> : null}
      </Link>
    </Button>
  )

  return (
    <TooltipProvider delayDuration={150}>
      <div className="flex min-h-svh bg-background text-foreground">
        <aside
          className={cn(
            "sticky top-0 hidden h-svh shrink-0 flex-col overflow-x-hidden border-r bg-sidebar text-sidebar-foreground transition-[width] duration-200 ease-out lg:flex",
            collapsed ? "w-[72px]" : "w-64",
          )}
        >
          <div
            className={cn(
              "flex h-14 items-center border-b px-3",
              collapsed ? "justify-center" : "justify-between gap-2",
            )}
          >
            {!collapsed ? (
              <Link
                className="flex min-w-0 items-center gap-2 font-display text-base font-bold tracking-tight text-sidebar-foreground transition-colors hover:text-primary"
                to={`/${suffix}`}
              >
                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <Sprout aria-hidden="true" className="size-4" />
                </span>
                <span className="truncate">RiceGuard</span>
              </Link>
            ) : null}

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  aria-label={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
                  className={cn(
                    "rounded-lg text-muted-foreground hover:text-foreground",
                    collapsed && "size-10",
                  )}
                  onClick={(event) => {
                    // Lepas fokus hanya saat klik pointer agar ring fokus tidak menempel di tombol header.
                    if (event.detail > 0) event.currentTarget.blur()
                    setCollapsed((prev) => !prev)
                  }}
                  size={collapsed ? "icon" : "icon-sm"}
                  type="button"
                  variant="ghost"
                >
                  {collapsed ? (
                    <PanelLeftOpen aria-hidden="true" className="size-4" />
                  ) : (
                    <PanelLeftClose aria-hidden="true" className="size-4" />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right" sideOffset={8}>
                {collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
              </TooltipContent>
            </Tooltip>
          </div>

          <div className="flex-1 overflow-y-auto px-3 py-4">
            <SidebarNavGroups
              collapsed={collapsed}
              suffix={suffix}
              toolsNav={toolsNav}
            />
          </div>

          <div className={cn("border-t p-3", collapsed ? "space-y-1.5" : "space-y-2")}>
            {collapsed ? (
              <Tooltip>
                <TooltipTrigger asChild>{unduhLaporanButton}</TooltipTrigger>
                <TooltipContent side="right" sideOffset={8}>
                  Unduh Laporan
                </TooltipContent>
              </Tooltip>
            ) : (
              unduhLaporanButton
            )}

            {collapsed ? (
              <Tooltip>
                <TooltipTrigger asChild>{berandaLink}</TooltipTrigger>
                <TooltipContent side="right" sideOffset={8}>
                  Beranda
                </TooltipContent>
              </Tooltip>
            ) : (
              berandaLink
            )}
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex min-h-14 shrink-0 items-center justify-between gap-3 border-b bg-background/90 px-4 backdrop-blur-md sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <Sheet onOpenChange={setMobileOpen} open={mobileOpen}>
                <SheetTrigger asChild>
                  <Button
                    aria-label="Buka menu navigasi"
                    className="lg:hidden"
                    size="icon"
                    type="button"
                    variant="ghost"
                  >
                    <Menu aria-hidden="true" className="size-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent
                  className="flex flex-col gap-0 bg-sidebar p-0 text-sidebar-foreground"
                  side="left"
                >
                  <div className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
                    <span className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                      <Sprout aria-hidden="true" className="size-4" />
                    </span>
                    <SheetTitle className="font-display text-base font-bold">
                      RiceGuard
                    </SheetTitle>
                  </div>

                  <div className="flex-1 overflow-y-auto px-3 py-4">
                    <SidebarNavGroups
                      collapsed={false}
                      onNavigate={() => setMobileOpen(false)}
                      suffix={suffix}
                      toolsNav={toolsNav}
                    />
                  </div>

                  <Separator />
                  <div className="space-y-2 p-3">
                    <Button
                      asChild
                      className="w-full border-primary text-primary hover:bg-primary/10"
                      size="sm"
                      variant="outline"
                    >
                      <Link
                        onClick={() => setMobileOpen(false)}
                        to={`/laporan${suffix}`}
                      >
                        <FileDown aria-hidden="true" className="size-4" />
                        Unduh Laporan
                      </Link>
                    </Button>
                    <Button
                      asChild
                      className="w-full justify-start text-muted-foreground hover:text-foreground"
                      size="sm"
                      variant="ghost"
                    >
                      <Link
                        onClick={() => setMobileOpen(false)}
                        to={`/${suffix}`}
                      >
                        <Home aria-hidden="true" className="size-4" />
                        Beranda
                      </Link>
                    </Button>
                  </div>
                </SheetContent>
              </Sheet>

              <Link
                className="flex min-w-0 shrink-0 items-center gap-2 font-display text-sm font-bold tracking-tight lg:hidden"
                to={`/${suffix}`}
              >
                <Sprout aria-hidden="true" className="size-4 text-primary" />
                <span>RiceGuard</span>
              </Link>

              <div className="hidden min-w-0 items-center gap-2 text-sm lg:flex">
                <span className="truncate font-display font-semibold text-foreground" title={context.section}>
                  {context.section}
                </span>
                {context.detail ? (
                  <>
                    <span aria-hidden="true" className="text-muted-foreground/60">
                      /
                    </span>
                    <span className="truncate font-mono text-xs text-muted-foreground" title={context.detail}>
                      {context.detail}
                    </span>
                  </>
                ) : null}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <DisclaimerPopover />
              <YearSelect />
              <ToggleTemaButton />
            </div>
          </header>

          <main
            className={cn(
              "flex-1",
              isFullCanvas && "flex min-h-0 flex-col p-0",
            )}
          >
            <Outlet />
          </main>

          {!isFullCanvas ? <Footer /> : null}
        </div>
      </div>
    </TooltipProvider>
  )
}
