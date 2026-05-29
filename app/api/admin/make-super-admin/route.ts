import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const secret = req.headers.get("x-secret");
  if (secret !== "citalo-setup-2026") {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { email } = await req.json();
  if (!email) return NextResponse.json({ error: "Email requerido" }, { status: 400 });

  // Primero buscar el usuario
  const existing = await prisma.user.findFirst({
    where: { email },
    select: { id: true, email: true, role: true },
  });

  if (!existing) {
    // Listar los primeros 10 usuarios para debug
    const users = await prisma.user.findMany({ select: { email: true, role: true }, take: 10 });
    return NextResponse.json({ error: "Usuario no encontrado", users });
  }

  const user = await prisma.user.update({
    where: { id: existing.id },
    data: { role: "SUPER_ADMIN" },
    select: { email: true, role: true },
  });

  return NextResponse.json({ ok: true, user });
}
