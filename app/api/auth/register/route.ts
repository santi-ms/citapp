import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { sendEmail } from "@/lib/email/resend";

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
    const body = await request.json();
    const { name, email, phone, password, role, businessName } = body;

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email y contraseña son obligatorios" },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: "La contraseña debe tener al menos 6 caracteres" },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({
      where: { email: String(email) },
    });
    if (existing) {
      return NextResponse.json(
        { error: "Ya existe una cuenta con ese email" },
        { status: 400 }
      );
    }

    const hashed = await bcrypt.hash(String(password), 10);

    if (role === "BUSINESS_OWNER") {
      if (!businessName?.trim()) {
        return NextResponse.json(
          { error: "El nombre del negocio es obligatorio" },
          { status: 400 }
        );
      }

      const slug = await uniqueSlug(generateSlug(businessName.trim()));

      await prisma.user.create({
        data: {
          name: name || null,
          email: String(email),
          phone: phone ? String(phone) : null,
          password: hashed,
          role: "BUSINESS_OWNER",
          emailVerified: new Date(), // auto-verificado
          ownedBusiness: {
            create: {
              name: businessName.trim(),
              slug,
            },
          },
        },
      });
    } else {
      await prisma.user.create({
        data: {
          name: name || null,
          email: String(email),
          password: hashed,
          role: "USER",
          emailVerified: new Date(), // auto-verificado
        },
      });
    }

    return NextResponse.json({ ok: true, emailSent: false, autoVerified: true });
  } catch (e) {
    console.error("Register error:", e);
    return NextResponse.json(
      { error: "No se pudo registrar. Intentá nuevamente en unos segundos." },
      { status: 500 }
    );
  }
}

