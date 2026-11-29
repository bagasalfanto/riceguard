import { AppShellLayout } from "@/components/layout/AppShellLayout"

/**
 * Pembungkus kompatibilitas untuk halaman publik standar.
 * Shell utama kini terpisah menjadi `LandingLayout` dan `AppShellLayout`.
 */
export function PublicLayout() {
  return <AppShellLayout mode="standard" />
}
