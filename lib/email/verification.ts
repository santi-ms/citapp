import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email/resend";

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function createVerificationCode() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export async function createAndSendVerificationCode({
  identifier,
  email,
  name,
  subject,
  title = "Verifica tu cuenta",
  intro = "Usa este codigo para confirmar tu email en Citalo.",
}: {
  identifier: string;
  email: string;
  name?: string | null;
  subject: string;
  title?: string;
  intro?: string;
}) {
  const code = createVerificationCode();
  const expires = new Date(Date.now() + 15 * 60 * 1000);

  await prisma.verificationToken.deleteMany({ where: { identifier } });
  await prisma.verificationToken.create({
    data: { identifier, token: code, expires },
  });

  await sendEmail({
    to: email,
    subject,
    html: `<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/><title>Citalo</title></head>
<body style="margin:0;padding:0;background:#F5F5FA;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:40px 16px;">
<table width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;">
  <tr><td align="center" style="padding-bottom:20px;">
    <span style="background:#2563EB;border-radius:10px;padding:8px 16px;color:#fff;font-size:16px;font-weight:700;">Citalo</span>
  </td></tr>
  <tr><td style="background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.07);">
    <table width="100%" cellpadding="0" cellspacing="0"><tr>
      <td style="background:linear-gradient(135deg,#2563EB,#3B82F6);padding:28px 32px;text-align:center;">
        <h1 style="margin:0;color:#fff;font-size:20px;font-weight:700;">${title}</h1>
        <p style="margin:6px 0 0;color:rgba(255,255,255,0.85);font-size:13px;">${intro}</p>
      </td>
    </tr></table>
    <table width="100%" cellpadding="0" cellspacing="0"><tr>
      <td style="padding:32px;">
        <p style="margin:0 0 20px;color:#374151;font-size:15px;">Hola${name ? ` <strong>${name}</strong>` : ""},</p>
        <p style="margin:0 0 24px;color:#6B7280;font-size:14px;line-height:1.6;">Tu codigo de verificacion es:</p>
        <div style="background:#EFF6FF;border:2px dashed #2563EB;border-radius:14px;padding:20px;text-align:center;margin-bottom:24px;">
          <span style="font-size:42px;font-weight:900;letter-spacing:10px;color:#2563EB;">${code}</span>
        </div>
        <p style="margin:0 0 8px;color:#9CA3AF;font-size:12px;text-align:center;">Este codigo expira en <strong>15 minutos</strong>.</p>
        <p style="margin:0;color:#9CA3AF;font-size:11px;text-align:center;">Si no solicitaste este cambio, podes ignorar este email.</p>
      </td>
    </tr></table>
  </td></tr>
</table>
</td></tr></table>
</body>
</html>`,
  });

  return { code, expires };
}

