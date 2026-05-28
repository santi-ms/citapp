import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export const dynamic = "force-dynamic";

async function resolveSessionRole(sessionUser: { id?: string; role?: string }) {
  if (!sessionUser.id || sessionUser.role !== "USER") return sessionUser.role ?? null;
  const user = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    select: { role: true },
  });
  return user?.role ?? sessionUser.role ?? null;
}

async function resolveSessionBusinessId(sessionUser: { id?: string; businessId?: string | null }) {
  if (sessionUser.businessId) return sessionUser.businessId;
  if (!sessionUser.id) return null;

  const ownedBusiness = await prisma.business.findFirst({
    where: { ownerId: sessionUser.id },
    select: { id: true },
  });
  if (ownedBusiness) return ownedBusiness.id;

  const membership = await prisma.businessStaff.findFirst({
    where: { userId: sessionUser.id },
    select: { businessId: true },
    orderBy: { createdAt: "asc" },
  });
  return membership?.businessId ?? null;
}

// PATCH → actualizar datos visibles del miembro
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const role = await resolveSessionRole(session.user as { id?: string; role?: string });
    if (role !== "BUSINESS_OWNER") {
      return NextResponse.json({ error: "Solo el dueño puede editar el equipo" }, { status: 403 });
    }

    const businessId = await resolveSessionBusinessId(session.user as { id?: string; businessId?: string | null });
    if (!businessId) return NextResponse.json({ error: "Sin negocio asignado" }, { status: 403 });

    const member = await prisma.businessStaff.findUnique({
      where: { id: params.id },
    });

    if (!member || member.businessId !== businessId) {
      return NextResponse.json({ error: "Empleado no encontrado" }, { status: 404 });
    }

    const body = await req.json();
    const image = typeof body.image === "string" && body.image.trim() ? body.image.trim() : null;

    const updated = await prisma.user.update({
      where: { id: member.userId },
      data: { image },
      select: { id: true, name: true, email: true, image: true, createdAt: true },
    });

    return NextResponse.json({ ...member, user: updated });
  } catch {
    return NextResponse.json({ error: "Error al actualizar empleado" }, { status: 500 });
  }
}

// DELETE → eliminar miembro del equipo
export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const role = await resolveSessionRole(session.user as { id?: string; role?: string });
    if (role !== "BUSINESS_OWNER") {
      return NextResponse.json({ error: "Solo el dueño puede eliminar empleados" }, { status: 403 });
    }

    const businessId = await resolveSessionBusinessId(session.user as { id?: string; businessId?: string | null });
    if (!businessId) return NextResponse.json({ error: "Sin negocio asignado" }, { status: 403 });

    const member = await prisma.businessStaff.findUnique({
      where: { id: params.id },
    });

    if (!member || member.businessId !== businessId) {
      return NextResponse.json({ error: "Empleado no encontrado" }, { status: 404 });
    }

    if (member.role === "OWNER") {
      return NextResponse.json({ error: "No podés eliminar al dueño del negocio" }, { status: 400 });
    }

    // Verificar si tiene reservas futuras activas
    const futureBookings = await prisma.booking.count({
      where: {
        staffId: member.userId,
        businessId: member.businessId,
        status: { in: ["PENDING", "CONFIRMED"] },
        startTime: { gt: new Date() },
      },
    });

    if (futureBookings > 0) {
      return NextResponse.json(
        { error: `No se puede eliminar: tiene ${futureBookings} reserva(s) futura(s) activa(s). Cancelalas o reasignalas antes.` },
        { status: 400 }
      );
    }

    await prisma.businessStaff.delete({ where: { id: params.id } });
    return NextResponse.json({ message: "Empleado eliminado del equipo" });
  } catch {
    return NextResponse.json({ error: "Error al eliminar empleado" }, { status: 500 });
  }
}
