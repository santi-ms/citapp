"use client";

import { Suspense, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { z } from "zod";
import { track } from "@/lib/analytics";
import { Building2, ArrowRight, CheckCircle, Sparkles } from "lucide-react";

const schema = z
  .object({
    name: z.string().min(1, "Tu nombre es obligatorio"),
    email: z.string().email("Email inválido"),
    phone: z.string().min(6, "Ingresá un teléfono válido"),
    password: z.string().min(8, "Mínimo 8 caracteres"),
    confirmPassword: z.string(),
    businessName: z.string().min(1, "El nombre del negocio es obligatorio"),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  });

type FormInput = z.infer<typeof schema>;

function getSafeCallbackUrl(value: string) {
  return value.startsWith("/") && !value.startsWith("//") ? value : "";
}

function RegistroNegocioForm() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    businessName: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof FormInput, string>>>({});
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = getSafeCallbackUrl(searchParams.get("callbackUrl") ?? "");
  const selectedPlan = searchParams.get("plan");
  const googleCallbackUrl = callbackUrl
    ? `/post-login?from=registro-negocio&callbackUrl=${encodeURIComponent(callbackUrl)}`
    : "/post-login?from=registro-negocio";

  const set = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    setLoading(true);

    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      const errs: Partial<Record<string, string>> = {};
      parsed.error.errors.forEach((e) => {
        errs[e.path[0] as string] = e.message;
      });
      setFieldErrors(errs);
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: parsed.data.name,
          email: parsed.data.email,
          phone: parsed.data.phone,
          password: parsed.data.password,
          role: "BUSINESS_OWNER",
          businessName: parsed.data.businessName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Error al registrar");
        setLoading(false);
        return;
      }
      track("signup_completed", { method: "email", role: "BUSINESS_OWNER" });

      // Meta Pixel: conversión de registro completado
      if (typeof window !== "undefined" && typeof (window as unknown as { fbq?: (...args: unknown[]) => void }).fbq === "function") {
        (window as unknown as { fbq: (...args: unknown[]) => void }).fbq("track", "CompleteRegistration");
      }

      // Auto-verificado: ir directo al login
      const loginUrl = `/login?verified=1${callbackUrl ? `&callbackUrl=${encodeURIComponent(callbackUrl)}` : ""}`;
      router.push(loginUrl);
    } catch {
      setError("Error de conexión");
      setLoading(false);
    }
  }

  const BENEFITS = [
    "Creá tu página de reservas en minutos",
    "Recibí turnos online 24/7",
    "Gratis hasta 10 reservas por mes",
  ];

  return (
    <main className="flex min-h-screen bg-background">
      {/* Left — benefits (desktop) */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary-container to-primary-container" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_40%,rgba(255,255,255,0.12),transparent_60%)]" />
        <div className="absolute -bottom-10 -left-10 h-40 w-40 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -top-10 -right-10 h-56 w-56 rounded-full bg-white/5 blur-3xl" />

        <div className="relative flex flex-col justify-center px-12 xl:px-16 text-white">
          <div className="flex items-center gap-3 mb-8">
            <Image src="/LogoCitalo.png" alt="Citalo" width={140} height={56} className="object-contain brightness-0 invert" />
          </div>
          <h2 className="text-3xl xl:text-4xl font-extrabold leading-tight">
            Tu negocio recibiendo turnos online en minutos
          </h2>
          <p className="mt-4 text-lg text-blue-100 leading-relaxed max-w-md">
            Creá tu cuenta, configurá tus servicios y compartí tu link. Tus clientes reservan solos.
          </p>

          <div className="mt-10 space-y-4">
            {BENEFITS.map((b) => (
              <div key={b} className="flex items-center gap-3">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/20">
                  <CheckCircle className="h-4 w-4 text-white" />
                </div>
                <span className="text-sm font-medium text-blue-50">{b}</span>
              </div>
            ))}
          </div>

          <div className="mt-12 rounded-2xl bg-white/10 backdrop-blur-sm p-5 ring-1 ring-white/20 max-w-sm">
            <p className="text-sm text-blue-50 italic leading-relaxed">
              &ldquo;Dejé de perder tiempo coordinando turnos por WhatsApp. En un día ya tenía todo funcionando.&rdquo;
            </p>
            <p className="mt-3 text-xs font-semibold text-white">— Sofía R., Psicóloga</p>
          </div>
        </div>
      </div>

      {/* Right — form */}
      <div className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="mb-8 flex justify-center lg:hidden">
            <Image src="/LogoCitalo.png" alt="Citalo" width={140} height={56} className="object-contain" />
          </div>

          <div className="flex items-center gap-3 mb-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary-container shadow-md shadow-primary/20">
              <Building2 className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-text">Crear cuenta de negocio</h1>
              {selectedPlan === "pro" && (
                <p className="text-xs font-semibold uppercase text-primary">Después seguís en Planes</p>
              )}
              <p className="text-sm text-text-muted">Empezá a recibir reservas hoy</p>
            </div>
          </div>

          {/* Google OAuth */}
          <button
            type="button"
            onClick={() => signIn("google", { callbackUrl: googleCallbackUrl })}
            className="mt-6 w-full flex items-center justify-center gap-3 rounded-xl border border-border-subtle bg-surface px-4 py-3 text-sm font-medium text-text hover:bg-surface-muted transition-colors shadow-sm"
          >
            <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            Registrarse con Google
          </button>

          <div className="flex items-center gap-3 mt-4">
            <div className="h-px flex-1 bg-border-subtle" />
            <span className="text-xs text-text-muted">o con email</span>
            <div className="h-px flex-1 bg-border-subtle" />
          </div>

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            {error && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-600">
                {error}
              </div>
            )}

            {/* Business name — first, most important */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-text">
                Nombre de tu negocio
              </label>
              <div className="relative">
                <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
                <input
                  type="text"
                  value={form.businessName}
                  onChange={set("businessName")}
                  className="w-full rounded-xl border border-border-subtle bg-background pl-10 pr-3.5 py-3 text-sm text-text outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                  placeholder="Ej: Peluquería María"
                />
              </div>
              {fieldErrors.businessName && (
                <p className="mt-1 text-xs text-red-500">{fieldErrors.businessName}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-text">Tu nombre</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={set("name")}
                  className="w-full rounded-xl border border-border-subtle bg-background px-3.5 py-3 text-sm text-text outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                  placeholder="Tu nombre"
                />
                {fieldErrors.name && (
                  <p className="mt-1 text-xs text-red-500">{fieldErrors.name}</p>
                )}
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-text">Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={set("email")}
                  className="w-full rounded-xl border border-border-subtle bg-background px-3.5 py-3 text-sm text-text outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                  placeholder="tu@email.com"
                />
                {fieldErrors.email && (
                  <p className="mt-1 text-xs text-red-500">{fieldErrors.email}</p>
                )}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-text">WhatsApp / Teléfono</label>
              <input
                type="tel"
                value={form.phone}
                onChange={set("phone")}
                className="w-full rounded-xl border border-border-subtle bg-background px-3.5 py-3 text-sm text-text outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                placeholder="Ej: 3764 123456"
              />
              {fieldErrors.phone && (
                <p className="mt-1 text-xs text-red-500">{fieldErrors.phone}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-text">Contraseña</label>
                <input
                  type="password"
                  value={form.password}
                  onChange={set("password")}
                  className="w-full rounded-xl border border-border-subtle bg-background px-3.5 py-3 text-sm text-text outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                  placeholder="Mín. 8 caracteres"
                />
                {fieldErrors.password && (
                  <p className="mt-1 text-xs text-red-500">{fieldErrors.password}</p>
                )}
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-text">Confirmar</label>
                <input
                  type="password"
                  value={form.confirmPassword}
                  onChange={set("confirmPassword")}
                  className="w-full rounded-xl border border-border-subtle bg-background px-3.5 py-3 text-sm text-text outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                  placeholder="••••••••"
                />
                {fieldErrors.confirmPassword && (
                  <p className="mt-1 text-xs text-red-500">{fieldErrors.confirmPassword}</p>
                )}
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
                  Creando tu negocio...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Crear mi negocio gratis
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>

            <p className="text-center text-xs text-text-muted">
              Gratis hasta 10 reservas/mes · Sin tarjeta de crédito
            </p>
            <p className="text-center text-xs text-text-muted">
              Al registrarte aceptás nuestros{" "}
              <Link href="/terminos" target="_blank" className="underline hover:text-text">Términos y Condiciones</Link>
              {" "}y la{" "}
              <Link href="/privacidad" target="_blank" className="underline hover:text-text">Política de Privacidad</Link>
            </p>
          </form>

          <div className="mt-6 text-center space-y-2">
            <p className="text-sm text-text-muted">
              ¿Ya tenés cuenta?{" "}
              <Link href={callbackUrl ? `/login?callbackUrl=${encodeURIComponent(callbackUrl)}` : "/login"} className="font-semibold text-primary hover:underline">
                Iniciá sesión
              </Link>
            </p>
            <p className="text-xs text-text-muted">
              ¿Querés reservar un turno?{" "}
              <Link href="/registro" className="font-semibold text-primary hover:underline">
                Crear cuenta de usuario
              </Link>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function RegistroNegocioPage() {
  return (
    <Suspense fallback={
      <main className="flex min-h-screen items-center justify-center bg-background">
        <span className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </main>
    }>
      <RegistroNegocioForm />
    </Suspense>
  );
}

