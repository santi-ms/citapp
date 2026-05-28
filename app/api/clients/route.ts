import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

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

    const role = (session.user as { role?: string }).role;
    const businessId = await resolveSessionBusinessId(session.user as { id?: string; businessId?: string | null });
    if (!businessId && role !== "BUSINESS_OWNER" && role !== "STAFF") {
      return NextResponse.json({ error: "Solo el negocio puede ver clientes" }, { status: 403 });
    }

    if (!businessId) return NextResponse.json({ error: "Sin negocio asignado" }, { status: 403 });

    const bookings = await prisma.booking.findMany({
      where: { businessId },
      orderBy: { startTime: "desc" },
      include: {
        client: { select: { id: true, name: true, email: true, phone: true, createdAt: true } },
        service: { select: { id: true, name: true, priceCents: true, currency: true } },
      },
    });

    // Agrupar por cliente
    const clientMap = new Map<string, {
      id: string;
      name: string | null;
      email: string | null;
      phone: string | null;
      createdAt: Date;
      totalBookings: number;
      confirmedBookings: number;
      cancelledBookings: number;
      totalSpentCents: number;
      currency: string;
      lastBooking: string;
      firstBooking: string;
      services: Set<string>;
    }>();

    for (const b of bookings) {
      const c = b.client;
      if (!c) continue; // reservas de invitados sin cuenta registrada
      if (!clientMap.has(c.id)) {
        clientMap.set(c.id, {
          id: c.id,
          name: c.name,
          email: c.email,
          phone: c.phone,
          createdAt: c.createdAt,
          totalBookings: 0,
          confirmedBookings: 0,
          cancelledBookings: 0,
          totalSpentCents: 0,
          currency: b.service.currency,
          lastBooking: b.startTime.toISOString(),
          firstBooking: b.startTime.toISOString(),
          services: new Set(),
        });
      }
      const entry = clientMap.get(c.id)!;
      entry.totalBookings++;
      if (b.status === "CONFIRMED") {
        entry.confirmedBookings++;
        entry.totalSpentCents += b.service.priceCents;
      }
      if (b.status === "CANCELLED" || b.status === "REJECTED") entry.cancelledBookings++;
      entry.services.add(b.service.name);
      if (new Date(b.startTime) > new Date(entry.lastBooking)) entry.lastBooking = b.startTime.toISOString();
      if (new Date(b.startTime) < new Date(entry.firstBooking)) entry.firstBooking = b.startTime.toISOString();
    }

    const clients = Array.from(clientMap.values())
      .map((c) => ({ ...c, services: Array.from(c.services) }))
      .sort((a, b) => new Date(b.lastBooking).getTime() - new Date(a.lastBooking).getTime());

    return NextResponse.json(clients);
  } catch (e) {
    return NextResponse.json({ error: "Error al obtener clientes" }, { status: 500 });
  }
}
