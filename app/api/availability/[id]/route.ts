import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { normalizeBusinessTimezone, utcDateOnlyString, utcToBusinessDateString } from "@/lib/timezone";
import { updateAvailabilitySchema } from "@/lib/validation/availabilitySchemas";

export const dynamic = "force-dynamic";

/**
 * Busca reservas futuras activas de un staff que caen dentro de una ventana de disponibilidad.
 * Availability.staffId → BusinessStaff.id → BusinessStaff.userId → Booking.staffId (User.id)
 */
async function countAffectedBookings(
  availability: { staffId: string; businessId: string; dayOfWeek: number | null; date: Date | null; startTime: string; endTime: string; isRecurring: boolean }
) {
  const [staffMember, business] = await Promise.all([
    prisma.businessStaff.findUnique({
      where: { id: availability.staffId },
      select: { userId: true },
    }),
    prisma.business.findUnique({
      where: { id: availability.businessId },
      select: { timezone: true },
    }),
  ]);
  if (!staffMember) return 0;
  const timeZone = normalizeBusinessTimezone(business?.timezone);

  const now = new Date();

  // Buscar todas las reservas futuras activas de este staff en este negocio
  const futureBookings = await prisma.booking.findMany({
    where: {
      staffId: staffMember.userId,
      businessId: availability.businessId,
      status: { in: ["PENDING", "CONFIRMED"] },
      startTime: { gt: now },
    },
    select: { startTime: true, endTime: true },
  });

  // Filtrar las que caen dentro de esta ventana de disponibilidad
  return futureBookings.filter((booking) => {
    const bookingDay = new Date(`${utcToBusinessDateString(booking.startTime, timeZone)}T12:00:00Z`).getUTCDay();
    const bookingStart = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      hour: "2-digit",
      minute: "2-digit",
    }).format(booking.startTime);
    const bookingEnd = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      hour: "2-digit",
      minute: "2-digit",
    }).format(booking.endTime);

    if (availability.isRecurring && availability.dayOfWeek !== null) {
      // Recurrente: verificar que el día de la semana coincida
      if (bookingDay !== availability.dayOfWeek) return false;
    } else if (availability.date) {
      // Fecha específica: verificar que sea el mismo día
      const availDate = utcDateOnlyString(availability.date);
      const bookDate = utcToBusinessDateString(booking.startTime, timeZone);
      if (availDate !== bookDate) return false;
    }

    // Verificar que el horario del booking cae dentro de la ventana de disponibilidad
    return bookingStart >= availability.startTime && bookingEnd <= availability.endTime;
  }).length;
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const role = (session.user as { role?: string }).role;
    const businessId = (session.user as { businessId?: string | null }).businessId;
    const userId = (session.user as { id?: string }).id!;

    if (role !== "BUSINESS_OWNER" && role !== "STAFF") {
      return NextResponse.json({ error: "Solo el negocio puede editar disponibilidad" }, { status: 403 });
    }

    const existing = await prisma.availability.findUnique({ where: { id: params.id } });
    if (!existing) return NextResponse.json({ error: "Disponibilidad no encontrada" }, { status: 404 });

    if (existing.businessId !== businessId) {
      return NextResponse.json({ error: "No tenés permiso para editar esta disponibilidad" }, { status: 403 });
    }

    // STAFF solo puede editar su propia disponibilidad
    if (role === "STAFF") {
      const staffMember = await prisma.businessStaff.findFirst({
        where: { userId, businessId: businessId! },
      });
      if (!staffMember || existing.staffId !== staffMember.id) {
        return NextResponse.json({ error: "No tenés permiso para editar la disponibilidad de otro profesional" }, { status: 403 });
      }
    }

    const body = await request.json();

    // Owner puede reasignar a otro miembro del equipo
    if (role === "BUSINESS_OWNER" && body.staffId) {
      const target = await prisma.businessStaff.findUnique({ where: { id: body.staffId } });
      if (!target || target.businessId !== businessId) {
        return NextResponse.json({ error: "Profesional no encontrado" }, { status: 400 });
      }
    }

    const validatedData = updateAvailabilitySchema.parse(body);

    // Detectar cambios que pueden afectar reservas existentes
    const isDeactivating = validatedData.isActive === false && existing.isActive;
    const isNarrowingTime =
      (validatedData.startTime && validatedData.startTime > existing.startTime) ||
      (validatedData.endTime && validatedData.endTime < existing.endTime);
    const isChangingDay =
      validatedData.dayOfWeek !== undefined && validatedData.dayOfWeek !== existing.dayOfWeek;

    if (isDeactivating || isNarrowingTime || isChangingDay) {
      const affected = await countAffectedBookings(existing);
      if (affected > 0) {
        return NextResponse.json(
          { error: `No se puede modificar: hay ${affected} reserva(s) futura(s) en este horario. Cancelalas o reprogramalas antes de cambiar la disponibilidad.` },
          { status: 400 }
        );
      }
    }

    const updated = await prisma.availability.update({ where: { id: params.id }, data: validatedData });
    return NextResponse.json(updated);
  } catch (e) {
    if (e instanceof Error && e.name === "ZodError") {
      return NextResponse.json({ error: "Datos inválidos", details: e }, { status: 400 });
    }
    const message = e instanceof Error ? e.message : "Error al actualizar disponibilidad";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const role = (session.user as { role?: string }).role;
    const businessId = (session.user as { businessId?: string | null }).businessId;
    const userId = (session.user as { id?: string }).id!;

    if (role !== "BUSINESS_OWNER" && role !== "STAFF") {
      return NextResponse.json({ error: "Solo el negocio puede eliminar disponibilidad" }, { status: 403 });
    }

    const existing = await prisma.availability.findUnique({ where: { id: params.id } });
    if (!existing) return NextResponse.json({ error: "Disponibilidad no encontrada" }, { status: 404 });

    if (existing.businessId !== businessId) {
      return NextResponse.json({ error: "No tenés permiso para eliminar esta disponibilidad" }, { status: 403 });
    }

    // STAFF solo puede eliminar su propia disponibilidad
    if (role === "STAFF") {
      const staffMember = await prisma.businessStaff.findFirst({
        where: { userId, businessId: businessId! },
      });
      if (!staffMember || existing.staffId !== staffMember.id) {
        return NextResponse.json({ error: "No tenés permiso para eliminar la disponibilidad de otro profesional" }, { status: 403 });
      }
    }

    // Verificar que no haya reservas futuras afectadas
    const affected = await countAffectedBookings(existing);
    if (affected > 0) {
      return NextResponse.json(
        { error: `No se puede eliminar: hay ${affected} reserva(s) futura(s) en este horario. Cancelalas o reprogramalas antes de eliminar la disponibilidad.` },
        { status: 400 }
      );
    }

    await prisma.availability.delete({ where: { id: params.id } });
    return NextResponse.json({ message: "Disponibilidad eliminada correctamente" });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Error al eliminar disponibilidad";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
