import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { createServiceSchema } from "@/lib/validation/serviceSchemas";

export const dynamic = "force-dynamic";

function isBusinessUser(role?: string) {
  return role === "BUSINESS_OWNER" || role === "STAFF";
}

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
    const { searchParams } = new URL(request.url);
    const businessId = searchParams.get("businessId");
    const slug = searchParams.get("slug");

    // Buscar por slug (página pública /reservar/[slug])
    if (slug) {
      const business = await prisma.business.findUnique({ where: { slug } });
      if (!business || business.status !== "ACTIVE") {
        return NextResponse.json({ error: "Negocio no encontrado" }, { status: 404 });
      }
      const services = await prisma.service.findMany({
        where: { businessId: business.id, isActive: true },
        orderBy: { name: "asc" },
      });
      return NextResponse.json(services);
    }

    // Buscar por businessId (panel del negocio)
    if (businessId) {
      const services = await prisma.service.findMany({
        where: { businessId },
        orderBy: { name: "asc" },
      });
      return NextResponse.json(services);
    }

    // Sin parámetros → usar el businessId de la sesión
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const bid = await resolveSessionBusinessId(session.user as { id?: string; businessId?: string | null });
    if (!bid) return NextResponse.json({ error: "Sin negocio asignado" }, { status: 403 });

    const services = await prisma.service.findMany({
      where: { businessId: bid },
      orderBy: { name: "asc" },
    });

    return NextResponse.json(services);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Error al listar servicios";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const role = (session.user as { role?: string }).role;
    if (!isBusinessUser(role)) {
      return NextResponse.json({ error: "Solo el negocio puede crear servicios" }, { status: 403 });
    }

    const businessId = (session.user as { businessId?: string | null }).businessId;
    if (!businessId) return NextResponse.json({ error: "Sin negocio asignado" }, { status: 403 });

    const body = await request.json();
    const validatedData = createServiceSchema.parse({ ...body, businessId });

    const service = await prisma.service.create({ data: validatedData });
    return NextResponse.json(service, { status: 201 });
  } catch (e) {
    if (e instanceof Error && e.name === "ZodError") {
      return NextResponse.json({ error: "Datos inválidos", details: e }, { status: 400 });
    }
    const message = e instanceof Error ? e.message : "Error al crear servicio";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
