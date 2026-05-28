import { NextRequest, NextResponse } from "next/server";
import { getAvailabilitySlots } from "@/lib/availability";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { createAvailabilitySchema } from "@/lib/validation/availabilitySchemas";

export const dynamic = "force-dynamic";

async function resolveSessionBusinessId(sessionUser: { id?: string; role?: string; businessId?: string | null }) {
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

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const businessId = searchParams.get("businessId");
    const slug = searchParams.get("slug");
    const serviceId = searchParams.get("serviceId");
    const from = searchParams.get("from");
    const to = searchParams.get("to");

    // Resolver businessId desde slug (página pública)
    let resolvedBusinessId = businessId;
    if (!resolvedBusinessId && slug) {
      const business = await prisma.business.findUnique({ where: { slug } });
      if (!business || business.status !== "ACTIVE") {
        return NextResponse.json({ error: "Negocio no encontrado" }, { status: 404 });
      }
      resolvedBusinessId = business.id;
    }

    // ⭐ PUBLIC: Slots para reservar (cliente) - NO AUTH REQUIRED
    // This must come BEFORE any auth checks
    if (resolvedBusinessId && serviceId && from && to) {
      const staffUserId = searchParams.get("staffUserId") ?? null;
      const days = await getAvailabilitySlots(resolvedBusinessId, serviceId, from, to, staffUserId);
      return NextResponse.json(days);
    }

    // ⭐ PROTECTED: Admin endpoints require authentication
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const role = (session.user as { role?: string }).role;
    const bid = await resolveSessionBusinessId(session.user as { id?: string; role?: string; businessId?: string | null });

    // Listar disponibilidades del negocio (panel admin)
    if (resolvedBusinessId) {
      if (role !== "BUSINESS_OWNER" && role !== "STAFF" && bid !== resolvedBusinessId) {
        return NextResponse.json({ error: "No autorizado" }, { status: 403 });
      }
      const availabilities = await prisma.availability.findMany({
        where: { businessId: resolvedBusinessId },
        orderBy: [{ isRecurring: "desc" }, { dayOfWeek: "asc" }, { date: "asc" }, { startTime: "asc" }],
        include: { staffMember: { include: { user: { select: { name: true } } } } },
      });
      return NextResponse.json(availabilities);
    }

    // Sin parámetros → usar businessId de sesión
    if (!bid) return NextResponse.json({ error: "Sin negocio asignado" }, { status: 403 });

    const availabilities = await prisma.availability.findMany({
      where: { businessId: bid },
      orderBy: [{ isRecurring: "desc" }, { dayOfWeek: "asc" }, { date: "asc" }, { startTime: "asc" }],
      include: { staffMember: { include: { user: { select: { name: true } } } } },
    });

    return NextResponse.json(availabilities);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Error al obtener disponibilidad";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const role = (session.user as { role?: string }).role;
    if (role !== "BUSINESS_OWNER" && role !== "STAFF") {
      return NextResponse.json({ error: "Solo el negocio puede crear disponibilidad" }, { status: 403 });
    }

    const businessId = await resolveSessionBusinessId(session.user as { id?: string; role?: string; businessId?: string | null });
    if (!businessId) return NextResponse.json({ error: "Sin negocio asignado" }, { status: 403 });

    const userId = (session.user as { id?: string }).id!;
    if (!userId) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    // Obtener el BusinessStaff del usuario actual
    let staffMember = await prisma.businessStaff.findUnique({
      where: { businessId_userId: { businessId, userId } },
    });

    // Compatibilidad con cuentas legacy: algunos dueños antiguos no tienen fila en BusinessStaff
    if (!staffMember && role === "BUSINESS_OWNER") {
      const ownedBusiness = await prisma.business.findUnique({
        where: { id: businessId },
        select: { ownerId: true },
      });
      if (ownedBusiness?.ownerId === userId) {
        // createMany con skipDuplicates usa INSERT ... ON CONFLICT DO NOTHING (atómico)
        // upsert con update:{} falla con race conditions en Prisma+PostgreSQL
        await prisma.businessStaff.createMany({
          data: [{ businessId, userId, role: "OWNER" }],
          skipDuplicates: true,
        });
        staffMember = await prisma.businessStaff.findUnique({
          where: { businessId_userId: { businessId, userId } },
        });
      }
    }

    if (!staffMember) return NextResponse.json({ error: "No sos parte de este negocio" }, { status: 403 });

    const body = await request.json();

    // Owner puede asignar el horario a otro miembro del equipo
    let targetStaffId = staffMember.id;
    if (role === "BUSINESS_OWNER" && body.targetStaffId && body.targetStaffId !== staffMember.id) {
      const target = await prisma.businessStaff.findUnique({
        where: { id: body.targetStaffId },
      });
      if (!target || target.businessId !== businessId) {
        return NextResponse.json({ error: "Profesional no encontrado" }, { status: 400 });
      }
      targetStaffId = target.id;
    }

    const validatedData = createAvailabilitySchema.parse({
      ...body,
      businessId,
      staffId: targetStaffId,
    });

    const availability = await prisma.availability.create({ data: validatedData });
    return NextResponse.json(availability, { status: 201 });
  } catch (e) {
    if (e instanceof Error && e.name === "ZodError") {
      return NextResponse.json({ error: "Datos inválidos", details: e }, { status: 400 });
    }
    const message = e instanceof Error ? e.message : "Error al crear disponibilidad";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
