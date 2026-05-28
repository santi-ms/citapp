import { MercadoPagoConfig } from "mercadopago";

export const mp = new MercadoPagoConfig({
  accessToken: process.env.MP_ACCESS_TOKEN!,
});

export const PLANS = {
  FREE: {
    name: "Free",
    price: 0,
    planId: null,
    currency: "ARS",
    features: [
      "1 miembro del equipo",
      "Hasta 10 reservas/mes",
      "Página pública de reservas",
      "Gestión de servicios",
    ],
  },
  PRO: {
    name: "Pro",
    price: 14999,
    planId: process.env.MP_PLAN_PRO ?? null,
    currency: "ARS",
    features: [
      "Equipo ilimitado",
      "Reservas ilimitadas",
      "Página pública de reservas",
      "Emails de confirmación",
      "Recordatorios 24hs automáticos",
      "Reportes avanzados",
      "Soporte prioritario",
    ],
  },
} as const;

export type PlanKey = keyof typeof PLANS;
