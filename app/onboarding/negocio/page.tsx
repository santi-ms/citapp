"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import Image from "next/image";
import { Building2, ArrowRight, Sparkles } from "lucide-react";
import { track } from "@/lib/analytics";

function getSafeCallbackUrl(value: string | null) {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "";
}

function OnboardingNegocioForm() {
  const [businessName, setBusinessName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = getSafeCallbackUrl(searchParams.get("callbackUrl"));
  const { update } = useSession();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!businessName.trim()) {
      setError("El nombre del negocio es obligatorio");
      return;
    }
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/onboarding/business", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ businessName: businessName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Error al crear el negocio");
        setLoading(false);
        return;
      }

      track("business_onboarding_completed", { businessName: businessName.trim() });

      // Meta Pixel: conversión de registro completado
      if (typeof window !== "undefined" && typeof (window as unknown as { fbq?: (...args: unknown[]) => void }).fbq === "function") {
        (window as unknown as { fbq: (...args: unknown[]) => void }).fbq("track", "CompleteRegistration");
      }

      // Hard reload para que el browser re-fetchee la sesión con el nuevo rol/businessId
      await update();
      window.location.href = callbackUrl || "/admin/dashboard";
    } catch {
      setError("Error de conexión");
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Image src="/LogoCitalo.png" alt="Citalo" width={140} height={56} className="object-contain" />
        </div>

        <div className="rounded-2xl bg-surface p-8 shadow-lg ring-1 ring-border-subtle">
          <div className="flex items-center gap-3 mb-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary-container shadow-md shadow-primary/20">
              <Building2 className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-text">Terminá de configurar tu negocio</h1>
              <p className="text-sm text-text-muted">Solo falta un paso</p>
            </div>
          </div>

          <p className="mt-4 text-sm text-text-muted leading-relaxed">
            Tu cuenta fue creada con Google. Ahora elegí un nombre para tu negocio y empezá a recibir reservas.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-600">
                {error}
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-text">
                Nombre de tu negocio
              </label>
              <div className="relative">
                <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  className="w-full rounded-xl border border-border-subtle bg-background pl-10 pr-3.5 py-3 text-sm text-text outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                  placeholder="Ej: Peluquería María"
                  maxLength={100}
                  autoFocus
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
                  Creando tu negocio...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Crear mi negocio
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>

            <p className="text-center text-xs text-text-muted">
              Gratis hasta 10 reservas/mes · Sin tarjeta de crédito
            </p>
          </form>
        </div>
      </div>
    </main>
  );
}

export default function OnboardingNegocioPage() {
  return (
    <Suspense fallback={
      <main className="flex min-h-screen items-center justify-center bg-background">
        <span className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </main>
    }>
      <OnboardingNegocioForm />
    </Suspense>
  );
}

