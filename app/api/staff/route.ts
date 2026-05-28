import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import bcrypt from "bcryptjs";
import { sendStaffWelcome } from "@/lib/email/templates";

export const dynamic = "force-dynamic";

async function resolveSessionRole(sessionUser: { id?: string; role?: string }) {
  if (!sessionUser.id || sessionUser.role !== "USER") return sessionUser.role ?? null;
  const user = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    select: { role: true },
  });
  return user?.role ?? sessionUser.role ?? null;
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

// GET → listar staff del negocio
export async function GET() {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const businessId = await resolveSessionBusinessId(session.user as { id?: string; businessId?: string | null });
    if (!businessId) return NextResponse.json({ error: "Sin negocio asignado" }, { status: 403 });

    const staff = await prisma.businessStaff.findMany({
      where: { businessId },
      include: { user: { select: { id: true, name: true, email: true, image: true, createdAt: true } } },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json(staff);
  } catch {
    return NextResponse.json({ error: "Error al obtener equipo" }, { status: 500 });
  }
}

// POST → agregar miembro al equipo
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const role = await resolveSessionRole(session.user as { id?: string; role?: string });
    if (role !== "BUSINESS_OWNER") {
      return NextResponse.json({ error: "Solo el dueño puede agregar empleados" }, { status: 403 });
    }

    const ownerId = (session.user as { id?: string }).id!;
    const ownedBusiness = await prisma.business.findFirst({
      where: { ownerId },
      select: { id: true, plan: true, name: true },
    });
    if (!ownedBusiness) return NextResponse.json({ error: "Sin negocio asignado" }, { status: 403 });
    const businessId = ownedBusiness.id;

    // Verificar plan FREE: no permite staff adicional
    const business = { plan: ownedBusiness.plan };
    if (business?.plan === "FREE") {
      return NextResponse.json(
        { error: "PLAN_LIMIT: El plan Free no permite agregar empleados adicionales. Actualizá al plan Pro para gestionar tu equipo." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { name, email, password } = body;

    if (!name || !email || !password) {
      return NextResponse.json({ error: "Nombre, email y contraseña son requeridos" }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      // Si ya existe, agregarlo al negocio si no está ya
      const alreadyInBusiness = await prisma.businessStaff.findUnique({
        where: { businessId_userId: { businessId, userId: existing.id } },
      });
      if (alreadyInBusiness) {
        return NextResponse.json({ error: "Este usuario ya es parte del equipo" }, { status: 409 });
      }
      const member = await prisma.businessStaff.upsert({
        where: { businessId_userId: { businessId, userId: existing.id } },
        create: { businessId, userId: existing.id, role: "STAFF" },
        update: {},
        include: { user: { select: { id: true, name: true, email: true, image: true, createdAt: true } } },
      });
      return NextResponse.json(member, { status: 201 });
    }

    const hashed = await bcrypt.hash(password, 10);

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name,
          email,
          password: hashed,
          role: "STAFF",
          emailVerified: new Date(),
          timezone: "America/Argentina/Buenos_Aires",
        },
      });
      const member = await tx.businessStaff.create({
        data: { businessId, userId: user.id, role: "STAFF" },
        include: { user: { select: { id: true, name: true, email: true, image: true, createdAt: true } } },
      });
      return member;
    });

    // Enviar email con credenciales al nuevo staff
    const loginUrl = `${process.env.NEXTAUTH_URL ?? "https://citalo.ar"}/login`;
    try {
      await sendStaffWelcome({
        staffName: name,
        staffEmail: email,
        password,
        businessName: ownedBusiness.name ?? "tu negocio",
        loginUrl,
      });
    } catch (emailErr) {
      console.error("Error enviando email a staff:", emailErr);
    }

    return NextResponse.json(result, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Error al agregar empleado" }, { status: 500 });
  }
}

