import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

async function resolveBusinessId(sessionUser: { id?: string; businessId?: string | null }) {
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

// GET /api/admin/business → datos del negocio del owner/staff autenticado
export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const businessId = await resolveBusinessId(session.user as { id?: string; businessId?: string | null });
  if (!businessId) return NextResponse.json({ error: "Sin negocio asignado" }, { status: 403 });

  const business = await prisma.business.findUnique({
    where: { id: businessId },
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
      plan: true,
      timezone: true,
      mpSubscriptionId: true,
      subscriptionEndDate: true,
      cancelRescheduleHours: true,
    },
  });

  if (!business) return NextResponse.json({ error: "Negocio no encontrado" }, { status: 404 });
  return NextResponse.json(business);
}

// PATCH /api/admin/business → actualizar datos del negocio (solo BUSINESS_OWNER)
export async function PATCH(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const role = (session.user as { role?: string }).role;
  if (role !== "BUSINESS_OWNER") return NextResponse.json({ error: "Solo el dueño puede editar el negocio" }, { status: 403 });

  const businessId = await resolveBusinessId(session.user as { id?: string; businessId?: string | null });
  if (!businessId) return NextResponse.json({ error: "Sin negocio asignado" }, { status: 403 });

  const body = await req.json();
  const { name, description, phone, address, logo, lat, lng, timezone, cancelRescheduleHours } = body;

  if (!name?.trim()) return NextResponse.json({ error: "El nombre es obligatorio" }, { status: 400 });

  const updated = await prisma.business.update({
    where: { id: businessId },
    data: {
      name: name.trim(),
      description: description?.trim() || null,
      phone: phone?.trim() || null,
      address: address?.trim() || null,
      logo: logo?.trim() || null,
      lat: lat != null ? Number(lat) : null,
      lng: lng != null ? Number(lng) : null,
      ...(timezone && { timezone: String(timezone) }),
      ...(cancelRescheduleHours != null && { cancelRescheduleHours: Math.max(0, parseInt(cancelRescheduleHours)) }),
    },
    select: {
      id: true, name: true, slug: true, description: true,
      logo: true, phone: true, address: true, lat: true, lng: true, timezone: true,
      cancelRescheduleHours: true,
    },
  });

  return NextResponse.json(updated);
}
