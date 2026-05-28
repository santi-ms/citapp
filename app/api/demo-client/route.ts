import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/** Dev/demo: devuelve el primer usuario con rol CLIENT para usar en reservas sin login. */
export async function GET() {
  const client = await prisma.user.findFirst({
    where: { role: "USER" },
    select: { id: true, email: true, name: true },
  });
  if (!client) return NextResponse.json({ error: "No hay cliente demo" }, { status: 404 });
  return NextResponse.json(client);
}
