import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// GET /api/businesses/[slug] → info pública del negocio + staff
export async function GET(
  _req: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const business = await prisma.business.findUnique({
      where: { slug: params.slug },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        logo: true,
        phone: true,
        address: true,
        lat: true,
        lng: true,
        status: true,
        timezone: true,
        staff: {
          select: {
            id: true,
            role: true,
            user: { select: { id: true, name: true, image: true } },
          },
        },
        images: {
          orderBy: { order: "asc" },
          select: { id: true, url: true },
        },
      },
    });

    if (!business) {
      return NextResponse.json({ error: "Negocio no encontrado" }, { status: 404 });
    }

    if (business.status !== "ACTIVE") {
      return NextResponse.json({ error: "Este negocio no está disponible" }, { status: 403 });
    }

    const reviewSummary = { average: 0, total: 0 };
    try {
      const summary = await prisma.businessReview.aggregate({
        where: {
          businessId: business.id,
          status: "VISIBLE",
        },
        _avg: { rating: true },
        _count: { _all: true },
      });

      reviewSummary.average = summary._avg.rating ? Math.round(summary._avg.rating * 10) / 10 : 0;
      reviewSummary.total = summary._count._all;
    } catch {
      // La tabla de reseñas puede no existir hasta aplicar la migración.
    }

    return NextResponse.json({
      ...business,
      reviewSummary,
    });
  } catch (e) {
    return NextResponse.json({ error: "Error al cargar el negocio" }, { status: 500 });
  }
}
