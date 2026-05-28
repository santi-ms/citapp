import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const { email, code } = await request.json();

    if (!email || !code) {
      return NextResponse.json({ error: "Datos incompletos" }, { status: 400 });
    }

    const record = await prisma.verificationToken.findFirst({
      where: { identifier: String(email), token: String(code) },
    });

    if (!record) {
      return NextResponse.json({ error: "Código incorrecto" }, { status: 400 });
    }

    if (record.expires < new Date()) {
      await prisma.verificationToken.delete({ where: { token: record.token } });
      return NextResponse.json({ error: "El código expiró. Registrate de nuevo." }, { status: 400 });
    }

    await prisma.user.update({
      where: { email: String(email) },
      data: { emailVerified: new Date() },
    });

    await prisma.verificationToken.delete({ where: { token: record.token } });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Error al verificar" }, { status: 500 });
  }
}
