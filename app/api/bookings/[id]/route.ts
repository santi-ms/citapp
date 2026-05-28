import { NextRequest, NextResponse } from "next/server";
import { BookingStatus } from "@prisma/client";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { rescheduleBooking, updateBookingStatus } from "@/lib/bookingActions";
import { normalizeBusinessTimezone, utcToBusinessDateString } from "@/lib/timezone";

export const dynamic = "force-dynamic";

function actorFromSession(session: { user?: unknown }) {
  return {
    userId: (session.user as { id?: string }).id!,
    role: (session.user as { role?: string }).role,
    businessId: (session.user as { businessId?: string | null }).businessId,
  };
}

function utcToBusinessTimeString(date: Date, timeZone: string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const body = await request.json();
    const actor = actorFromSession(session);

    if (body.newDate || body.newStartTime || body.newEndTime) {
      let newDate = body.newDate ? String(body.newDate) : "";
      let newStartTime = body.newStartTime ? String(body.newStartTime) : "";

      if (newStartTime.includes("T")) {
        const existing = await prisma.booking.findUnique({
          where: { id: params.id },
          include: { business: { select: { timezone: true } } },
        });
        if (!existing) return NextResponse.json({ error: "Reserva no encontrada" }, { status: 404 });
        const timeZone = normalizeBusinessTimezone(existing.business.timezone);
        const parsed = new Date(newStartTime);
        newDate = utcToBusinessDateString(parsed, timeZone);
        newStartTime = utcToBusinessTimeString(parsed, timeZone);
      }

      if (!newDate || !newStartTime) {
        return NextResponse.json({ error: "Se requieren newDate y newStartTime para reprogramar." }, { status: 400 });
      }

      const booking = await rescheduleBooking({
        bookingId: params.id,
        actor,
        newDate,
        newStartTime,
      });
      return NextResponse.json(booking);
    }

    const booking = await updateBookingStatus({
      bookingId: params.id,
      actor,
      status: body.status as BookingStatus | undefined,
      notes: body.notes,
    });
    return NextResponse.json(booking);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Error al actualizar reserva";
    const status = message.includes("permiso") ? 403 : message.includes("no está disponible") ? 409 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const role = (session.user as { role?: string }).role;
    const businessId = (session.user as { businessId?: string | null }).businessId;

    const existing = await prisma.booking.findUnique({ where: { id: params.id } });
    if (!existing) return NextResponse.json({ error: "Reserva no encontrada" }, { status: 404 });

    const isBusiness = (role === "BUSINESS_OWNER" || role === "STAFF") && existing.businessId === businessId;
    if (!isBusiness) {
      return NextResponse.json({ error: "No tenés permiso para eliminar esta reserva" }, { status: 403 });
    }

    await prisma.booking.delete({ where: { id: params.id } });
    return NextResponse.json({ message: "Reserva eliminada correctamente" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Error al eliminar reserva";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
