import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { addDaysToDateString, businessDateRangeToUtc, getBusinessMonthRange, utcToBusinessDateString } from "@/lib/timezone";

export const dynamic = "force-dynamic";

async function resolveBusinessId(sessionUser: { id?: string; role?: string; businessId?: string | null }) {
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
    const businessId = await resolveBusinessId(session.user as { id?: string; role?: string; businessId?: string | null });
    if (!businessId && role !== "BUSINESS_OWNER" && role !== "STAFF") {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }
    if (!businessId) return NextResponse.json({ error: "Sin negocio asignado" }, { status: 403 });

    const business = await prisma.business.findUnique({
      where: { id: businessId },
      select: { timezone: true, plan: true },
    });
    if (!business) return NextResponse.json({ error: "Negocio no encontrado" }, { status: 404 });

    const { searchParams } = new URL(request.url);
    const today = utcToBusinessDateString(new Date(), business.timezone);
    const weekStart = searchParams.get("from") ?? today;
    const weekEnd = searchParams.get("to") ?? addDaysToDateString(weekStart, 6);
    const todayRange = businessDateRangeToUtc(today, today, business.timezone);
    const weekRange = businessDateRangeToUtc(weekStart, weekEnd, business.timezone);
    const upcomingRange = businessDateRangeToUtc(today, addDaysToDateString(today, 14), business.timezone);
    const monthRange = getBusinessMonthRange(new Date(), business.timezone);

    const [todayBookings, weekBookings, upcomingBookings, monthlyBookings, services] = await Promise.all([
      prisma.booking.findMany({
        where: { businessId, startTime: { gte: todayRange.start, lt: todayRange.end } },
        select: { id: true, status: true, startTime: true, endTime: true },
      }),
      prisma.booking.findMany({
        where: { businessId, startTime: { gte: weekRange.start, lt: weekRange.end } },
        include: { service: { select: { priceCents: true } } },
      }),
      prisma.booking.findMany({
        where: { businessId, startTime: { gte: upcomingRange.start, lt: upcomingRange.end } },
        select: { id: true, status: true },
      }),
      prisma.booking.findMany({
        where: {
          businessId,
          startTime: { gte: monthRange.start, lt: monthRange.end },
        },
        select: { id: true },
      }),
      prisma.service.findMany({
        where: { businessId, isActive: true },
        select: { id: true },
      }),
    ]);

    const weekCounts = Array.from({ length: 7 }, (_, index) => {
      const date = addDaysToDateString(weekStart, index);
      return weekBookings.filter((booking) => {
        const bookingDate = utcToBusinessDateString(booking.startTime, business.timezone);
        return bookingDate === date && booking.status !== "CANCELLED" && booking.status !== "REJECTED";
      }).length;
    });

    const confirmedWeekBookings = weekBookings.filter((booking) => booking.status === "CONFIRMED");
    const weekRevenueCents = confirmedWeekBookings.reduce(
      (total, booking) => total + (booking.servicePriceCentsSnapshot ?? booking.service.priceCents),
      0
    );

    return NextResponse.json({
      businessTimezone: business.timezone,
      plan: business.plan,
      monthlyCount: monthlyBookings.length,
      serviceCount: services.length,
      today: {
        total: todayBookings.length,
        confirmed: todayBookings.filter((booking) => booking.status === "CONFIRMED").length,
      },
      week: {
        confirmed: confirmedWeekBookings.length,
        revenueCents: weekRevenueCents,
        counts: weekCounts,
      },
      upcoming: {
        total: upcomingBookings.length,
        pending: upcomingBookings.filter((booking) => booking.status === "PENDING").length,
      },
      alerts: {
        planFreeNearLimit: business.plan === "FREE" && monthlyBookings.length >= 8,
        planFreeReached: business.plan === "FREE" && monthlyBookings.length >= 10,
        noServices: services.length === 0,
        manyPending: upcomingBookings.filter((booking) => booking.status === "PENDING").length >= 5,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Error al obtener métricas";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
