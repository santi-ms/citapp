import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const MAX_IMAGES = 10;

// GET /api/admin/business/images → lista de imágenes de galería del negocio
export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const businessId = (session.user as { businessId?: string | null }).businessId;
  if (!businessId) return NextResponse.json({ error: "Sin negocio asignado" }, { status: 403 });

  const images = await prisma.businessImage.findMany({
    where: { businessId },
    orderBy: { order: "asc" },
    select: { id: true, url: true, order: true },
  });

  return NextResponse.json(images);
}

// POST /api/admin/business/images → agregar imagen a la galería
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const role = (session.user as { role?: string }).role;
  if (role !== "BUSINESS_OWNER") return NextResponse.json({ error: "Solo el dueño puede editar la galería" }, { status: 403 });

  const businessId = (session.user as { businessId?: string | null }).businessId;
  if (!businessId) return NextResponse.json({ error: "Sin negocio asignado" }, { status: 403 });

  const count = await prisma.businessImage.count({ where: { businessId } });
  if (count >= MAX_IMAGES) {
    return NextResponse.json({ error: `Máximo ${MAX_IMAGES} imágenes permitidas` }, { status: 400 });
  }

  const { url } = await req.json();
  if (!url?.trim()) return NextResponse.json({ error: "URL requerida" }, { status: 400 });

  const image = await prisma.businessImage.create({
    data: { url: url.trim(), businessId, order: count },
    select: { id: true, url: true, order: true },
  });

  return NextResponse.json(image);
}
