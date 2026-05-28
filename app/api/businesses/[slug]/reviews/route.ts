import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  authorName: z.string().max(80).optional().nullable(),
  comment: z.string().max(300).optional().nullable(),
  website: z.string().max(200).optional().nullable(),
});

function getVisitorHash(request: NextRequest) {
  const forwardedFor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const realIp = request.headers.get("x-real-ip")?.trim();
  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  const userAgent = request.headers.get("user-agent") ?? "unknown-agent";
  const visitor = `${forwardedFor ?? realIp ?? cfIp ?? "unknown-ip"}|${userAgent}`;
  const secret = process.env.REVIEW_HASH_SECRET ?? process.env.NEXTAUTH_SECRET ?? "reservly-review-secret";

  return crypto.createHash("sha256").update(`${secret}:${visitor}`).digest("hex");
}

function cleanOptionalText(value?: string | null) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function isMissingReviewsTableError(error: unknown) {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2021") {
    return String(error.meta?.table ?? "").includes("BusinessReview");
  }

  return (
    error instanceof Error &&
    error.message.includes("BusinessReview") &&
    error.message.includes("does not exist")
  );
}

export async function GET(
  _request: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const business = await prisma.business.findUnique({
      where: { slug: params.slug },
      select: { id: true, status: true },
    });

    if (!business) {
      return NextResponse.json({ error: "Negocio no encontrado" }, { status: 404 });
    }

    if (business.status !== "ACTIVE") {
      return NextResponse.json({ error: "Este negocio no está disponible" }, { status: 403 });
    }

    const where = { businessId: business.id, status: "VISIBLE" as const };
    const [summary, reviews] = await Promise.all([
      prisma.businessReview.aggregate({
        where,
        _avg: { rating: true },
        _count: { _all: true },
      }),
      prisma.businessReview.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: 6,
        select: {
          id: true,
          rating: true,
          authorName: true,
          comment: true,
          createdAt: true,
        },
      }),
    ]);

    const average = summary._avg.rating ? Math.round(summary._avg.rating * 10) / 10 : 0;

    return NextResponse.json({
      average,
      total: summary._count._all,
      reviews,
    });
  } catch (error) {
    if (isMissingReviewsTableError(error)) {
      return NextResponse.json({
        average: 0,
        total: 0,
        reviews: [],
        unavailable: true,
      });
    }

    return NextResponse.json({ error: "Error al cargar reseñas" }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const body = await request.json();
    const parsed = reviewSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "Revisá la valoración ingresada" }, { status: 400 });
    }

    if (cleanOptionalText(parsed.data.website)) {
      return NextResponse.json({ error: "No se pudo registrar la valoración" }, { status: 400 });
    }

    const business = await prisma.business.findUnique({
      where: { slug: params.slug },
      select: { id: true, status: true },
    });

    if (!business) {
      return NextResponse.json({ error: "Negocio no encontrado" }, { status: 404 });
    }

    if (business.status !== "ACTIVE") {
      return NextResponse.json({ error: "Este negocio no está disponible" }, { status: 403 });
    }

    const ipHash = getVisitorHash(request);
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recentCount = await prisma.businessReview.count({
      where: {
        businessId: business.id,
        ipHash,
        createdAt: { gte: since },
      },
    });

    if (recentCount >= 3) {
      return NextResponse.json(
        { error: "Ya recibimos varias valoraciones desde este dispositivo. Probá de nuevo mañana." },
        { status: 429 }
      );
    }

    const review = await prisma.businessReview.create({
      data: {
        businessId: business.id,
        rating: parsed.data.rating,
        authorName: cleanOptionalText(parsed.data.authorName),
        comment: cleanOptionalText(parsed.data.comment),
        ipHash,
      },
      select: {
        id: true,
        rating: true,
        authorName: true,
        comment: true,
        createdAt: true,
      },
    });

    return NextResponse.json(review, { status: 201 });
  } catch (error) {
    if (isMissingReviewsTableError(error)) {
      return NextResponse.json(
        { error: "Las valoraciones se estan activando. Proba de nuevo mas tarde." },
        { status: 503 }
      );
    }

    return NextResponse.json({ error: "Error al guardar reseña" }, { status: 500 });
  }
}
