import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { isValidEmail, normalizeEmail } from "@/lib/email/verification";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    const userId = (session?.user as { id?: string } | undefined)?.id;
    if (!userId) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const body = await request.json();
    const newEmail = normalizeEmail(String(body.newEmail ?? ""));
    const code = String(body.code ?? "").trim();

    if (!isValidEmail(newEmail) || !/^\d{6}$/.test(code)) {
      return NextResponse.json({ error: "Codigo o email invalido." }, { status: 400 });
    }

    const identifier = `email-change:${userId}:${newEmail}`;
    const record = await prisma.verificationToken.findFirst({
      where: { identifier, token: code },
    });

    if (!record) {
      return NextResponse.json({ error: "Codigo incorrecto." }, { status: 400 });
    }

    if (record.expires < new Date()) {
      await prisma.verificationToken.delete({ where: { token: record.token } });
      return NextResponse.json({ error: "El codigo expiro. Pedi uno nuevo." }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({ where: { email: newEmail } });
    if (existing && existing.id !== userId) {
      await prisma.verificationToken.delete({ where: { token: record.token } });
      return NextResponse.json({ error: "Ya existe una cuenta con ese email." }, { status: 400 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id: userId },
        data: { email: newEmail, emailVerified: new Date() },
        select: { id: true, name: true, email: true, phone: true, timezone: true, role: true, createdAt: true },
      });
      await tx.verificationToken.deleteMany({ where: { identifier } });
      return user;
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Confirm email change error:", error);
    return NextResponse.json({ error: "No se pudo confirmar el cambio." }, { status: 500 });
  }
}
