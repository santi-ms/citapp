import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { mp } from "@/lib/mercadopago";
import { sendProActivated } from "@/lib/email/templates";
import { PreApproval } from "mercadopago";

export const dynamic = "force-dynamic";

async function mpSearch(params: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  const res = await fetch(`https://api.mercadopago.com/preapproval/search?${qs}`, {
    headers: { Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}` },
  });
  if (!res.ok) {
    console.error("MP search error:", res.status, await res.text());
    return [];
  }
  const data = await res.json();
  return data?.results ?? [];
}

type MpSub = { id: string; status: string; payer_email?: string; next_payment_date?: string };

function getRealSubscriptionId(mpSubscriptionId: string | null) {
  if (!mpSubscriptionId) return null;
  if (mpSubscriptionId.startsWith("pending:")) return mpSubscriptionId.slice("pending:".length);
  if (mpSubscriptionId.startsWith("cancelled:")) return mpSubscriptionId.slice("cancelled:".length);
  return mpSubscriptionId;
}

function hasFutureEndDate(date: Date | null) {
  return !!date && date > new Date();
}

async function getMpSubscription(id: string): Promise<MpSub | null> {
  try {
    const preapproval = new PreApproval(mp);
    const subscription = await preapproval.get({ id });
    return subscription as MpSub;
  } catch (error) {
    console.error("MP verify: could not fetch subscription", id, error);
    return null;
  }
}

async function downgradeToFree(businessId: string) {
  await prisma.business.update({
    where: { id: businessId },
    data: { plan: "FREE", mpSubscriptionId: null, subscriptionEndDate: null },
  });
}

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const role = (session.user as { role?: string }).role;
    if (role !== "BUSINESS_OWNER") return NextResponse.json({ activated: false });

    const businessId = (session.user as { businessId?: string | null }).businessId;
    if (!businessId) return NextResponse.json({ activated: false });

    const business = await prisma.business.findUnique({
      where: { id: businessId },
      include: { owner: { select: { name: true, email: true } } },
    });

    if (!business) return NextResponse.json({ activated: false });

    const realSubId = getRealSubscriptionId(business.mpSubscriptionId);
    const isCancelledLocally = business.mpSubscriptionId?.startsWith("cancelled:");
    const hasPaidPeriod = hasFutureEndDate(business.subscriptionEndDate);

    if (business.plan === "PRO" && isCancelledLocally) {
      if (!hasPaidPeriod) {
        await downgradeToFree(businessId);
        console.log("MP verify: subscription expired for", business.owner.email, "-> downgraded to FREE");
        return NextResponse.json({ activated: false, cancelled: true, expired: true });
      }

      return NextResponse.json({
        activated: true,
        cancelled: true,
        activeUntil: business.subscriptionEndDate,
      });
    }

    if (business.plan === "PRO") {
      if (realSubId) {
        const subscription = await getMpSubscription(realSubId);
        const mpStatus = subscription?.status;

        if (mpStatus === "cancelled" || mpStatus === "paused") {
          if (hasPaidPeriod) {
            await prisma.business.update({
              where: { id: businessId },
              data: { mpSubscriptionId: `cancelled:${realSubId}` },
            });

            return NextResponse.json({
              activated: true,
              cancelled: true,
              activeUntil: business.subscriptionEndDate,
            });
          }

          await downgradeToFree(businessId);
          console.log("MP verify: subscription", mpStatus, "without paid period for", business.owner.email, "-> downgraded to FREE");
          return NextResponse.json({ activated: false, cancelled: true, expired: true });
        }
      }

      return NextResponse.json({ activated: true });
    }

    const ownerEmail = business.owner.email;
    if (!ownerEmail) return NextResponse.json({ activated: false });

    const hasPendingMarker = business.mpSubscriptionId?.startsWith("pending:");

    // Si no hay pending marker ni mpSubscriptionId, el negocio fue bajado a FREE
    // manualmente (por super admin). No buscar suscripciones en MP para no re-activar.
    if (!hasPendingMarker && !business.mpSubscriptionId) {
      return NextResponse.json({ activated: false });
    }

    // Limpiar pending markers viejos (mas de 10 minutos) para que no queden en la DB.
    if (hasPendingMarker && business.updatedAt) {
      const tenMinAgo = new Date(Date.now() - 10 * 60 * 1000);
      if (new Date(business.updatedAt) < tenMinAgo) {
        await prisma.business.update({
          where: { id: businessId },
          data: { mpSubscriptionId: null },
        });
        console.log("MP verify: cleared stale pending marker for", ownerEmail);
        return NextResponse.json({ activated: false });
      }
    }

    let active: MpSub | undefined;

    const byEmail = await mpSearch({ payer_email: ownerEmail, limit: "10" });
    console.log("MP verify [email]", ownerEmail, "-> found:", byEmail.length,
      byEmail.length > 0 ? JSON.stringify(byEmail.map((s: MpSub) => ({ id: s.id, status: s.status }))) : "(empty)");

    active = byEmail.find((s: MpSub) => s.status === "authorized");
    if (!active) active = byEmail.find((s: MpSub) => s.status === "pending");

    if (!active) {
      if (!process.env.MP_PLAN_PRO) {
        console.log("MP verify: MP_PLAN_PRO env var is NOT set, skipping plan search");
      } else {
        const byPlan = await mpSearch({ preapproval_plan_id: process.env.MP_PLAN_PRO, limit: "50" });
        console.log("MP verify [plan]", process.env.MP_PLAN_PRO, "-> found:", byPlan.length,
          byPlan.length > 0 ? JSON.stringify(byPlan.map((s: MpSub) => ({ id: s.id, status: s.status, email: s.payer_email }))) : "(empty)");

        const assigned = await prisma.business.findMany({
          where: {
            mpSubscriptionId: { not: null },
            NOT: [
              { mpSubscriptionId: { startsWith: "pending:" } },
              { id: businessId },
            ],
          },
          select: { mpSubscriptionId: true },
        });
        const usedIds = new Set(assigned.map((b) => getRealSubscriptionId(b.mpSubscriptionId)));
        console.log("MP verify: usedIds by other businesses:", [...usedIds]);

        const available = byPlan.filter((s: MpSub) =>
          (s.status === "authorized" || s.status === "pending") && !usedIds.has(s.id)
        );
        console.log("MP verify: available subs after filter:", available.length,
          available.length > 0 ? JSON.stringify(available.map((s: MpSub) => ({ id: s.id, status: s.status, email: s.payer_email }))) : "(none)");

        if (available.length > 0) {
          active = available.find((s: MpSub) => s.payer_email === ownerEmail);

          if (!active && hasPendingMarker) {
            active = available[available.length - 1];
            console.log("MP verify: matched via pending marker ->", active?.id, active?.payer_email);
          }
        }
      }
    }

    if (!active) {
      console.log("MP verify: no subscription found for", ownerEmail, hasPendingMarker ? "(has pending marker)" : "");
      return NextResponse.json({ activated: false, pending: hasPendingMarker });
    }

    console.log("MP verify: activating PRO for", ownerEmail, "sub:", active.id, "status:", active.status);

    const endDate = active.next_payment_date ? new Date(active.next_payment_date) : null;
    await prisma.business.update({
      where: { id: businessId },
      data: { plan: "PRO", mpSubscriptionId: active.id, subscriptionEndDate: endDate },
    });

    await sendProActivated({
      ownerName: business.owner.name ?? "Owner",
      ownerEmail,
      businessName: business.name,
      nextPaymentDate: endDate
        ? endDate.toLocaleDateString("es-AR", { day: "numeric", month: "long", year: "numeric" })
        : null,
    }).catch(console.error);

    return NextResponse.json({ activated: true });
  } catch (e) {
    console.error("MP verify error:", e);
    return NextResponse.json({ activated: false });
  }
}
