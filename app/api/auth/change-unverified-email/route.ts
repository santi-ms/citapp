import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import {
  createAndSendVerificationCode,
  isValidEmail,
  normalizeEmail,
} from "@/lib/email/verification";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const currentEmail = normalizeEmail(String(body.currentEmail ?? ""));
    const newEmail = normalizeEmail(String(body.newEmail ?? ""));
    const password = String(body.password ?? "");

    if (!isValidEmail(currentEmail) || !isValidEmail(newEmail) || !password) {
      return NextResponse.json({ error: "Completa email actual, nuevo email y contrasena." }, { status: 400 });
    }

    if (currentEmail === newEmail) {
      return NextResponse.json({ error: "El nuevo email debe ser distinto al actual." }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { email: currentEmail } });
    if (!user || !user.password) {
      return NextResponse.json({ error: "No encontramos una cuenta pendiente con ese email." }, { status: 404 });
    }

    if (user.emailVerified) {
      return NextResponse.json({ error: "Esta cuenta ya esta verificada. Cambia el email desde tu perfil." }, { status: 400 });
    }

    const passwordOk = await bcrypt.compare(password, user.password);
    if (!passwordOk) {
      return NextResponse.json({ error: "La contrasena no coincide con esa cuenta." }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({ where: { email: newEmail } });
    if (existing && existing.id !== user.id) {
      return NextResponse.json({ error: "Ya existe una cuenta con ese email." }, { status: 400 });
    }

    await prisma.$transaction([
      prisma.verificationToken.deleteMany({
        where: { identifier: { in: [currentEmail, newEmail] } },
      }),
      prisma.user.update({
        where: { id: user.id },
        data: { email: newEmail, emailVerified: null },
      }),
    ]);

    await createAndSendVerificationCode({
      identifier: newEmail,
      email: newEmail,
      name: user.name,
      subject: "Confirma tu nuevo email de Citalo",
      title: "Confirma tu email",
      intro: "Usa este codigo para activar tu cuenta con el email correcto.",
    });

    return NextResponse.json({ ok: true, email: newEmail });
  } catch (error) {
    console.error("Change unverified email error:", error);
    return NextResponse.json({ error: "No se pudo cambiar el email." }, { status: 500 });
  }
}

