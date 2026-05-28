import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { updateServiceSchema } from "@/lib/validation/serviceSchemas";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const role = (session.user as { role?: string }).role;
    const businessId = (session.user as { businessId?: string | null }).businessId;

    if (role !== "BUSINESS_OWNER" && role !== "STAFF") {
      return NextResponse.json({ error: "Solo el negocio puede editar servicios" }, { status: 403 });
    }

    const existing = await prisma.service.findUnique({ where: { id: params.id } });
    if (!existing) return NextResponse.json({ error: "Servicio no encontrado" }, { status: 404 });

    if (existing.businessId !== businessId) {
      return NextResponse.json({ error: "No tenés permiso para editar este servicio" }, { status: 403 });
    }

    const body = await request.json();
    const validatedData = updateServiceSchema.parse(body);

    const updated = await prisma.service.update({ where: { id: params.id }, data: validatedData });
    return NextResponse.json(updated);
  } catch (e) {
    if (e instanceof Error && e.name === "ZodError") {
      return NextResponse.json({ error: "Datos inválidos", details: e }, { status: 400 });
    }
    const message = e instanceof Error ? e.message : "Error al actualizar servicio";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const role = (session.user as { role?: string }).role;
    const businessId = (session.user as { businessId?: string | null }).businessId;

    if (role !== "BUSINESS_OWNER" && role !== "STAFF") {
      return NextResponse.json({ error: "Solo el negocio puede eliminar servicios" }, { status: 403 });
    }

    const existing = await prisma.service.findUnique({ where: { id: params.id } });
    if (!existing) return NextResponse.json({ error: "Servicio no encontrado" }, { status: 404 });

    if (existing.businessId !== businessId) {
      return NextResponse.json({ error: "No tenés permiso para eliminar este servicio" }, { status: 403 });
    }

    // Solo bloquear si hay reservas futuras activas (las pasadas no deberían impedir el borrado)
    const futureBookings = await prisma.booking.count({
      where: {
        serviceId: params.id,
        status: { in: ["PENDING", "CONFIRMED"] },
        startTime: { gt: new Date() },
      },
    });

    if (futureBookings > 0) {
      return NextResponse.json(
        { error: `No se puede eliminar: tiene ${futureBookings} reserva(s) futura(s) activa(s). Cancelalas antes de eliminar el servicio.` },
        { status: 400 }
      );
    }

    await prisma.service.update({ where: { id: params.id }, data: { isActive: false } });
    return NextResponse.json({ message: "Servicio pausado correctamente" });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Error al eliminar servicio";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
