import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { mp } from "@/lib/mercadopago";
import { PreApproval } from "mercadopago";
import { BusinessStatus, PlanType } from "@prisma/client";

export const dynamic = "force-dynamic";

function getRealSubscriptionId(mpSubscriptionId: string | null) {
  if (!mpSubscriptionId) return null;
  if (mpSubscriptionId.startsWith("pending:")) return mpSubscriptionId.slice("pending:".length);
  if (mpSubscriptionId.startsWith("cancelled:")) return mpSubscriptionId.slice("cancelled:".length);
  return mpSubscriptionId;
}

// PATCH → activar/desactivar/cambiar plan
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    if (!session?.user || (session.user as { role?: string }).role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    const body = await request.json();
    const { status, plan } = body;

    const updateData: {
      status?: BusinessStatus;
      plan?: PlanType;
      mpSubscriptionId?: string | null;
      subscriptionEndDate?: Date | null;
    } = {};
    if (status) updateData.status = status as BusinessStatus;
    if (plan) {
      updateData.plan = plan as PlanType;
      // Al bajar manualmente a FREE, limpiar datos de suscripción MP
      // para que el webhook y verify no reactiven PRO automáticamente.
      if (plan === "FREE") {
        updateData.mpSubscriptionId = null;
        updateData.subscriptionEndDate = null;

        // Cancelar la suscripción en MercadoPago para que no quede "authorized"
        // y el verify endpoint no la redescubra y reactive PRO.
        const current = await prisma.business.findUnique({
          where: { id: params.id },
          select: { mpSubscriptionId: true },
        });
        const realSubId = getRealSubscriptionId(current?.mpSubscriptionId ?? null);
        if (realSubId) {
          try {
            const preapproval = new PreApproval(mp);
            const sub = await preapproval.get({ id: realSubId });
            if (sub.status !== "cancelled") {
              await preapproval.update({ id: realSubId, body: { status: "cancelled" } });
              console.log("Super admin: cancelled MP subscription", realSubId, "for business", params.id);
            }
          } catch (mpErr) {
            // No bloquear el downgrade si MP falla
            console.error("Super admin: could not cancel MP subscription", realSubId, mpErr);
          }
        }
      }
    }

    const updated = await prisma.business.update({
      where: { id: params.id },
      data: updateData,
      include: {
        owner: { select: { id: true, name: true, email: true } },
        _count: { select: { bookings: true, staff: true } },
      },
    });

    return NextResponse.json(updated);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Error al actualizar negocio";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// DELETE → eliminar negocio y owner
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    if (!session?.user || (session.user as { role?: string }).role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    const business = await prisma.business.findUnique({
      where: { id: params.id },
      include: { _count: { select: { bookings: true } } },
    });

    if (!business) {
      return NextResponse.json({ error: "Negocio no encontrado" }, { status: 404 });
    }

    // Eliminar el negocio (cascadea reservas, servicios, staff, etc.)
    await prisma.business.delete({ where: { id: params.id } });

    // Eliminar el usuario owner para liberar el email
    if (business.ownerId) {
      await prisma.user.delete({ where: { id: business.ownerId } }).catch(() => {
        // Si el owner tiene otros negocios o relaciones, no forzar el delete
      });
    }

    return NextResponse.json({ message: "Negocio eliminado correctamente" });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Error al eliminar negocio";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
