"use client";

import { useEffect } from "react";

// Llama al endpoint de verificación de MP silenciosamente al montar el panel admin.
// Si el owner acaba de pagar, esto activa el plan PRO sin necesidad de ir a /admin/plans.
export function PlanVerifier() {
  useEffect(() => {
    fetch("/api/mercadopago/verify").catch(() => null);
  }, []);

  return null;
}
