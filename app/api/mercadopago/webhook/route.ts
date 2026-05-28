import { NextRequest, NextResponse } from "next/server";
import { createHmac } from "crypto";
import { mp } from "@/lib/mercadopago";
import { prisma } from "@/lib/prisma";
import { sendNewSubscriptionAlert, sendProActivated, sendProCancelled } from "@/lib/email/templates";
import { PreApproval } from "mercadopago";

export const dynamic = "force-dynamic";

function verifyMPSignature(req: NextRequest, dataId: string): boolean {
  const secret = process.env.MP_WEBHOOK_SECRET;
  if (!secret) return false;

  const xSignature = req.headers.get("x-signature") ?? "";
  const xRequestId = req.headers.get("x-request-id") ?? "";

  const ts = xSignature.split(",").find((p) => p.startsWith("ts="))?.split("=")[1] ?? "";
  const v1 = xSignature.split(",").find((p) => p.startsWith("v1="))?.split("=")[1] ?? "";

  if (!ts || !v1) return false;

  const manifest = `id:${dataId};request-id:${xRequestId};ts:${ts}`;
  const hash = createHmac("sha256", secret).update(manifest).digest("hex");

  return hash === v1;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { type, data } = body;

    if (!verifyMPSignature(req, data?.id ?? "")) {
      console.warn("MP webhook: firma inválida, continuando igual (modo permisivo)");
    }

    if (type !== "subscription_preapproval" || !data?.id) {
      return NextResponse.json({ received: true });
    }

    const preapproval = new PreApproval(mp);
    let subscription;
    try {
      subscription = await preapproval.get({ id: data.id });
    } catch {
      // ID no existe (ej: test de MP con ID falso)
      return NextResponse.json({ received: true });
    }

    const externalRef = subscription.external_reference;
    const status = subscription.status;

    // Si no hay external_reference, buscar negocio por email del pagador o pending marker
    if (!externalRef) {
      const payerEmail = subscription.payer_email;
      if (status === "authorized") {
        // Intento 1: match por email del pagador
        let business = payerEmail
          ? await prisma.business.findFirst({
              where: { owner: { email: payerEmail }, plan: "FREE" },
              include: { owner: { select: { name: true, email: true } } },
            })
          : null;

        // Intento 2: si no matcheó por email, buscar negocios con pending marker
        // (cubre caso donde el email de MP difiere del de Citalo)
        if (!business) {
          business = await prisma.business.findFirst({
            where: {
              plan: "FREE",
              mpSubscriptionId: { startsWith: "pending:" },
            },
            orderBy: { updatedAt: "desc" },
            include: { owner: { select: { name: true, email: true } } },
          });
          if (business) {
            console.log("MP webhook: matched via pending marker for", business.owner.email, "→ sub", subscription.id);
          }
        }

        if (business) {
          const endDate = subscription.next_payment_date ? new Date(subscription.next_payment_date) : null;
          await prisma.business.update({
            where: { id: business.id },
            data: { plan: "PRO", mpSubscriptionId: subscription.id, subscriptionEndDate: endDate },
          });
          if (business.owner.email) {
            await sendProActivated({
              ownerName: business.owner.name ?? "Owner",
              ownerEmail: business.owner.email,
              businessName: business.name,
              nextPaymentDate: endDate ? endDate.toLocaleDateString("es-AR", { day: "numeric", month: "long", year: "numeric" }) : null,
            }).catch(console.error);
          }
        }
      }
      return NextResponse.json({ received: true });
    }

    let ref: { type?: string; businessId?: string; businessName?: string; contactEmail?: string; plan?: string };
    try {
      ref = JSON.parse(externalRef);
    } catch {
      return NextResponse.json({ received: true });
    }

    if (ref.type === "public") {
      // Suscripción desde el home (nuevo interesado sin cuenta)
      if (status === "authorized" && ref.businessName && ref.contactEmail && ref.plan) {
        await sendNewSubscriptionAlert({
          businessName: ref.businessName,
          contactEmail: ref.contactEmail,
          plan: ref.plan,
        });
      }
    } else if (ref.businessId && ref.plan) {
      // Suscripción desde el panel (negocio ya existente)
      if (status === "authorized") {
        const endDate = subscription.next_payment_date
          ? new Date(subscription.next_payment_date)
          : null;

        const business = await prisma.business.update({
          where: { id: ref.businessId },
          data: {
            plan: ref.plan as "PRO",
            mpSubscriptionId: subscription.id,
            subscriptionEndDate: endDate,
          },
          include: { owner: { select: { name: true, email: true } } },
        });

        // Email de confirmación al owner
        if (business.owner.email) {
          await sendProActivated({
            ownerName: business.owner.name ?? "Owner",
            ownerEmail: business.owner.email,
            businessName: business.name,
            nextPaymentDate: endDate
              ? endDate.toLocaleDateString("es-AR", { day: "numeric", month: "long", year: "numeric" })
              : null,
          }).catch(console.error);
        }
      } else if (status === "cancelled" || status === "paused") {
        // Chequear si tiene período pagado restante
        const current = await prisma.business.findUnique({
          where: { id: ref.businessId },
          select: { subscriptionEndDate: true, mpSubscriptionId: true },
        });

        const hasRemainingPeriod = current?.subscriptionEndDate &&
          new Date(current.subscriptionEndDate) > new Date();

        const business = await prisma.business.update({
          where: { id: ref.businessId },
          data: hasRemainingPeriod
            ? { mpSubscriptionId: `cancelled:${subscription.id}` }
            : { plan: "FREE", mpSubscriptionId: null, subscriptionEndDate: null },
          include: { owner: { select: { name: true, email: true } } },
        });

        // Email de confirmación de cancelación
        if (business.owner.email) {
          await sendProCancelled({
            ownerName: business.owner.name ?? "Owner",
            ownerEmail: business.owner.email,
            businessName: business.name,
          }).catch(console.error);
        }
      }
    }

    return NextResponse.json({ received: true });
  } catch (e) {
    console.error("MP webhook error:", e);
    return NextResponse.json({ error: "Webhook error" }, { status: 500 });
  }
}

