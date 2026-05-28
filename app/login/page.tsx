"use client";

import { Suspense, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { getSession, signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { track } from "@/lib/analytics";
import { LogIn, Mail, Lock, ArrowRight, CheckCircle, CalendarDays } from "lucide-react";

function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") ?? "/";
  const justVerified = searchParams.get("verified") === "1";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });
      if (res?.error) {
        // NextAuth v5 sanitizes authorize() errors to "CredentialsSignin".
        // We detect unverified emails via a separate lightweight check.
        const checkRes = await fetch("/api/auth/check-verified", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        });
        const checkData = await checkRes.json();
        setError(checkData.unverified ? "EMAIL_NOT_VERIFIED" : "WRONG_CREDENTIALS");
        setLoading(false);
        return;
      }
      const session = await getSession();
      const role = (session?.user as { role?: string })?.role;
      track("login_completed", { method: "email", role: role ?? "unknown" });
      let target: string;
      if (role === "SUPER_ADMIN") target = "/super-admin/dashboard";
      else if (role === "BUSINESS_OWNER" || role === "STAFF") {
        target = callbackUrl && callbackUrl !== "/" && callbackUrl.startsWith("/") && !callbackUrl.startsWith("//")
          ? callbackUrl
          : "/admin/dashboard";
      }
      else if (callbackUrl && callbackUrl !== "/" && callbackUrl.startsWith("/")) target = callbackUrl;
      else target = "/dashboard";
      window.location.href = target;
    } catch {
      setError("Error al iniciar sesión");
      setLoading(false);
    }
  }

  const FEATURES = [
    "Gestión de turnos automatizada",
    "Reservas online 24/7",
    "Panel de administración completo",
  ];

  return (
    <main className="flex min-h-screen bg-background">
      {/* Left — branding (desktop) */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary-container to-primary-container" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_40%,rgba(255,255,255,0.12),transparent_60%)]" />
        <div className="absolute -bottom-10 -left-10 h-40 w-40 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -top-10 -right-10 h-56 w-56 rounded-full bg-white/5 blur-3xl" />

        <div className="relative flex flex-col justify-center px-12 xl:px-16 text-white">
          <div className="flex items-center gap-3 mb-8">
            <Link href="/"><Image src="/LogoCitalo.png" alt="Citalo" width={140} height={56} className="object-contain brightness-0 invert" /></Link>
          </div>
          <h2 className="text-3xl xl:text-4xl font-extrabold leading-tight">
            Bienvenido de vuelta
          </h2>
          <p className="mt-4 text-lg text-blue-100 leading-relaxed max-w-md">
            Accedé a tu cuenta para gestionar tus turnos y reservas de forma simple.
          </p>

          <div className="mt-10 space-y-4">
            {FEATURES.map((f) => (
              <div key={f} className="flex items-center gap-3">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/20">
                  <CheckCircle className="h-4 w-4 text-white" />
                </div>
                <span className="text-sm font-medium text-blue-50">{f}</span>
              </div>
            ))}
          </div>

          <div className="mt-12 rounded-2xl bg-white/10 backdrop-blur-sm p-5 ring-1 ring-white/20 max-w-sm">
            <p className="text-sm text-blue-50 italic leading-relaxed">
              &ldquo;Mis clientes reservan solos y yo me enfoco en lo que importa. Simple y rápido.&rdquo;
            </p>
            <p className="mt-3 text-xs font-semibold text-white">— Martín G., Barbería</p>
          </div>
        </div>
      </div>

      {/* Right — form */}
      <div className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-sm">
          {/* Mobile logo */}
          <div className="mb-8 flex justify-center lg:hidden">
            <Link href="/"><Image src="/LogoCitalo.png" alt="Citalo" width={140} height={56} className="object-contain" /></Link>
          </div>

          <div className="flex items-center gap-3 mb-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary-container shadow-md shadow-primary/20">
              <CalendarDays className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-text">Iniciar sesión</h1>
              <p className="text-sm text-text-muted">Accedé a tu cuenta</p>
            </div>
          </div>

          {/* Google OAuth */}
          <button
            type="button"
            onClick={() => signIn("google", { callbackUrl: callbackUrl && callbackUrl !== "/" ? callbackUrl : "/post-login" })}
            className="mt-6 w-full flex items-center justify-center gap-3 rounded-xl border border-border-subtle bg-surface px-4 py-3 text-sm font-medium text-text hover:bg-surface-muted transition-colors shadow-sm"
          >
            <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            Continuar con Google
          </button>

          <div className="mt-4 flex items-center gap-3">
            <div className="h-px flex-1 bg-border-subtle" />
            <span className="text-xs text-text-muted">o con email</span>
            <div className="h-px flex-1 bg-border-subtle" />
          </div>

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            {justVerified && (
              <div className="rounded-xl bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-700">
                <p className="font-semibold">¡Email verificado!</p>
                <p className="mt-0.5 text-green-600">Tu cuenta está activa. Ya podés ingresar.</p>
              </div>
            )}
            {error === "EMAIL_NOT_VERIFIED" && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-700">
                <p className="font-semibold">Email no verificado</p>
                <p className="mt-0.5 text-amber-600">Revisá tu bandeja de entrada y hacé clic en el enlace que te enviamos para activar tu cuenta.</p>
              </div>
            )}
            {error === "WRONG_CREDENTIALS" && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-600">
                <p className="font-semibold">Email o contraseña incorrectos</p>
                <p className="mt-0.5 text-red-500">¿Recién te registraste? Verificá tu email antes de ingresar.</p>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-text">Email</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full rounded-xl border border-border-subtle bg-background pl-10 pr-3.5 py-3 text-sm text-text outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                  placeholder="tu@email.com"
                  autoFocus
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-text">Contraseña</label>
                <Link href="/forgot-password" className="text-xs text-primary hover:underline">¿Olvidaste tu contraseña?</Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full rounded-xl border border-border-subtle bg-background pl-10 pr-3.5 py-3 text-sm text-text outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary to-primary-container py-3.5 text-sm font-bold text-white shadow-lg shadow-primary/20 hover:shadow-xl transition-all disabled:opacity-60"
            >
              {loading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Ingresando...
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4" />
                  Iniciar sesión
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-8 text-center space-y-3">
            <p className="text-sm text-text-muted">
              ¿No tenés cuenta?{" "}
              <Link
                href={callbackUrl && callbackUrl !== "/" ? `/registro/usuario?callbackUrl=${encodeURIComponent(callbackUrl)}` : "/registro"}
                className="font-semibold text-primary hover:underline"
              >
                Registrate
              </Link>
            </p>
            <div className="flex items-center gap-4 justify-center">
              <Link href="/registro/negocio" className="text-xs text-text-muted hover:text-primary transition-colors">
                Soy un negocio
              </Link>
              <span className="text-xs text-border-subtle">|</span>
              <Link
                href={callbackUrl && callbackUrl !== "/" ? `/registro/usuario?callbackUrl=${encodeURIComponent(callbackUrl)}` : "/registro/usuario"}
                className="text-xs text-text-muted hover:text-primary transition-colors"
              >
                Quiero reservar turnos
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <main className="flex min-h-screen items-center justify-center bg-background">
        <span className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </main>
    }>
      <LoginForm />
    </Suspense>
  );
}

