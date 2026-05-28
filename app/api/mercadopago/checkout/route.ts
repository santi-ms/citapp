import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { PLANS } from "@/lib/mercadopago";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const role = (session.user as { role?: string }).role;
    if (role !== "BUSINESS_OWNER") return NextResponse.json({ error: "Solo el dueño puede cambiar el plan" }, { status: 403 });

    const businessId = (session.user as { businessId?: string | null }).businessId;
    if (!businessId) return NextResponse.json({ error: "Sin negocio asignado" }, { status: 403 });

    const { plan } = await req.json();
    if (plan !== "PRO") return NextResponse.json({ error: "Plan inválido" }, { status: 400 });

    const planConfig = PLANS[plan];
    if (!planConfig.planId) {
      return NextResponse.json({ error: "Este plan aún no está configurado. Contactá al soporte." }, { status: 400 });
    }

    const business = await prisma.business.findUnique({
      where: { id: businessId },
      select: { name: true, owner: { select: { email: true, name: true } } },
    });
    if (!business) return NextResponse.json({ error: "Negocio no encontrado" }, { status: 404 });

    // Guardar intención de suscripción para que el webhook pueda identificar el negocio por email
    if (business.owner.email) {
      await prisma.business.update({
        where: { id: businessId },
        data: { mpSubscriptionId: `pending:${business.owner.email}` },
      });
    }

    const backUrl = `${process.env.NEXTAUTH_URL}/admin/plans?verify=1`;

    const url = new URL("https://www.mercadopago.com.ar/subscriptions/checkout");
    url.searchParams.set("preapproval_plan_id", planConfig.planId);
    if (business.owner.email) url.searchParams.set("payer_email", business.owner.email);
    url.searchParams.set("back_url", backUrl);

    return NextResponse.json({ url: url.toString() });
  } catch (e) {
    console.error("MP checkout error:", e);
    return NextResponse.json({ error: "Error al procesar. Intentá de nuevo." }, { status: 500 });
  }
}
