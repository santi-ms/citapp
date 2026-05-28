import { NextRequest, NextResponse } from "next/server";
import { PLANS } from "@/lib/mercadopago";

export const dynamic = "force-dynamic";

// POST público (sin auth) — para nuevos interesados desde el home
export async function POST(req: NextRequest) {
  try {
    const { businessName, email, plan } = await req.json();

    if (!businessName?.trim() || !email?.trim()) {
      return NextResponse.json({ error: "Nombre y email son obligatorios" }, { status: 400 });
    }
    if (plan !== "PRO") {
      return NextResponse.json({ error: "Plan inválido" }, { status: 400 });
    }

    const planConfig = PLANS[plan as "PRO"];
    if (!planConfig.planId) {
      return NextResponse.json({
        error: "Este plan aún no está configurado. Contactanos para suscribirte.",
      }, { status: 400 });
    }

    // Redirigir al checkout del plan de MP (sin necesitar card_token)
    const url = new URL("https://www.mercadopago.com.ar/subscriptions/checkout");
    url.searchParams.set("preapproval_plan_id", planConfig.planId);
    url.searchParams.set("payer_email", email.trim());

    return NextResponse.json({ url: url.toString() });
  } catch (e) {
    console.error("MP subscribe error:", e);
    return NextResponse.json({ error: "Error al procesar. Intentá de nuevo." }, { status: 500 });
  }
}
