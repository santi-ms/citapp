import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import {
  createAndSendVerificationCode,
  isValidEmail,
  normalizeEmail,
} from "@/lib/email/verification";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    const userId = (session?.user as { id?: string } | undefined)?.id;
    if (!userId) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const body = await request.json();
    const newEmail = normalizeEmail(String(body.newEmail ?? ""));
    const currentPassword = String(body.currentPassword ?? "");

    if (!isValidEmail(newEmail)) {
      return NextResponse.json({ error: "Ingresa un email valido." }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });

    if (user.email && normalizeEmail(user.email) === newEmail) {
      return NextResponse.json({ error: "Ese ya es tu email actual." }, { status: 400 });
    }

    if (!user.password) {
      return NextResponse.json({ error: "Las cuentas creadas con Google no pueden cambiar el email desde Citalo." }, { status: 400 });
    }

    if (!currentPassword) {
      return NextResponse.json({ error: "Ingresa tu contrasena actual." }, { status: 400 });
    }
    const passwordOk = await bcrypt.compare(currentPassword, user.password);
    if (!passwordOk) {
      return NextResponse.json({ error: "La contrasena actual es incorrecta." }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({ where: { email: newEmail } });
    if (existing && existing.id !== user.id) {
      return NextResponse.json({ error: "Ya existe una cuenta con ese email." }, { status: 400 });
    }

    await createAndSendVerificationCode({
      identifier: `email-change:${user.id}:${newEmail}`,
      email: newEmail,
      name: user.name,
      subject: "Confirma el cambio de email de Citalo",
      title: "Confirma tu nuevo email",
      intro: "Usa este codigo para cambiar el email de acceso de tu cuenta.",
    });

    return NextResponse.json({ ok: true, email: newEmail });
  } catch (error) {
    console.error("Request email change error:", error);
    return NextResponse.json({ error: "No se pudo enviar el codigo." }, { status: 500 });
  }
}

