import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import bcrypt from "bcryptjs";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const userId = (session.user as { id?: string }).id;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, phone: true, timezone: true, role: true, createdAt: true },
    });

    if (!user) return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });
    return NextResponse.json(user);
  } catch (e) {
    return NextResponse.json({ error: "Error al obtener perfil" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const userId = (session.user as { id?: string }).id!;
    const body = await request.json();

    // Cambio de contraseña
    if (body.currentPassword || body.newPassword) {
      if (!body.currentPassword || !body.newPassword) {
        return NextResponse.json({ error: "Se requieren la contraseña actual y la nueva." }, { status: 400 });
      }
      if (body.newPassword.length < 8) {
        return NextResponse.json({ error: "La nueva contraseña debe tener al menos 8 caracteres." }, { status: 400 });
      }
      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (!user?.password) return NextResponse.json({ error: "No se puede cambiar la contraseña." }, { status: 400 });

      const ok = await bcrypt.compare(String(body.currentPassword), user.password);
      if (!ok) return NextResponse.json({ error: "La contraseña actual es incorrecta." }, { status: 400 });

      const hashed = await bcrypt.hash(String(body.newPassword), 12);
      await prisma.user.update({ where: { id: userId }, data: { password: hashed } });
      return NextResponse.json({ success: true, message: "Contraseña actualizada correctamente." });
    }

    // Actualizar datos del perfil
    const allowed = ["name", "phone", "timezone"] as const;
    const data: Record<string, string> = {};
    for (const key of allowed) {
      if (body[key] !== undefined) data[key] = String(body[key]);
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: "No hay campos para actualizar." }, { status: 400 });
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data,
      select: { id: true, name: true, email: true, phone: true, timezone: true, role: true },
    });

    return NextResponse.json(updated);
  } catch (e) {
    return NextResponse.json({ error: "Error al actualizar perfil" }, { status: 500 });
  }
}
