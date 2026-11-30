import { lazy, Suspense, useEffect, useLayoutEffect, useRef } from "react"
import {
  createBrowserRouter,
  Link,
  Outlet,
  RouterProvider,
  useLocation,
  useNavigationType,
} from "react-router-dom"

import { AppShellLayout } from "@/components/layout/AppShellLayout"
import { LandingLayout } from "@/components/layout/LandingLayout"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"

const AdminSessionProvider = lazy(() =>
  import("@/hooks/useAdminSession").then((m) => ({ default: m.AdminSessionProvider })),
)
const AdminLayout = lazy(() =>
  import("@/components/layout/AdminLayout").then((m) => ({ default: m.AdminLayout })),
)

const LandingPage = lazy(() =>
  import("@/features/landing/LandingPage").then((m) => ({ default: m.LandingPage })),
)
const DashboardPage = lazy(() =>
  import("@/features/dashboard/DashboardPage").then((m) => ({ default: m.DashboardPage })),
)
const PetaPage = lazy(() =>
  import("@/features/map/PetaPage").then((m) => ({ default: m.PetaPage })),
)
const AnalisisPage = lazy(() =>
  import("@/features/analysis/AnalisisPage").then((m) => ({ default: m.AnalisisPage })),
)
const DistribusiPage = lazy(() =>
  import("@/features/distribution/DistribusiPage").then((m) => ({ default: m.DistribusiPage })),
)
const RekomendasiPage = lazy(() =>
  import("@/features/recommendations/RekomendasiPage").then((m) => ({
    default: m.RekomendasiPage,
  })),
)
const TrenPage = lazy(() =>
  import("@/features/trends/TrenPage").then((m) => ({ default: m.TrenPage })),
)
const DataPage = lazy(() =>
  import("@/features/data/DataPage").then((m) => ({ default: m.DataPage })),
)
const LaporanPage = lazy(() =>
  import("@/features/reports/LaporanPage").then((m) => ({ default: m.LaporanPage })),
)
const PrediksiPage = lazy(() =>
  import("@/features/forecast/PrediksiPage").then((m) => ({ default: m.PrediksiPage })),
)
const AdminLoginPage = lazy(() =>
  import("@/features/admin/AdminLoginPage").then((m) => ({ default: m.AdminLoginPage })),
)
const AdminDashboardPage = lazy(() =>
  import("@/features/admin/AdminDashboardPage").then((m) => ({ default: m.AdminDashboardPage })),
)
const AdminVersionsPage = lazy(() =>
  import("@/features/admin/AdminVersionsPage").then((m) => ({ default: m.AdminVersionsPage })),
)
const AdminUploadWizardPage = lazy(() =>
  import("@/features/admin/AdminUploadWizardPage").then((m) => ({
    default: m.AdminUploadWizardPage,
  })),
)
const AdminVersionDetailPage = lazy(() =>
  import("@/features/admin/AdminVersionDetailPage").then((m) => ({
    default: m.AdminVersionDetailPage,
  })),
)
const AdminContentPage = lazy(() =>
  import("@/features/admin/AdminContentPage").then((m) => ({ default: m.AdminContentPage })),
)
const AdminAuditLogPage = lazy(() =>
  import("@/features/admin/AdminAuditLogPage").then((m) => ({ default: m.AdminAuditLogPage })),
)

function Fallback() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-4 px-4 py-6 sm:px-6">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-4 w-full max-w-xl" />
      <Skeleton className="h-64 w-full" />
    </div>
  )
}

function AdminSessionBoundary() {
  return (
    <AdminSessionProvider>
      <Outlet />
    </AdminSessionProvider>
  )
}

function PublicNotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center sm:px-6">
      <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
        Halaman Tidak Ditemukan
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        Periksa kembali alamat halaman, atau kembali ke dashboard utama.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Button asChild>
          <Link to="/dashboard">Kembali ke Dashboard</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/">Ke Beranda</Link>
        </Button>
      </div>
    </div>
  )
}

function AdminNotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center sm:px-6">
      <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
        Halaman Admin Tidak Ditemukan
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        Periksa kembali alamat panel admin atau pilih menu di sebelah kiri.
      </p>
      <div className="mt-6">
        <Button asChild>
          <Link to="/admin">Kembali ke Ringkasan</Link>
        </Button>
      </div>
    </div>
  )
}

const scrollPositions = new Map<string, number>()

function scrollToHashTarget(hash: string): boolean {
  if (!hash) return false
  try {
    const id = decodeURIComponent(hash.slice(1))
    const target = id ? document.getElementById(id) : null
    if (!target) return false
    target.scrollIntoView({ behavior: "auto" })
    return true
  } catch {
    return false
  }
}

/**
 * Mengelola posisi scroll antar-rute SPA:
 * - Navigasi tautan/menu baru (`PUSH`/`REPLACE` ganti rute): reset instan ke paling atas `(0, 0)` atau target `#hash`.
 * - Tombol Back/Forward browser (`POP`): kembalikan posisi scroll sebelumnya untuk entri history tersebut.
 * - Perubahan query filter/tahun di pathname yang sama: pertahankan posisi scroll saat ini.
 */
function ScrollManager() {
  const { pathname, search, hash, key } = useLocation()
  const navigationType = useNavigationType()
  const isInitialMountRef = useRef(true)
  const prevPathRef = useRef(pathname)
  const prevSearchRef = useRef(search)
  const currentKeyRef = useRef(key)

  useEffect(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual"
    }
    const handleScroll = () => {
      const activeKey = currentKeyRef.current
      if (!scrollPositions.has(activeKey) && scrollPositions.size >= 100) {
        const oldestKey = scrollPositions.keys().next().value
        if (oldestKey !== undefined) scrollPositions.delete(oldestKey)
      }
      scrollPositions.set(activeKey, window.scrollY)
    }
    window.addEventListener("scroll", handleScroll, { passive: true })
    return () => {
      window.removeEventListener("scroll", handleScroll)
      if ("scrollRestoration" in window.history) {
        window.history.scrollRestoration = "auto"
      }
    }
  }, [])

  useLayoutEffect(() => {
    const isInitialMount = isInitialMountRef.current
    const prevPath = prevPathRef.current
    const prevSearch = prevSearchRef.current

    isInitialMountRef.current = false
    prevPathRef.current = pathname
    prevSearchRef.current = search
    currentKeyRef.current = key

    if (isInitialMount && !hash) return

    // Pertahankan posisi scroll saat hanya query parameter (?tahun=, filter tabel/peta) yang berubah.
    if (!isInitialMount && prevPath === pathname) {
      if (prevSearch !== search || (pathname === "/" && !hash)) return
    }

    if (navigationType === "POP") {
      const savedY = scrollPositions.get(key)
      if (typeof savedY === "number") {
        window.scrollTo({ top: savedY, left: 0, behavior: "instant" as ScrollBehavior })
        return
      }
    }

    if (hash) {
      if (scrollToHashTarget(hash)) return
      window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior })
      // Pantau sementara jika target `#hash` baru dirender setelah lazy-chunk / fetch selesai.
      const observer = new MutationObserver(() => {
        if (scrollToHashTarget(hash)) {
          observer.disconnect()
          window.clearTimeout(timerId)
        }
      })
      observer.observe(document.body, { childList: true, subtree: true })
      const timerId = window.setTimeout(() => observer.disconnect(), 1500)
      return () => {
        observer.disconnect()
        window.clearTimeout(timerId)
      }
    }

    window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior })
  }, [pathname, search, hash, key, navigationType])

  return null
}

function RootLayout() {
  return (
    <>
      <ScrollManager />
      <Suspense fallback={<Fallback />}>
        <Outlet />
      </Suspense>
    </>
  )
}

const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      {
        element: <AdminSessionBoundary />,
        children: [
          { path: "/admin/login", element: <AdminLoginPage /> },
          {
            path: "/admin",
            element: <AdminLayout />,
            children: [
              { index: true, element: <AdminDashboardPage /> },
              { path: "versi", element: <AdminVersionsPage /> },
              { path: "versi/baru", element: <AdminUploadWizardPage /> },
              { path: "versi/:id", element: <AdminVersionDetailPage /> },
              { path: "konten", element: <AdminContentPage /> },
              { path: "log", element: <AdminAuditLogPage /> },
              { path: "*", element: <AdminNotFound /> },
            ],
          },
        ],
      },
      {
        path: "/",
        element: <LandingLayout />,
        children: [{ index: true, element: <LandingPage /> }],
      },
      {
        element: <AppShellLayout mode="full-canvas" />,
        children: [
          { path: "/peta", element: <PetaPage /> },
          { path: "/distribusi", element: <DistribusiPage /> },
        ],
      },
      {
        element: <AppShellLayout mode="standard" />,
        children: [
          { path: "/dashboard", element: <DashboardPage /> },
          { path: "/analisis", element: <AnalisisPage /> },
          { path: "/analisis/:kode", element: <AnalisisPage /> },
          { path: "/rekomendasi", element: <RekomendasiPage /> },
          { path: "/rekomendasi/simulasi", element: <RekomendasiPage /> },
          { path: "/tren", element: <TrenPage /> },
          { path: "/data", element: <DataPage /> },
          { path: "/laporan", element: <LaporanPage /> },
          { path: "/prediksi", element: <PrediksiPage /> },
          { path: "*", element: <PublicNotFound /> },
        ],
      },
    ],
  },
])

export function Router() {
  return (
    <Suspense fallback={<Fallback />}>
      <RouterProvider router={router} />
    </Suspense>
  )
}
