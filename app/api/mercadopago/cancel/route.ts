import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { PreApproval } from "mercadopago";
import { mp } from "@/lib/mercadopago";

export const dynamic = "force-dynamic";

function getRealSubscriptionId(mpSubscriptionId: string | null) {
  if (!mpSubscriptionId) return null;
  if (mpSubscriptionId.startsWith("pending:")) return mpSubscriptionId.slice("pending:".length);
  if (mpSubscriptionId.startsWith("cancelled:")) return mpSubscriptionId.slice("cancelled:".length);
  return mpSubscriptionId;
}

function hasFutureEndDate(date: Date | null) {
  return !!date && date > new Date();
}

export async function POST() {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const role = (session.user as { role?: string }).role;
    if (role !== "BUSINESS_OWNER") return NextResponse.json({ error: "No autorizado" }, { status: 403 });

    const businessId = (session.user as { businessId?: string }).businessId;
    if (!businessId) return NextResponse.json({ error: "Sin negocio asignado" }, { status: 403 });

    const business = await prisma.business.findUnique({
      where: { id: businessId },
      select: { mpSubscriptionId: true, plan: true, subscriptionEndDate: true },
    });

    if (!business) return NextResponse.json({ error: "Negocio no encontrado" }, { status: 404 });
    if (business.plan !== "PRO") {
      return NextResponse.json({ error: "No tenés un plan PRO activo" }, { status: 400 });
    }

    const realSubId = getRealSubscriptionId(business.mpSubscriptionId);
    let mpStatus: string | null = null;

    // Cancel in MercadoPago using the real subscription ID, even with local prefixes.
    if (realSubId) {
      const preapproval = new PreApproval(mp);
      const subscription = await preapproval.get({ id: realSubId });
      mpStatus = subscription.status ?? null;

      if (mpStatus !== "cancelled") {
        const updated = await preapproval.update({
          id: realSubId,
          body: { status: "cancelled" },
        });
        mpStatus = updated.status ?? "cancelled";
      }
    }

    // Keep PRO until the paid period ends.
    if (hasFutureEndDate(business.subscriptionEndDate)) {
      await prisma.business.update({
        where: { id: businessId },
        data: { mpSubscriptionId: realSubId ? `cancelled:${realSubId}` : null },
      });

      return NextResponse.json({
        ok: true,
        activeUntil: business.subscriptionEndDate,
        status: mpStatus,
      });
    }

    // If there is no active paid period, downgrade immediately.
    await prisma.business.update({
      where: { id: businessId },
      data: { plan: "FREE", mpSubscriptionId: null, subscriptionEndDate: null },
    });

    return NextResponse.json({ ok: true, status: mpStatus });
  } catch (e) {
    console.error("Error cancelando suscripción:", e);
    return NextResponse.json({ error: "Error al cancelar la suscripción" }, { status: 500 });
  }
}
