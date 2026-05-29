"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Check, Crown, Sparkles, AlertCircle, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { PLANS, type PlanKey } from "@/lib/mercadopago";

type Business = {
  plan: string;
  mpSubscriptionId: string | null;
  subscriptionEndDate: string | null;
};

const PLAN_ICONS: Record<string, React.ReactNode> = {
  FREE: <Sparkles className="h-5 w-5" />,
  PRO: <Crown className="h-5 w-5" />,
};

const PLAN_COLORS: Record<string, string> = {
  FREE: "border-border-subtle",
  PRO: "border-primary shadow-primary/10 shadow-lg",
};

const PLAN_BADGE: Record<string, string | null> = {
  FREE: null,
  PRO: "Recomendado",
};

function PlansContent() {
  const { data: session } = useSession();
  const searchParams = useSearchParams();
  const role = (session?.user as { role?: string })?.role;
  const isOwner = role === "BUSINESS_OWNER";

  const [business, setBusiness] = useState<Business | null>(null);
  const [loading, setLoading] = useState(true);
  const [checkingOut, setCheckingOut] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cancelConfirm, setCancelConfirm] = useState(false);
  const [cancelledUntil, setCancelledUntil] = useState<string | null>(null);

  const success = searchParams.get("success") === "1";

  const [verifyingPayment, setVerifyingPayment] = useState(false);

  // Cuando el usuario vuelve al navegador después de pagar en la app de MP,
  // resetear el botón y arrancar a verificar
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === "visible" && checkingOut) {
        setCheckingOut(null);
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [checkingOut]);

  useEffect(() => {
    // Solo reintentar agresivamente si viene directamente del checkout de MP
    const comingFromPayment = searchParams.get("success") === "1" || searchParams.get("verify") === "1";
    const maxRetries = comingFromPayment ? 8 : 1;
    const retryDelay = 5000;

    setLoading(true);
    if (comingFromPayment) setVerifyingPayment(true);

    const tryVerify = async (attempt: number): Promise<void> => {
      try {
        const verifyRes = await fetch("/api/mercadopago/verify");
        const verifyData = verifyRes.ok ? await verifyRes.json() : null;

        if (verifyData?.cancelled && verifyData?.activeUntil) {
          setCancelledUntil(
            new Date(verifyData.activeUntil).toLocaleDateString("es-AR", { day: "numeric", month: "long", year: "numeric" })
          );
        }

        const bizRes = await fetch("/api/admin/business");
        const bizData = bizRes.ok ? await bizRes.json() : null;
        if (bizData) setBusiness(bizData);

        // Si ya está activado o no quedan reintentos, terminamos
        if (verifyData?.activated || bizData?.plan === "PRO" || attempt >= maxRetries) {
          setLoading(false);
          setVerifyingPayment(false);
          return;
        }

        // Todavía FREE y quedan reintentos: esperar y volver a intentar
        await new Promise(r => setTimeout(r, retryDelay));
        return tryVerify(attempt + 1);
      } catch {
        setLoading(false);
      }
    };

    tryVerify(1);
  }, []);

  const handleCancel = async () => {
    if (!cancelConfirm) { setCancelConfirm(true); return; }
    setCancelling(true);
    setError(null);
    try {
      const res = await fetch("/api/mercadopago/cancel", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Error al cancelar");
      if (data.activeUntil) {
        // Suscripción cancelada pero activa hasta fin de período
        setCancelledUntil(
          new Date(data.activeUntil).toLocaleDateString("es-AR", { day: "numeric", month: "long", year: "numeric" })
        );
        setBusiness(prev => prev ? { ...prev, mpSubscriptionId: "cancelled" } : prev);
      } else {
        setBusiness(prev => prev ? { ...prev, plan: "FREE", mpSubscriptionId: null, subscriptionEndDate: null } : prev);
      }
      setCancelConfirm(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al cancelar la suscripción");
    } finally {
      setCancelling(false);
    }
  };

  const handleSelectPlan = async (planKey: PlanKey) => {
    if (!isOwner) return;
    if (planKey === "FREE") return;
    setError(null);
    setCheckingOut(planKey);
    try {
      const res = await fetch("/api/mercadopago/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: planKey }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Error al iniciar el pago");
      // En mobile, MP abre la app nativa y el browser queda congelado.
      // Resetear después de 3 segundos para que el botón no quede en "Redirigiendo..."
      setTimeout(() => setCheckingOut(null), 3000);
      window.location.href = data.url;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al conectar con MercadoPago");
      setCheckingOut(null);
    }
  };

  const currentPlan = (business?.plan ?? "FREE") as PlanKey;
  const periodEnd = business?.subscriptionEndDate
    ? new Date(business.subscriptionEndDate).toLocaleDateString("es-AR", { day: "numeric", month: "long", year: "numeric" })
    : null;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold text-text">Planes</h1>
        <p className="text-sm text-text-muted">Elegí el plan que mejor se adapta a tu negocio</p>
      </div>

      {verifyingPayment && (
        <div className="flex items-center gap-3 rounded-2xl bg-blue-50 border border-blue-200 px-5 py-4">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
          <div>
            <p className="text-sm font-semibold text-blue-800">Verificando tu pago con MercadoPago...</p>
            <p className="text-xs text-blue-700">Si ya pagaste, esperá unos segundos. Estamos confirmando con MercadoPago.</p>
          </div>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-3 rounded-2xl bg-green-50 border border-green-200 px-5 py-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-green-100">
            <Check className="h-4 w-4 text-green-600" />
          </div>
          <div>
            <p className="text-sm font-semibold text-green-800">¡Suscripción activada!</p>
            <p className="text-xs text-green-700">Tu plan fue actualizado correctamente. Ya podés usar todas las funciones.</p>
          </div>
        </div>
      )}

      {/* Plan actual */}
      {!loading && business && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface shadow-card px-5 py-4">
          <div className="flex items-center gap-3">
            <div className={cn(
              "flex h-10 w-10 items-center justify-center rounded-xl",
              currentPlan === "PRO" ? "bg-primary-soft text-primary" : "bg-surface-muted text-text-muted"
            )}>
              {PLAN_ICONS[currentPlan]}
            </div>
            <div>
              <p className="text-sm font-semibold text-text">Plan actual: <span className="text-primary">{PLANS[currentPlan].name}</span></p>
              {cancelledUntil ? (
                <p className="text-xs text-primary">Cancelado — activo hasta el {cancelledUntil}</p>
              ) : periodEnd ? (
                <p className="text-xs text-text-muted">Próxima renovación: {periodEnd}</p>
              ) : null}
            </div>
          </div>
          {currentPlan === "PRO" && isOwner && !cancelledUntil && (
            <button
              onClick={handleCancel}
              disabled={cancelling}
              className={cn(
                "flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors",
                cancelConfirm
                  ? "bg-red-500 text-white hover:bg-red-600"
                  : "border border-border-subtle text-text-muted hover:border-red-300 hover:text-red-500"
              )}
            >
              <XCircle className="h-4 w-4" />
              {cancelling ? "Cancelando..." : cancelConfirm ? "¿Confirmar cancelación?" : "Cancelar suscripción"}
            </button>
          )}
        </div>
      )}

      {/* Grid de planes */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[0, 1].map(i => <div key={i} className="h-80 rounded-2xl bg-surface animate-pulse shadow-card" />)}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {(Object.keys(PLANS) as PlanKey[]).map((planKey) => {
            const plan = PLANS[planKey];
            const isCurrent = currentPlan === planKey;
            const badge = PLAN_BADGE[planKey];

            return (
              <div key={planKey} className={cn(
                "relative flex flex-col rounded-2xl border-2 bg-surface p-6 transition-all",
                PLAN_COLORS[planKey],
                isCurrent && "ring-2 ring-primary ring-offset-2"
              )}>
                {badge && !isCurrent && (
                  <span className={cn(
                    "absolute -top-3 left-1/2 -translate-x-1/2 rounded-full px-3 py-1 text-xs font-semibold text-white",
                    "bg-primary-soft0"
                  )}>
                    {badge}
                  </span>
                )}
                {isCurrent && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-white">
                    Tu plan
                  </span>
                )}

                <div className={cn(
                  "flex h-12 w-12 items-center justify-center rounded-2xl mb-4",
                  planKey === "PRO" ? "bg-primary-soft text-primary" : "bg-surface-muted text-text-muted"
                )}>
                  {PLAN_ICONS[planKey]}
                </div>

                <h3 className="text-lg font-bold text-text">{plan.name}</h3>
                <div className="mt-1 mb-4">
                  {plan.price === 0 ? (
                    <p className="text-3xl font-bold text-text">Gratis</p>
                  ) : (
                    <p className="text-3xl font-bold text-text">
                      ${plan.price.toLocaleString("es-AR")}
                      <span className="text-sm font-normal text-text-muted"> ARS/mes</span>
                    </p>
                  )}
                </div>

                <ul className="space-y-2 flex-1 mb-6">
                  {plan.features.map(f => (
                    <li key={f} className="flex items-start gap-2 text-sm text-text-muted">
                      <Check className={cn("h-4 w-4 mt-0.5 shrink-0", planKey === "PRO" ? "text-primary" : "text-green-500")} />
                      {f}
                    </li>
                  ))}
                </ul>

                {isCurrent ? (
                  <div className="w-full rounded-xl border-2 border-primary/30 py-2.5 text-center text-sm font-semibold text-primary bg-primary-soft">
                    Plan activo
                  </div>
                ) : planKey === "FREE" ? (
                  <div className="w-full rounded-xl border border-border-subtle py-2.5 text-center text-sm text-text-muted cursor-not-allowed">
                    Plan gratuito
                  </div>
                ) : !isOwner ? (
                  <div className="w-full rounded-xl border border-border-subtle py-2.5 text-center text-xs text-text-muted cursor-not-allowed">
                    Solo el dueño puede suscribirse
                  </div>
                ) : (
                  <button
                    onClick={() => handleSelectPlan(planKey)}
                    disabled={!!checkingOut}
                    className={cn(
                      "w-full rounded-xl py-2.5 text-sm font-semibold text-white transition-all flex items-center justify-center gap-2",
                      "bg-primary-soft0 hover:bg-primary-container",
                      checkingOut && "opacity-60 cursor-not-allowed"
                    )}
                  >
                    {checkingOut === planKey ? (
                      <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />Redirigiendo...</>
                    ) : (
                      `Suscribirse a ${plan.name}`
                    )}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-2xl bg-red-50 border border-red-200 px-5 py-4 text-sm text-red-600">
          <AlertCircle className="h-4 w-4 shrink-0" /> {error}
        </div>
      )}

      <p className="text-center text-xs text-text-muted">
        Los pagos son procesados de forma segura por MercadoPago. Podés cancelar en cualquier momento.
      </p>
    </div>
  );
}

export default function PlansPage() {
  return (
    <Suspense fallback={<div className="h-96 rounded-2xl bg-surface animate-pulse" />}>
      <PlansContent />
    </Suspense>
  );
}
