import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

async function resolveBusinessId(userId?: string, sessionBusinessId?: string | null) {
  if (sessionBusinessId) return sessionBusinessId;
  if (!userId) return null;

  const ownedBusiness = await prisma.business.findFirst({
    where: { ownerId: userId },
    select: { id: true },
  });
  if (ownedBusiness) return ownedBusiness.id;

  const membership = await prisma.businessStaff.findFirst({
    where: { userId },
    select: { businessId: true },
    orderBy: { createdAt: "asc" },
  });
  return membership?.businessId ?? null;
}

// GET /api/admin/reviews — list all reviews for the business
export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const userId = (session.user as { id?: string }).id;
  const businessId = await resolveBusinessId(
    userId,
    (session.user as { businessId?: string | null }).businessId
  );
  if (!businessId) return NextResponse.json({ error: "Sin negocio asignado" }, { status: 403 });

  const reviews = await prisma.businessReview.findMany({
    where: { businessId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      rating: true,
      authorName: true,
      comment: true,
      status: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ reviews });
}

// PATCH /api/admin/reviews — update review status
export async function PATCH(request: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const userId = (session.user as { id?: string }).id;
  const businessId = await resolveBusinessId(
    userId,
    (session.user as { businessId?: string | null }).businessId
  );
  if (!businessId) return NextResponse.json({ error: "Sin negocio asignado" }, { status: 403 });

  const body = await request.json();
  const { reviewId, status } = body as { reviewId?: string; status?: string };

  if (!reviewId || !["VISIBLE", "HIDDEN"].includes(status ?? "")) {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  // Verify review belongs to this business
  const review = await prisma.businessReview.findUnique({
    where: { id: reviewId },
    select: { businessId: true },
  });
  if (!review || review.businessId !== businessId) {
    return NextResponse.json({ error: "Reseña no encontrada" }, { status: 404 });
  }

  const updated = await prisma.businessReview.update({
    where: { id: reviewId },
    data: { status: status as "VISIBLE" | "HIDDEN" },
    select: { id: true, status: true },
  });

  return NextResponse.json(updated);
}

// DELETE /api/admin/reviews — delete a review
export async function DELETE(request: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const userId = (session.user as { id?: string }).id;
  const businessId = await resolveBusinessId(
    userId,
    (session.user as { businessId?: string | null }).businessId
  );
  if (!businessId) return NextResponse.json({ error: "Sin negocio asignado" }, { status: 403 });

  const { searchParams } = new URL(request.url);
  const reviewId = searchParams.get("id");

  if (!reviewId) return NextResponse.json({ error: "ID requerido" }, { status: 400 });

  // Verify review belongs to this business
  const review = await prisma.businessReview.findUnique({
    where: { id: reviewId },
    select: { businessId: true },
  });
  if (!review || review.businessId !== businessId) {
    return NextResponse.json({ error: "Reseña no encontrada" }, { status: 404 });
  }

  await prisma.businessReview.delete({ where: { id: reviewId } });

  return NextResponse.json({ ok: true });
}
