"use client";

import { Check, Crown, Sparkles, X } from "lucide-react";
import { cn } from "@/lib/utils";

const PLANS = [
  {
    key: "FREE",
    name: "Free",
    price: 0,
    priceNote: "Para siempre · Sin vencimiento",
    icon: <Sparkles className="h-5 w-5" />,
    iconBg: "bg-gray-100 text-gray-500",
    border: "border-gray-200",
    badge: null,
    cta: "Empezar gratis",
    ctaStyle: "bg-gray-100 text-gray-700 hover:bg-gray-200",
    features: [
      "1 miembro del equipo",
      "Hasta 10 reservas/mes",
      "Página pública de reservas",
      "Gestión de servicios",
    ],
    notIncluded: [
      "Recordatorios automáticos",
      "Reportes avanzados",
      "Soporte prioritario",
    ],
  },
  {
    key: "PRO",
    name: "Pro",
    price: 14999,
    priceNote: null,
    icon: <Crown className="h-5 w-5" />,
    iconBg: "bg-orange-100 text-orange-600",
    border: "border-orange-400 shadow-lg shadow-orange-100",
    badge: "Recomendado",
    badgeColor: "bg-primary text-white",
    cta: "Suscribirse",
    ctaStyle: "bg-gradient-to-r from-primary to-primary-container text-white hover:opacity-90",
    features: [
      "Equipo ilimitado",
      "Reservas ilimitadas",
      "Página pública de reservas",
      "Emails de confirmación",
      "Reservbot incluido",
      "Recordatorios 24hs automáticos",
      "Reportes avanzados",
      "Soporte prioritario",
    ],
    notIncluded: [],
  },
];

export function PricingSection() {
  const handleSubscribe = (planKey: string) => {
    if (planKey === "FREE") {
      window.location.href = "/registro/negocio";
      return;
    }
    window.location.href = `/registro/negocio?plan=${planKey.toLowerCase()}&callbackUrl=${encodeURIComponent("/admin/plans")}`;
  };


  return (
    <>
      <section id="precios" className="bg-gray-50 px-5 py-20">
        <div className="mx-auto max-w-5xl">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-extrabold text-gray-900">Planes y precios</h2>
            <p className="mt-3 text-gray-500 text-lg">Empezá gratis y escalá cuando lo necesites</p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 max-w-2xl mx-auto">
            {PLANS.map((plan) => (
              <div
                key={plan.key}
                className={cn(
                  "relative flex flex-col rounded-2xl border-2 bg-white p-7 transition-all",
                  plan.border
                )}
              >
                {plan.badge && (
                  <span className={cn(
                    "absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full px-3 py-1 text-xs font-semibold text-white",
                    plan.badgeColor
                  )}>
                    {plan.badge}
                  </span>
                )}

                <div className={cn("flex h-12 w-12 items-center justify-center rounded-2xl mb-4", plan.iconBg)}>
                  {plan.icon}
                </div>

                <h3 className="text-xl font-bold text-gray-900">{plan.name}</h3>
                <div className="mt-1 mb-5">
                  {plan.price === 0 ? (
                    <>
                      <p className="text-3xl font-bold text-gray-900">Gratis</p>
                      {plan.priceNote && (
                        <p className="text-xs text-green-600 font-medium mt-0.5">{plan.priceNote}</p>
                      )}
                    </>
                  ) : (
                    <p className="text-3xl font-bold text-gray-900">
                      ${plan.price.toLocaleString("es-AR")}
                      <span className="text-sm font-normal text-gray-400"> ARS/mes</span>
                    </p>
                  )}
                </div>

                <ul className="space-y-2.5 flex-1 mb-7">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm text-gray-600">
                      <Check className={cn(
                        "h-4 w-4 mt-0.5 shrink-0",
                        plan.key === "PRO" ? "text-orange-500" : "text-green-500"
                      )} />
                      {f}
                    </li>
                  ))}
                  {plan.notIncluded.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm text-gray-300">
                      <X className="h-4 w-4 mt-0.5 shrink-0 text-gray-200" />
                      {f}
                    </li>
                  ))}
                </ul>

                <button
                  onClick={() => handleSubscribe(plan.key)}
                  className={cn(
                    "w-full rounded-xl py-3 text-sm font-semibold transition-all",
                    plan.ctaStyle
                  )}
                >
                  {plan.cta}
                </button>
              </div>
            ))}
          </div>

          <p className="text-center text-sm text-gray-400 mt-8">
            Pagos procesados de forma segura por MercadoPago · Cancelá cuando quieras
          </p>
        </div>
      </section>
    </>
  );
}
