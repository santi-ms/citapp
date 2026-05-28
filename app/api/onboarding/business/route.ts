import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { sendBusinessWelcome } from "@/lib/email/templates";

export const dynamic = "force-dynamic";

function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}

async function uniqueSlug(base: string): Promise<string> {
  let slug = base;
  let i = 0;
  while (await prisma.business.findUnique({ where: { slug } })) {
    i++;
    slug = `${base}-${i}`;
  }
  return slug;
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const userId = (session.user as { id?: string }).id!;
    const role = (session.user as { role?: string }).role;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true, name: true, email: true },
    });

    if (role !== "BUSINESS_OWNER" && user?.role !== "BUSINESS_OWNER") {
      return NextResponse.json({ error: "Solo para dueños de negocio" }, { status: 403 });
    }

    // Verificar que no tenga un negocio ya creado
    const existing = await prisma.business.findFirst({ where: { ownerId: userId } });
    if (existing) {
      return NextResponse.json({ error: "Ya tenés un negocio creado" }, { status: 400 });
    }

    const body = await request.json();
    const { businessName } = body;

    if (!businessName?.trim()) {
      return NextResponse.json({ error: "El nombre del negocio es obligatorio" }, { status: 400 });
    }

    if (businessName.trim().length > 100) {
      return NextResponse.json({ error: "El nombre no puede superar los 100 caracteres" }, { status: 400 });
    }

    const slug = await uniqueSlug(generateSlug(businessName.trim()));

    const business = await prisma.$transaction(async (tx) => {
      const biz = await tx.business.create({
        data: {
          name: businessName.trim(),
          slug,
          ownerId: userId,
        },
      });

      await tx.businessStaff.upsert({
        where: { businessId_userId: { businessId: biz.id, userId } },
        create: { businessId: biz.id, userId, role: "OWNER" },
        update: {},
      });

      return biz;
    });

    // Email de bienvenida (no bloquea)
    if (user?.email) {
      sendBusinessWelcome({
        ownerName: user.name ?? "Owner",
        ownerEmail: user.email,
        businessName: business.name,
        loginUrl: `${process.env.NEXTAUTH_URL ?? "https://citalo.ar"}/login`,
      }).catch(console.error);
    }

    return NextResponse.json({
      ok: true,
      businessId: business.id,
      businessSlug: business.slug,
    });
  } catch (e) {
    console.error("Onboarding business error:", e);
    return NextResponse.json({ error: "Error al crear el negocio" }, { status: 500 });
  }
}

