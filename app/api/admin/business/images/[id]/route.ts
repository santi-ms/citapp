import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// DELETE /api/admin/business/images/[id] → eliminar imagen de la galería
export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const role = (session.user as { role?: string }).role;
  if (role !== "BUSINESS_OWNER") return NextResponse.json({ error: "Solo el dueño puede editar la galería" }, { status: 403 });

  const businessId = (session.user as { businessId?: string | null }).businessId;
  if (!businessId) return NextResponse.json({ error: "Sin negocio asignado" }, { status: 403 });

  const image = await prisma.businessImage.findUnique({ where: { id: params.id } });
  if (!image || image.businessId !== businessId) {
    return NextResponse.json({ error: "Imagen no encontrada" }, { status: 404 });
  }

  await prisma.businessImage.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
