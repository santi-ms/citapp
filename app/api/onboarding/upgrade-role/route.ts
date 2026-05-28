import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export const dynamic = "force-dynamic";

// Upgradea un USER a BUSINESS_OWNER. Es idempotente para evitar errores si la sesion queda atrasada.
export async function POST() {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const userId = (session.user as { id?: string }).id!;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { ownedBusiness: true },
    });

    if (!user) {
      return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });
    }

    if (user.ownedBusiness) {
      return NextResponse.json({ ok: true, alreadyHasBusiness: true });
    }

    if (user.role !== "USER") {
      return NextResponse.json({ ok: true, alreadyUpgraded: true });
    }

    await prisma.user.update({
      where: { id: userId },
      data: { role: "BUSINESS_OWNER" },
    });

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("Upgrade role error:", e);
    return NextResponse.json({ error: "Error al actualizar rol" }, { status: 500 });
  }
}
