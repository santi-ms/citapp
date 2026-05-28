import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { sendEmail } from "@/lib/email/resend";

export const dynamic = "force-dynamic";

function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}

async function uniqueSlug(base: string): Promise<string> {
  let slug = base;
  let i = 0;
  while (await prisma.business.findUnique({ where: { slug } })) {
    i++;
    slug = `${base}-${i}`;
  }
  return slug;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, email, password, role, businessName } = body;

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email y contraseña son obligatorios" },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: "La contraseña debe tener al menos 6 caracteres" },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({
      where: { email: String(email) },
    });
    if (existing) {
      return NextResponse.json(
        { error: "Ya existe una cuenta con ese email" },
        { status: 400 }
      );
    }

    const hashed = await bcrypt.hash(String(password), 10);

    if (role === "BUSINESS_OWNER") {
      if (!businessName?.trim()) {
        return NextResponse.json(
          { error: "El nombre del negocio es obligatorio" },
          { status: 400 }
        );
      }

      const slug = await uniqueSlug(generateSlug(businessName.trim()));

      await prisma.user.create({
        data: {
          name: name || null,
          email: String(email),
          password: hashed,
          role: "BUSINESS_OWNER",
          ownedBusiness: {
            create: {
              name: businessName.trim(),
              slug,
            },
          },
        },
      });
    } else {
      await prisma.user.create({
        data: {
          name: name || null,
          email: String(email),
          password: hashed,
          role: "USER",
        },
      });
    }

    // Generate 6-digit OTP code (valid 15 minutes)
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expires = new Date(Date.now() + 15 * 60 * 1000);

    // Delete any previous unused tokens for this email
    await prisma.verificationToken.deleteMany({
      where: { identifier: String(email) },
    });

    await prisma.verificationToken.create({
      data: { identifier: String(email), token: code, expires },
    });

    await sendEmail({
      to: String(email),
      subject: `${code} es tu código de verificación de Citalo`,
      html: `<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/><title>Verificá tu cuenta</title></head>
<body style="margin:0;padding:0;background:#F5F5FA;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:40px 16px;">
<table width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;">
  <tr><td align="center" style="padding-bottom:20px;">
    <span style="background:#2563EB;border-radius:10px;padding:8px 16px;color:#fff;font-size:16px;font-weight:700;">📅 Citalo</span>
  </td></tr>
  <tr><td style="background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.07);">
    <table width="100%" cellpadding="0" cellspacing="0"><tr>
      <td style="background:linear-gradient(135deg,#2563EB,#3B82F6);padding:28px 32px;text-align:center;">
        <h1 style="margin:0;color:#fff;font-size:20px;font-weight:700;">Verificá tu cuenta</h1>
        <p style="margin:6px 0 0;color:rgba(255,255,255,0.85);font-size:13px;">Usá el código de abajo para activar tu cuenta</p>
      </td>
    </tr></table>
    <table width="100%" cellpadding="0" cellspacing="0"><tr>
      <td style="padding:32px;">
        <p style="margin:0 0 20px;color:#374151;font-size:15px;">Hola${name ? ` <strong>${name}</strong>` : ""},</p>
        <p style="margin:0 0 24px;color:#6B7280;font-size:14px;line-height:1.6;">Tu código de verificación es:</p>
        <div style="background:#EFF6FF;border:2px dashed #2563EB;border-radius:14px;padding:20px;text-align:center;margin-bottom:24px;">
          <span style="font-size:42px;font-weight:900;letter-spacing:10px;color:#2563EB;">${code}</span>
        </div>
        <p style="margin:0 0 8px;color:#9CA3AF;font-size:12px;text-align:center;">Este código expira en <strong>15 minutos</strong>.</p>
        <p style="margin:0;color:#9CA3AF;font-size:11px;text-align:center;">Si no creaste esta cuenta, podés ignorar este email.</p>
      </td>
    </tr></table>
  </td></tr>
</table>
</td></tr></table>
</body>
</html>`,
    });

    return NextResponse.json({ ok: true, emailSent: true });
  } catch (e) {
    console.error("Register error:", e);
    return NextResponse.json(
      { error: "No se pudo registrar. Intentá nuevamente en unos segundos." },
      { status: 500 }
    );
  }
}

