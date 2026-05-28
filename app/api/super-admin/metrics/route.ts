import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user || (session.user as { role?: string }).role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    const [
      totalBusinesses,
      activeBusinesses,
      inactiveBusinesses,
      totalBookings,
      totalUsers,
      recentBusinesses,
    ] = await Promise.all([
      prisma.business.count(),
      prisma.business.count({ where: { status: "ACTIVE" } }),
      prisma.business.count({ where: { status: "INACTIVE" } }),
      prisma.booking.count(),
      prisma.user.count({ where: { role: "USER" } }),
      prisma.business.findMany({
        take: 5,
        orderBy: { createdAt: "desc" },
        include: {
          owner: { select: { name: true, email: true } },
          _count: { select: { bookings: true } },
        },
      }),
    ]);

    return NextResponse.json({
      totalBusinesses,
      activeBusinesses,
      inactiveBusinesses,
      totalBookings,
      totalUsers,
      recentBusinesses,
    });
  } catch (e) {
    return NextResponse.json({ error: "Error al obtener métricas" }, { status: 500 });
  }
}
