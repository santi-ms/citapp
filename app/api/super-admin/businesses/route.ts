import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import bcrypt from "bcryptjs";
import { sendBusinessWelcome } from "@/lib/email/templates";
import { getBusinessMonthRange } from "@/lib/timezone";

export const dynamic = "force-dynamic";

const FREE_PLAN_BOOKING_LIMIT = 10;

function requireSuperAdmin(role?: string) {
  if (role !== "SUPER_ADMIN") return false;
  return true;
}

// GET /api/super-admin/businesses → lista todos los negocios
export async function GET() {
  try {
    const session = await auth();
    if (!session?.user || !requireSuperAdmin((session.user as { role?: string }).role)) {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    const businesses = await prisma.business.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        owner: { select: { id: true, name: true, email: true } },
        _count: { select: { bookings: true, staff: true } },
      },
    });

    const now = new Date();
    const monthlyUsage = new Map(
      await Promise.all(
        businesses.map(async (business) => {
          const { start, end } = getBusinessMonthRange(now, business.timezone);
          const count = await prisma.booking.count({
            where: {
              businessId: business.id,
              startTime: { gte: start, lt: end },
            },
          });

          return [business.id, count] as const;
        })
      )
    );

    return NextResponse.json(
      businesses.map((business) => ({
        ...business,
        monthlyBookingsCount: monthlyUsage.get(business.id) ?? 0,
        freePlanMonthlyLimit: business.plan === "FREE" ? FREE_PLAN_BOOKING_LIMIT : null,
      }))
    );
  } catch (e) {
    return NextResponse.json({ error: "Error al obtener negocios" }, { status: 500 });
  }
}

// POST /api/super-admin/businesses → crear negocio + owner
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user || !requireSuperAdmin((session.user as { role?: string }).role)) {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    const body = await request.json();
    const { businessName, slug, ownerName, ownerEmail, ownerPassword, plan } = body;

    if (!businessName || !slug || !ownerEmail || !ownerPassword) {
      return NextResponse.json(
        { error: "Faltan campos: businessName, slug, ownerEmail, ownerPassword" },
        { status: 400 }
      );
    }

    // Verificar slug único
    const existingSlug = await prisma.business.findUnique({ where: { slug } });
    if (existingSlug) {
      return NextResponse.json({ error: "El slug ya está en uso" }, { status: 409 });
    }

    // Verificar email único
    const existingEmail = await prisma.user.findUnique({ where: { email: ownerEmail } });
    if (existingEmail) {
      return NextResponse.json({ error: "El email ya está registrado" }, { status: 409 });
    }

    const hashedPassword = await bcrypt.hash(ownerPassword, 10);

    // Crear owner + business + businessStaff en una transacción
    const result = await prisma.$transaction(async (tx) => {
      const owner = await tx.user.create({
        data: {
          email: ownerEmail,
          name: ownerName || ownerEmail.split("@")[0],
          password: hashedPassword,
          role: "BUSINESS_OWNER",
          timezone: "America/Argentina/Buenos_Aires",
        },
      });

      const business = await tx.business.create({
        data: {
          name: businessName,
          slug,
          status: "ACTIVE",
          plan: plan ?? "FREE",
          ownerId: owner.id,
        },
      });

      await tx.businessStaff.upsert({
        where: { businessId_userId: { businessId: business.id, userId: owner.id } },
        create: { businessId: business.id, userId: owner.id, role: "OWNER" },
        update: {},
      });

      return { owner, business };
    });

    // Enviar email de bienvenida con credenciales
    const loginUrl = `${process.env.NEXTAUTH_URL ?? "http://localhost:3000"}/login`;
    try {
      await sendBusinessWelcome({
        ownerName: result.owner.name ?? ownerEmail.split("@")[0],
        ownerEmail,
        businessName,
        loginUrl,
      });
    } catch (emailErr) {
      console.error("Email de bienvenida no enviado:", emailErr);
      // No falla la creación si el email falla
    }

    return NextResponse.json(result, { status: 201 });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Error al crear negocio";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
