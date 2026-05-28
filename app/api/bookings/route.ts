import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { createBooking } from "@/lib/bookingActions";
import { businessDateRangeToUtc, businessDateToUtcRange } from "@/lib/timezone";

export const dynamic = "force-dynamic";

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

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const clientId = searchParams.get("clientId");
    const date = searchParams.get("date");
    const from = searchParams.get("from");
    const to = searchParams.get("to");
    const limit = parseInt(searchParams.get("limit") ?? "50", 10);

    const role = (session.user as { role?: string }).role;
    const userId = (session.user as { id?: string }).id!;
    const businessId = await resolveSessionBusinessId(session.user as { id?: string; businessId?: string | null });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: any = {};

    if (role === "BUSINESS_OWNER" || role === "STAFF" || businessId) {
      // Panel del negocio: mostrar todas las reservas del negocio
      if (!businessId) return NextResponse.json({ error: "Sin negocio asignado" }, { status: 403 });
      where.businessId = businessId;
    } else if (role === "USER") {
      // Cliente: solo sus propias reservas
      where.clientId = clientId ?? userId;
    } else {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    const business = businessId
      ? await prisma.business.findUnique({ where: { id: businessId }, select: { timezone: true } })
      : null;
    const timeZone = business?.timezone ?? "America/Argentina/Buenos_Aires";

    if (date) {
      const { start, end } = businessDateToUtcRange(date, timeZone);
      where.startTime = { gte: start, lt: end };
    } else if (from || to) {
      const range = businessDateRangeToUtc(from ?? to!, to ?? from!, timeZone);
      where.startTime = {};
      if (from) where.startTime.gte = range.start;
      if (to) where.startTime.lt = range.end;
    }

    const bookings = await prisma.booking.findMany({
      where,
      take: limit,
      orderBy: { startTime: "asc" },
      include: {
        client: { select: { id: true, name: true, email: true } },
        staff: { select: { id: true, name: true } },
        service: { select: { id: true, name: true, durationMinutes: true, priceCents: true, currency: true } },
        business: { select: { id: true, name: true, cancelRescheduleHours: true, timezone: true } },
      },
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result = (bookings as any[]).map((b) => ({
      ...b,
      guestName: b.guestName ?? null,
      guestPhone: b.guestPhone ?? null,
      guestEmail: b.guestEmail ?? null,
    }));

    return NextResponse.json(result);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Error al listar reservas";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    const body = await request.json();
    const { serviceId, date, startTime, clientId, clientEmail, clientName, preferredStaffUserId, guestName, guestPhone, guestEmail } = body;

    if (!serviceId || !date || !startTime) {
      return NextResponse.json({ error: "Faltan campos: serviceId, date, startTime" }, { status: 400 });
    }

    if (session?.user) {
      // Reserva con sesión: validar que el clientId corresponde al usuario
      const userId = (session.user as { id?: string }).id!;
      if (clientId && clientId !== userId) {
        return NextResponse.json({ error: "No autorizado" }, { status: 403 });
      }
      const booking = await createBooking({ serviceId, date, startTime, clientId: userId, clientEmail, clientName, preferredStaffUserId });
      return NextResponse.json(booking);
    }

    // Reserva como invitado: requiere nombre y email
    if (!guestName || !guestEmail) {
      return NextResponse.json({ error: "Como invitado, nombre y email son requeridos" }, { status: 400 });
    }

    const booking = await createBooking({ serviceId, date, startTime, clientId: null, preferredStaffUserId, guestName, guestPhone, guestEmail });
    return NextResponse.json(booking);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Error al crear la reserva";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
