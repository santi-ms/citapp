import { sendEmail } from './resend';
import { normalizeBusinessTimezone } from '@/lib/timezone';

interface BookingEmailData {
  clientName: string;
  clientEmail: string;
  serviceName: string;
  startTime: Date;
  endTime: Date;
  professionalName: string;
  businessName?: string;
  price?: string;
  timeZone?: string | null;
}

const BASE_URL = process.env.NEXTAUTH_URL || 'https://citalo.ar';

function fmt(d: Date, timeZone?: string | null) {
  return d.toLocaleDateString('es-AR', {
    timeZone: normalizeBusinessTimezone(timeZone),
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}
function fmtTime(d: Date, timeZone?: string | null) {
  return d.toLocaleTimeString('es-AR', {
    timeZone: normalizeBusinessTimezone(timeZone),
    hour: '2-digit',
    minute: '2-digit',
  });
}

function layout(headerBg: string, icon: string, title: string, subtitle: string, body: string) {
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1.0"/>
<title>Citalo</title>
</head>
<body style="margin:0;padding:0;background:#F5F5FA;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:40px 16px;">
<table width="100%" cellpadding="0" cellspacing="0" style="max-width:540px;">
  <!-- Logo -->
  <tr><td align="center" style="padding-bottom:20px;">
    <span style="background:#2563EB;border-radius:10px;padding:8px 16px;color:#fff;font-size:16px;font-weight:700;">📅 Citalo</span>
  </td></tr>
  <!-- Card -->
  <tr><td style="background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.07);">
    <!-- Header -->
    <table width="100%" cellpadding="0" cellspacing="0"><tr>
      <td style="background:${headerBg};padding:32px;text-align:center;">
        <div style="font-size:40px;">${icon}</div>
        <h1 style="margin:10px 0 4px;color:#fff;font-size:22px;font-weight:700;">${title}</h1>
        <p style="margin:0;color:rgba(255,255,255,0.85);font-size:13px;">${subtitle}</p>
      </td>
    </tr></table>
    <!-- Body -->
    <table width="100%" cellpadding="0" cellspacing="0"><tr>
      <td style="padding:28px 32px 36px;">${body}</td>
    </tr></table>
  </td></tr>
  <!-- Footer -->
  <tr><td align="center" style="padding:20px 0 0;">
    <p style="margin:0;font-size:11px;color:#9CA3AF;">Mensaje automático · No respondas este email</p>
    <p style="margin:3px 0 0;font-size:11px;color:#9CA3AF;">© ${new Date().getFullYear()} Citalo</p>
  </td></tr>
</table>
</td></tr></table>
</body></html>`;
}

function detailsBlock(rows: { label: string; value: string }[]) {
  const items = rows.map((r, i) =>
    `<tr><td style="padding:10px 16px;${i > 0 ? 'border-top:1px solid #F3F4F6;' : ''}">
      <span style="font-size:11px;color:#6B7280;display:block;">${r.label}</span>
      <strong style="font-size:14px;color:#111827;">${r.value}</strong>
    </td></tr>`
  ).join('');
  return `<table width="100%" cellpadding="0" cellspacing="0" style="background:#F9FAFB;border-radius:12px;margin:20px 0;">${items}</table>`;
}

function cta(text: string, href: string, color = '#2563EB') {
  return `<table cellpadding="0" cellspacing="0" style="margin:24px auto 0;"><tr>
    <td style="background:${color};border-radius:12px;">
      <a href="${href}" style="display:block;padding:13px 28px;color:#fff;font-size:14px;font-weight:600;text-decoration:none;">${text}</a>
    </td>
  </tr></table>`;
}

// ── Confirmación al crear reserva ────────────────────────────────────────────
export async function sendBookingConfirmation(data: BookingEmailData) {
  const html = layout(
    'linear-gradient(135deg,#2563EB,#3B82F6)',
    '✓',
    '¡Reserva confirmada!',
    'Tu turno fue registrado exitosamente',
    `<p style="margin:0 0 6px;font-size:15px;color:#111827;">Hola <strong>${data.clientName}</strong>,</p>
     <p style="margin:0 0 4px;font-size:14px;color:#6B7280;line-height:1.6;">Tu reserva fue creada con éxito. Te esperamos en la fecha y hora indicadas.</p>
     ${detailsBlock([
       { label: 'Servicio', value: data.serviceName },
       { label: 'Fecha', value: fmt(data.startTime, data.timeZone) },
       { label: 'Hora', value: `${fmtTime(data.startTime, data.timeZone)} – ${fmtTime(data.endTime, data.timeZone)}` },
       { label: 'Profesional / negocio', value: data.businessName || data.professionalName },
       ...(data.price ? [{ label: 'Precio', value: data.price }] : []),
     ])}
     <p style="margin:0;font-size:13px;color:#6B7280;line-height:1.6;">Si necesitás cancelar o reprogramar, podés hacerlo desde tu panel con al menos 2 horas de anticipación.</p>
     ${cta('Ver mis reservas', `${BASE_URL}/mis-reservas`)}`
  );
  return sendEmail({ to: data.clientEmail, subject: `✓ Reserva confirmada: ${data.serviceName}`, html });
}

// ── Admin aprueba turno (PENDING → CONFIRMED) ────────────────────────────────
export async function sendBookingApproved(data: BookingEmailData) {
  const html = layout(
    'linear-gradient(135deg,#16A34A,#22c55e)',
    '🎉',
    '¡Tu turno fue aprobado!',
    'El profesional confirmó tu reserva',
    `<p style="margin:0 0 6px;font-size:15px;color:#111827;">Hola <strong>${data.clientName}</strong>,</p>
     <p style="margin:0 0 4px;font-size:14px;color:#6B7280;line-height:1.6;">Buenas noticias: <strong>${data.businessName || data.professionalName}</strong> confirmó tu turno. ¡Ya está todo listo!</p>
     ${detailsBlock([
       { label: 'Servicio', value: data.serviceName },
       { label: 'Fecha', value: fmt(data.startTime, data.timeZone) },
       { label: 'Hora', value: `${fmtTime(data.startTime, data.timeZone)} – ${fmtTime(data.endTime, data.timeZone)}` },
       { label: 'Profesional / negocio', value: data.businessName || data.professionalName },
       ...(data.price ? [{ label: 'Precio', value: data.price }] : []),
     ])}
     ${cta('Ver mis reservas', `${BASE_URL}/mis-reservas`, '#16A34A')}`
  );
  return sendEmail({ to: data.clientEmail, subject: `🎉 Turno aprobado: ${data.serviceName}`, html });
}

// ── Cancelación ───────────────────────────────────────────────────────────────
export async function sendBookingCancellation(data: BookingEmailData) {
  const html = layout(
    'linear-gradient(135deg,#DC2626,#EF4444)',
    '✕',
    'Reserva cancelada',
    'Tu turno fue cancelado',
    `<p style="margin:0 0 6px;font-size:15px;color:#111827;">Hola <strong>${data.clientName}</strong>,</p>
     <p style="margin:0 0 4px;font-size:14px;color:#6B7280;line-height:1.6;">Tu reserva fue cancelada. Si querés, podés agendar un nuevo turno cuando quieras.</p>
     ${detailsBlock([
       { label: 'Servicio', value: data.serviceName },
       { label: 'Fecha', value: fmt(data.startTime, data.timeZone) },
       { label: 'Hora', value: `${fmtTime(data.startTime, data.timeZone)} – ${fmtTime(data.endTime, data.timeZone)}` },
       { label: 'Profesional / negocio', value: data.businessName || data.professionalName },
     ])}
     ${cta('Reservar un nuevo turno', `${BASE_URL}/reservar`, '#DC2626')}`
  );
  return sendEmail({ to: data.clientEmail, subject: `Reserva cancelada: ${data.serviceName}`, html });
}

// ── Rechazo por admin ─────────────────────────────────────────────────────────
export async function sendBookingRejected(data: BookingEmailData) {
  const html = layout(
    'linear-gradient(135deg,#6B7280,#9CA3AF)',
    '⚠️',
    'Turno no disponible',
    'Tu solicitud no pudo ser aceptada',
    `<p style="margin:0 0 6px;font-size:15px;color:#111827;">Hola <strong>${data.clientName}</strong>,</p>
     <p style="margin:0 0 4px;font-size:14px;color:#6B7280;line-height:1.6;">Lamentablemente <strong>${data.businessName || data.professionalName}</strong> no puede atenderte en el horario solicitado. Por favor elegí otro turno disponible.</p>
     ${detailsBlock([
       { label: 'Servicio', value: data.serviceName },
       { label: 'Fecha solicitada', value: fmt(data.startTime, data.timeZone) },
       { label: 'Hora solicitada', value: fmtTime(data.startTime, data.timeZone) },
     ])}
     ${cta('Buscar otro turno', `${BASE_URL}/reservar`)}`
  );
  return sendEmail({ to: data.clientEmail, subject: `Tu turno de ${data.serviceName} no pudo confirmarse`, html });
}

// ── Reprogramación ────────────────────────────────────────────────────────────
export async function sendBookingRescheduled(data: BookingEmailData & { oldStartTime: Date }) {
  const html = layout(
    'linear-gradient(135deg,#7C3AED,#A855F7)',
    '🔄',
    'Turno reprogramado',
    'Solicitaste cambiar la fecha/hora',
    `<p style="margin:0 0 6px;font-size:15px;color:#111827;">Hola <strong>${data.clientName}</strong>,</p>
     <p style="margin:0 0 4px;font-size:14px;color:#6B7280;line-height:1.6;">Tu solicitud de reprogramación fue recibida. El profesional revisará el nuevo horario y te confirmará a la brevedad.</p>
     ${detailsBlock([
       { label: 'Servicio', value: data.serviceName },
       { label: 'Nuevo horario', value: `${fmt(data.startTime, data.timeZone)} — ${fmtTime(data.startTime, data.timeZone)}` },
       { label: 'Horario anterior', value: `${fmt(data.oldStartTime, data.timeZone)} — ${fmtTime(data.oldStartTime, data.timeZone)}` },
       { label: 'Profesional / negocio', value: data.businessName || data.professionalName },
     ])}
     <p style="margin:0;font-size:13px;color:#92400E;background:#FEF3C7;border-radius:10px;padding:12px 16px;">
       ⏳ El turno quedó en estado <strong>Pendiente</strong> hasta que el profesional lo confirme.
     </p>
     ${cta('Ver mis reservas', `${BASE_URL}/mis-reservas`, '#7C3AED')}`
  );
  return sendEmail({ to: data.clientEmail, subject: `🔄 Turno reprogramado: ${data.serviceName}`, html });
}

// ── Bienvenida a nuevo negocio (credenciales) ─────────────────────────────────
export async function sendBusinessWelcome({
  ownerName,
  ownerEmail,
  businessName,
  loginUrl,
}: {
  ownerName: string;
  ownerEmail: string;
  businessName: string;
  loginUrl: string;
}) {
  const html = layout(
    'linear-gradient(135deg,#2563EB,#3B82F6)',
    '🎉',
    `¡Bienvenido a Citalo!`,
    `Tu negocio "${businessName}" ya está activo`,
    `<p style="margin:0 0 6px;font-size:15px;color:#111827;">Hola <strong>${ownerName}</strong>,</p>
     <p style="margin:0 0 16px;font-size:14px;color:#6B7280;line-height:1.6;">
       Tu cuenta fue creada exitosamente. A partir de ahora podés gestionar tus reservas, servicios y disponibilidad desde tu panel.
     </p>
     ${detailsBlock([
       { label: 'Negocio', value: businessName },
       { label: 'Email de acceso', value: ownerEmail },
     ])}
     <p style="margin:0 0 16px;font-size:14px;color:#6B7280;line-height:1.6;">
       Te enviamos los datos de acceso por separado. Una vez que ingreses, podés actualizar tu información desde el panel.
     </p>
     ${cta('Ingresar a mi panel', loginUrl)}`
  );
  return sendEmail({
    to: ownerEmail,
    subject: `Tu negocio "${businessName}" ya está en Citalo`,
    html,
  });
}

// ── Alerta nueva suscripción (al super admin) ─────────────────────────────────
export async function sendNewSubscriptionAlert({
  businessName,
  contactEmail,
  plan,
}: {
  businessName: string;
  contactEmail: string;
  plan: string;
}) {
  const superAdminEmail = process.env.SUPER_ADMIN_EMAIL ?? 'superadmin@citalo.ar';
  const appUrl = process.env.NEXTAUTH_URL ?? 'https://citalo.ar';
  const html = layout(
    'linear-gradient(135deg,#16A34A,#22c55e)',
    '💰',
    '¡Nueva suscripción!',
    'Un negocio pagó un plan en Citalo',
    `<p style="margin:0 0 16px;font-size:14px;color:#6B7280;line-height:1.6;">
       Se registró un nuevo pago. Creá la cuenta del negocio desde el panel de Super Admin y el sistema enviará automáticamente las credenciales al owner.
     </p>
     ${detailsBlock([
       { label: 'Nombre del negocio', value: businessName },
       { label: 'Email de contacto', value: contactEmail },
       { label: 'Plan contratado', value: plan },
     ])}
     ${cta('Ir al Super Admin Panel', `${appUrl}/super-admin/businesses`, '#16A34A')}`
  );
  return sendEmail({
    to: superAdminEmail,
    subject: `💰 Nueva suscripción: ${businessName} (Plan ${plan})`,
    html,
  });
}

// ── Recordatorio 24h ──────────────────────────────────────────────────────────
export async function sendBookingReminder(data: BookingEmailData) {
  const html = layout(
    'linear-gradient(135deg,#D97706,#F59E0B)',
    '⏰',
    'Recordatorio de turno',
    'Tu turno es mañana',
    `<p style="margin:0 0 6px;font-size:15px;color:#111827;">Hola <strong>${data.clientName}</strong>,</p>
     <p style="margin:0 0 4px;font-size:14px;color:#6B7280;line-height:1.6;">Te recordamos que tenés un turno programado para mañana. ¡No lo olvides!</p>
     ${detailsBlock([
       { label: 'Servicio', value: data.serviceName },
       { label: 'Fecha', value: fmt(data.startTime, data.timeZone) },
       { label: 'Hora', value: `${fmtTime(data.startTime, data.timeZone)} – ${fmtTime(data.endTime, data.timeZone)}` },
       { label: 'Profesional / negocio', value: data.businessName || data.professionalName },
       ...(data.price ? [{ label: 'Precio', value: data.price }] : []),
     ])}
     <p style="margin:0;font-size:13px;color:#6B7280;line-height:1.6;">Si necesitás cancelar, hacelo con al menos 2 horas de anticipación.</p>
     ${cta('Ver mis reservas', `${BASE_URL}/mis-reservas`, '#D97706')}`
  );
  return sendEmail({ to: data.clientEmail, subject: `⏰ Recordatorio: ${data.serviceName} mañana a las ${fmtTime(data.startTime, data.timeZone)}`, html });
}

// ── Confirmación de activación PRO ───────────────────────────────────────────
export async function sendProActivated({
  ownerName,
  ownerEmail,
  businessName,
  nextPaymentDate,
}: {
  ownerName: string;
  ownerEmail: string;
  businessName: string;
  nextPaymentDate: string | null;
}) {
  const html = layout(
    'linear-gradient(135deg,#2563EB,#3B82F6)',
    '🚀',
    '¡Plan Pro activado!',
    `${businessName} ya tiene acceso a todas las funciones`,
    `<p style="margin:0 0 6px;font-size:15px;color:#111827;">Hola <strong>${ownerName}</strong>,</p>
     <p style="margin:0 0 16px;font-size:14px;color:#6B7280;line-height:1.6;">
       Tu suscripción al <strong>Plan Pro</strong> fue activada exitosamente. Ahora tenés acceso a todas las funciones premium de Citalo.
     </p>
     ${detailsBlock([
       { label: 'Negocio', value: businessName },
       { label: 'Plan', value: 'Pro' },
       ...(nextPaymentDate ? [{ label: 'Próxima renovación', value: nextPaymentDate }] : []),
     ])}
     <p style="margin:0 0 16px;font-size:14px;color:#6B7280;line-height:1.6;">
       Ahora podés agregar equipo ilimitado, recibir reservas sin límite y acceder a reportes avanzados.
     </p>
     ${cta('Ir a mi panel', `${BASE_URL}/admin/dashboard`)}`
  );
  return sendEmail({
    to: ownerEmail,
    subject: `🚀 ¡Plan Pro activado! ${businessName} ya está en modo PRO`,
    html,
  });
}

// ── Confirmación de cancelación PRO ──────────────────────────────────────────
export async function sendProCancelled({
  ownerName,
  ownerEmail,
  businessName,
}: {
  ownerName: string;
  ownerEmail: string;
  businessName: string;
}) {
  const html = layout(
    'linear-gradient(135deg,#6B7280,#9CA3AF)',
    '📋',
    'Suscripción cancelada',
    `${businessName} volvió al plan gratuito`,
    `<p style="margin:0 0 6px;font-size:15px;color:#111827;">Hola <strong>${ownerName}</strong>,</p>
     <p style="margin:0 0 16px;font-size:14px;color:#6B7280;line-height:1.6;">
       Tu suscripción al Plan Pro fue cancelada. Tu negocio volvió al <strong>Plan Free</strong> con hasta 10 reservas por mes.
     </p>
     ${detailsBlock([
       { label: 'Negocio', value: businessName },
       { label: 'Plan actual', value: 'Free (hasta 10 reservas/mes)' },
     ])}
     <p style="margin:0 0 16px;font-size:14px;color:#6B7280;line-height:1.6;">
       Si querés volver al Plan Pro en cualquier momento, podés hacerlo desde tu panel.
     </p>
     ${cta('Volver a Pro', `${BASE_URL}/admin/plans`)}`
  );
  return sendEmail({
    to: ownerEmail,
    subject: `Suscripción Pro cancelada: ${businessName} volvió al plan gratuito`,
    html,
  });
}

// ── Recordatorio 2h antes ────────────────────────────────────────────────────
export async function sendBookingReminder2h(data: BookingEmailData) {
  const html = layout(
    'linear-gradient(135deg,#DC2626,#EF4444)',
    '🔔',
    '¡Tu turno es en 2 horas!',
    'Preparate, tu turno está por empezar',
    `<p style="margin:0 0 6px;font-size:15px;color:#111827;">Hola <strong>${data.clientName}</strong>,</p>
     <p style="margin:0 0 4px;font-size:14px;color:#6B7280;line-height:1.6;">Te recordamos que tu turno es <strong>hoy en aproximadamente 2 horas</strong>. ¡No llegues tarde!</p>
     ${detailsBlock([
       { label: 'Servicio', value: data.serviceName },
       { label: 'Hora', value: `${fmtTime(data.startTime, data.timeZone)} – ${fmtTime(data.endTime, data.timeZone)}` },
       { label: 'Profesional / negocio', value: data.businessName || data.professionalName },
       ...(data.price ? [{ label: 'Precio', value: data.price }] : []),
     ])}
     <p style="margin:0;font-size:13px;color:#92400E;background:#FEF3C7;border-radius:10px;padding:12px 16px;">
       ⚠️ Si no podés asistir, cancelá lo antes posible para liberar el turno.
     </p>
     ${cta('Ver mis reservas', `${BASE_URL}/mis-reservas`, '#DC2626')}`
  );
  return sendEmail({ to: data.clientEmail, subject: `🔔 ¡En 2 horas! ${data.serviceName} a las ${fmtTime(data.startTime, data.timeZone)}`, html });
}

// ── Bienvenida a nuevo staff (credenciales de acceso) ─────────────────────────
export async function sendStaffWelcome({
  staffName,
  staffEmail,
  password,
  businessName,
  loginUrl,
}: {
  staffName: string;
  staffEmail: string;
  password: string;
  businessName: string;
  loginUrl: string;
}) {
  const html = layout(
    'linear-gradient(135deg,#2563EB,#3B82F6)',
    '👋',
    `¡Fuiste agregado al equipo!`,
    `Ahora sos parte de "${businessName}"`,
    `<p style="margin:0 0 6px;font-size:15px;color:#111827;">Hola <strong>${staffName}</strong>,</p>
     <p style="margin:0 0 16px;font-size:14px;color:#6B7280;line-height:1.6;">
       El dueño de <strong>${businessName}</strong> te agregó como miembro del equipo en Citalo. Estos son tus datos de acceso:
     </p>
     ${detailsBlock([
       { label: 'Email', value: staffEmail },
       { label: 'Contraseña', value: password },
     ])}
     <p style="margin:0 0 16px;font-size:14px;color:#6B7280;line-height:1.6;">
       Te recomendamos cambiar tu contraseña desde tu perfil una vez que ingreses.
     </p>
     ${cta('Ingresar al panel', loginUrl)}`
  );
  return sendEmail({
    to: staffEmail,
    subject: `Fuiste agregado al equipo de "${businessName}" en Citalo`,
    html,
  });
}

// ── Recuperación de contraseña ────────────────────────────────────────────────
export async function sendPasswordReset({
  name,
  email,
  resetUrl,
}: {
  name: string;
  email: string;
  resetUrl: string;
}) {
  const html = layout(
    'linear-gradient(135deg,#2563EB,#3B82F6)',
    '🔑',
    'Recuperá tu contraseña',
    'Recibimos tu solicitud de restablecimiento',
    `<p style="margin:0 0 6px;font-size:15px;color:#111827;">Hola <strong>${name}</strong>,</p>
     <p style="margin:0 0 16px;font-size:14px;color:#6B7280;line-height:1.6;">
       Recibimos una solicitud para restablecer la contraseña de tu cuenta. Hacé clic en el botón de abajo para crear una nueva contraseña.
     </p>
     <p style="margin:0 0 16px;font-size:13px;color:#9CA3AF;">Este enlace vence en <strong>1 hora</strong>. Si no solicitaste el cambio, podés ignorar este email.</p>
     ${cta('Restablecer contraseña', resetUrl)}`
  );
  return sendEmail({
    to: email,
    subject: 'Recuperá tu contraseña de Citalo',
    html,
  });
}

// ── Nueva reserva — alerta al owner / staff asignado ─────────────────────────
export async function sendNewBookingAlert({
  recipientName,
  recipientEmail,
  clientName,
  serviceName,
  startTime,
  endTime,
  professionalName,
  businessName,
  calendarUrl,
  timeZone,
}: {
  recipientName: string;
  recipientEmail: string;
  clientName: string;
  serviceName: string;
  startTime: Date;
  endTime: Date;
  professionalName: string;
  businessName: string;
  calendarUrl: string;
  timeZone?: string | null;
}) {
  const html = layout(
    'linear-gradient(135deg,#6366f1,#8b5cf6)',
    '📬',
    '¡Nueva reserva recibida!',
    `Alguien reservó un turno en ${businessName}`,
    `<p style="margin:0 0 6px;font-size:15px;color:#111827;">Hola <strong>${recipientName}</strong>,</p>
     <p style="margin:0 0 16px;font-size:14px;color:#6B7280;line-height:1.6;">
       Recibiste una nueva reserva. Acá están los detalles:
     </p>
     ${detailsBlock([
       { label: 'Cliente', value: clientName },
       { label: 'Servicio', value: serviceName },
       { label: 'Fecha', value: fmt(startTime, timeZone) },
       { label: 'Horario', value: `${fmtTime(startTime, timeZone)} — ${fmtTime(endTime, timeZone)}` },
       { label: 'Profesional asignado', value: professionalName },
     ])}
     ${cta('Ver en el calendario', calendarUrl, '#6366f1')}`
  );
  return sendEmail({
    to: recipientEmail,
    subject: `Nueva reserva: ${clientName} — ${serviceName}`,
    html,
  });
}

