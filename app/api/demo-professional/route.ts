import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/** Dev: devuelve el primer business owner para el dashboard admin. */
export async function GET() {
  const owner = await prisma.user.findFirst({
    where: { role: "BUSINESS_OWNER" },
    select: { id: true, name: true, email: true },
  });
  if (!owner) return NextResponse.json({ error: "No hay profesional" }, { status: 404 });
  return NextResponse.json(owner);
}
