import { useState, type FormEvent } from "react"
import {
  AlertCircle,
  ArrowLeft,
  Loader2,
  Lock,
  LogOut,
  Moon,
  ShieldAlert,
  Sprout,
  Sun,
} from "lucide-react"
import { Link, Navigate, useLocation } from "react-router-dom"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useAdminSession } from "@/hooks/useAdminSession"
import { useTema } from "@/hooks/useTema"

interface LocationState {
  from?: string
  reason?: string | null
}

export function AdminLoginPage() {
  const location = useLocation()
  const state = (location.state as LocationState | null) ?? null
  const { isConfigured, status, session, authError, signIn, signOut, clearAuthError } =
    useAdminSession()
  const { tema, toggle } = useTema()

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  if (status === "authenticated") {
    const target = state?.from && state.from.startsWith("/admin") ? state.from : "/admin"
    return <Navigate replace to={target} />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!email.trim() || !password) {
      setFormError("Masukkan email dan kata sandi admin.")
      return
    }
    setFormError(null)
    clearAuthError()
    setSubmitting(true)
    try {
      await signIn(email, password)
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Gagal masuk. Periksa email dan kata sandi.",
      )
    } finally {
      setSubmitting(false)
    }
  }

  const displayError = formError ?? authError ?? state?.reason ?? null
  const isChecking = status === "loading" || status === "checking"
  const gelap = tema === "gelap"

  return (
    <div className="relative flex min-h-svh flex-col bg-background text-foreground">
      <header className="flex items-center justify-end px-4 py-4 sm:px-6">
        <Button
          aria-label={gelap ? "Aktifkan tema terang" : "Aktifkan tema gelap"}
          className="rounded-full transition-colors duration-150"
          onClick={toggle}
          size="sm"
          type="button"
          variant="outline"
        >
          {gelap ? (
            <>
              <Sun aria-hidden="true" className="size-4" />
              <span>Terang</span>
            </>
          ) : (
            <>
              <Moon aria-hidden="true" className="size-4" />
              <span>Gelap</span>
            </>
          )}
        </Button>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-4 pb-12 pt-2">
        <div className="w-full max-w-md space-y-5">
          <div className="flex flex-col items-center gap-2 text-center">
            <Link
              className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight transition-opacity duration-150 hover:opacity-90"
              to="/"
            >
              <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Sprout aria-hidden="true" className="size-4.5" />
              </span>
              <span>RiceGuard</span>
              <Badge className="border-transparent bg-accent-lime font-semibold text-accent-lime-foreground">
                Admin
              </Badge>
            </Link>
            <p className="text-sm text-muted-foreground">
              Konsol Pengelolaan Dataset &amp; Konten Ketahanan Beras
            </p>
          </div>

          {!isConfigured ? (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertTitle>Supabase Belum Dikonfigurasi</AlertTitle>
              <AlertDescription className="space-y-1.5 [overflow-wrap:anywhere]">
                <p>
                  Masuk admin membutuhkan{" "}
                  <code className="rounded bg-muted px-1 py-0.5 break-all font-mono text-xs text-foreground">
                    VITE_SUPABASE_URL
                  </code>{" "}
                  dan{" "}
                  <code className="rounded bg-muted px-1 py-0.5 break-all font-mono text-xs text-foreground">
                    VITE_SUPABASE_PUBLISHABLE_KEY
                  </code>{" "}
                  pada berkas{" "}
                  <code className="rounded bg-muted px-1 py-0.5 break-all font-mono text-xs text-foreground">
                    apps/web/.env
                  </code>
                  .
                </p>
                <p className="text-xs">
                  Seluruh halaman publik tetap dapat diakses secara normal tanpa konfigurasi ini.
                </p>
              </AlertDescription>
            </Alert>
          ) : null}

          {status === "forbidden" ? (
            <Alert variant="destructive">
              <ShieldAlert aria-hidden="true" />
              <AlertTitle>Akses Admin Ditolak (403)</AlertTitle>
              <AlertDescription className="space-y-3">
                <p className="[overflow-wrap:anywhere]">
                  {authError ||
                    "Akun ini berhasil masuk di Supabase, tetapi tidak terdaftar pada tabel admin RiceGuard."}
                </p>
                {session?.user?.email ? (
                  <p className="text-xs">
                    Email terdaftar sesi:{" "}
                    <span className="font-mono font-medium [overflow-wrap:anywhere]">
                      {session.user.email}
                    </span>
                  </p>
                ) : null}
                <Button onClick={() => void signOut()} size="sm" variant="destructive">
                  <LogOut aria-hidden="true" className="size-4" />
                  Keluar dan Ganti Akun
                </Button>
              </AlertDescription>
            </Alert>
          ) : null}

          <Card className="rounded-2xl border bg-card shadow-none">
            <CardHeader className="space-y-1.5">
              <h1 className="flex items-center gap-2 font-display text-xl font-bold leading-tight tracking-[-0.02em]">
                <Lock aria-hidden="true" className="size-4.5 shrink-0 text-primary" />
                Masuk Konsol Admin RiceGuard
              </h1>
              <CardDescription>
                Gunakan akun admin terdaftar. Pendaftaran mandiri dinonaktifkan.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form className="space-y-4" onSubmit={(e) => void handleSubmit(e)}>
                {displayError && status !== "forbidden" ? (
                  <Alert variant="destructive">
                    <AlertCircle aria-hidden="true" />
                    <AlertTitle>Autentikasi Gagal</AlertTitle>
                    <AlertDescription className="[overflow-wrap:anywhere]">
                      {displayError}
                    </AlertDescription>
                  </Alert>
                ) : null}

                <div className="space-y-1.5">
                  <Label htmlFor="admin-email">Email</Label>
                  <Input
                    autoComplete="email"
                    disabled={!isConfigured || submitting || isChecking}
                    id="admin-email"
                    maxLength={254}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@riceguard.id"
                    required
                    type="email"
                    value={email}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="admin-password">Kata Sandi</Label>
                  <Input
                    autoComplete="current-password"
                    disabled={!isConfigured || submitting || isChecking}
                    id="admin-password"
                    maxLength={256}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    type="password"
                    value={password}
                  />
                </div>

                <Button
                  className="w-full transition-colors duration-150"
                  disabled={!isConfigured || submitting || isChecking}
                  type="submit"
                >
                  {submitting || isChecking ? (
                    <>
                      <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                      Memverifikasi...
                    </>
                  ) : (
                    "Masuk"
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          <div className="text-center">
            <Button asChild size="sm" variant="ghost">
              <Link to="/">
                <ArrowLeft aria-hidden="true" className="size-4" />
                Kembali ke Beranda
              </Link>
            </Button>
          </div>
        </div>
      </main>
    </div>
  )
}
