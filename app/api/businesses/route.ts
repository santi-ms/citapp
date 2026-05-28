import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// GET /api/businesses → lista todos los negocios activos (público)
export async function GET() {
  try {
    const businesses = await prisma.business.findMany({
      where: { status: "ACTIVE" },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        logo: true,
        phone: true,
        address: true,
      },
      orderBy: { name: "asc" },
    });

    const reviewSummaries = new Map<string, { average: number; total: number }>();
    try {
      const groupedReviews = await prisma.businessReview.groupBy({
        by: ["businessId"],
        where: {
          businessId: { in: businesses.map((business) => business.id) },
          status: "VISIBLE",
        },
        _avg: { rating: true },
        _count: { _all: true },
      });

      groupedReviews.forEach((review) => {
        reviewSummaries.set(review.businessId, {
          average: review._avg.rating ? Math.round(review._avg.rating * 10) / 10 : 0,
          total: review._count._all,
        });
      });
    } catch {
      // La tabla de reseñas puede no existir hasta aplicar la migración.
    }

    return NextResponse.json(
      businesses.map((business) => ({
        ...business,
        reviewSummary: reviewSummaries.get(business.id) ?? { average: 0, total: 0 },
      }))
    );
  } catch {
    return NextResponse.json({ error: "Error al cargar negocios" }, { status: 500 });
  }
}
