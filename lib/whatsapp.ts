/**
 * Citalo — WAHA WhatsApp client
 * Sends messages via the self-hosted WAHA instance.
 */

const WAHA_URL = process.env.WAHA_URL ?? "http://178.18.248.232/waha";
const WAHA_API_KEY = process.env.WAHA_API_KEY ?? "";
const WAHA_SESSION = process.env.WAHA_SESSION ?? "default";

/**
 * Converts an Argentine phone number to WAHA chatId format.
 * Examples:
 *   "1161234567"       → "5491161234567@c.us"
 *   "+54 9 11 6123 4567" → "5491161234567@c.us"
 *   "5491161234567"    → "5491161234567@c.us"
 */
export function formatArgentinePhone(phone: string): string {
  // Remove all non-digit characters
  let digits = phone.replace(/\D/g, "");

  // Remove leading + if present (already handled by replace above)
  // Argentina country code is 54
  if (digits.startsWith("54")) {
    // Already has country code — ensure mobile prefix 9 is present
    // 5411... → 54911...  (Buenos Aires landline-style → mobile)
    if (digits.length === 12 && digits.startsWith("54") && !digits.startsWith("549")) {
      digits = "549" + digits.slice(2);
    }
  } else if (digits.startsWith("0")) {
    // Local format with 0 prefix: 011XXXXXXXX → 54911XXXXXXXX
    digits = "54" + "9" + digits.slice(1);
  } else {
    // Local number without country code
    digits = "549" + digits;
  }

  return `${digits}@c.us`;
}

/**
 * Sends a WhatsApp text message via WAHA.
 * Fails silently (logs error, does not throw) to avoid breaking booking flow.
 */
export async function sendWhatsAppMessage(chatId: string, text: string): Promise<void> {
  if (!WAHA_API_KEY) {
    console.warn("[WhatsApp] WAHA_API_KEY not set — skipping message");
    return;
  }

  try {
    const res = await fetch(`${WAHA_URL}/api/sendText`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Api-Key": WAHA_API_KEY,
      },
      body: JSON.stringify({
        session: WAHA_SESSION,
        chatId,
        text,
        linkPreview: false,
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      console.error(`[WhatsApp] Error sending to ${chatId}: ${res.status} — ${body}`);
    }
  } catch (err) {
    console.error(`[WhatsApp] Network error sending to ${chatId}:`, err);
  }
}

/**
 * Builds and sends a booking confirmation WhatsApp message.
 */
export async function sendBookingConfirmationWhatsApp(params: {
  phone: string;
  clientName: string;
  businessName: string;
  serviceName: string;
  date: string;       // e.g. "martes 3 de junio"
  time: string;       // e.g. "10:00"
  staffName: string;
  bookingId: string;
}): Promise<void> {
  const chatId = formatArgentinePhone(params.phone);

  const message = [
    `✅ *Turno confirmado en ${params.businessName}*`,
    ``,
    `Hola ${params.clientName}! Tu turno quedó registrado:`,
    ``,
    `📋 *Servicio:* ${params.serviceName}`,
    `👤 *Profesional:* ${params.staffName}`,
    `📅 *Fecha:* ${params.date}`,
    `🕐 *Horario:* ${params.time} hs`,
    ``,
    `¿Necesitás hacer algún cambio? Respondé con:`,
    `1️⃣ Cambiar horario`,
    `2️⃣ Cancelar turno`,
    `3️⃣ Todo bien, gracias 👍`,
  ].join("\n");

  await sendWhatsAppMessage(chatId, message);
}

/**
 * Sends a 24h reminder WhatsApp message.
 */
export async function sendBookingReminderWhatsApp(params: {
  phone: string;
  clientName: string;
  businessName: string;
  serviceName: string;
  date: string;
  time: string;
  staffName: string;
}): Promise<void> {
  const chatId = formatArgentinePhone(params.phone);

  const message = [
    `⏰ *Recordatorio — ${params.businessName}*`,
    ``,
    `Hola ${params.clientName}! Te recordamos que mañana tenés turno:`,
    ``,
    `📋 *Servicio:* ${params.serviceName}`,
    `👤 *Profesional:* ${params.staffName}`,
    `📅 *Fecha:* ${params.date}`,
    `🕐 *Horario:* ${params.time} hs`,
    ``,
    `Si necesitás cancelar o cambiar el horario, respondé este mensaje.`,
  ].join("\n");

  await sendWhatsAppMessage(chatId, message);
}

/**
 * Sends a 2h reminder WhatsApp message.
 */
export async function sendBookingReminder2hWhatsApp(params: {
  phone: string;
  clientName: string;
  businessName: string;
  serviceName: string;
  date: string;
  time: string;
  staffName: string;
}): Promise<void> {
  const chatId = formatArgentinePhone(params.phone);

  const message = [
    `🔔 *Tu turno es en 2 horas — ${params.businessName}*`,
    ``,
    `Hola ${params.clientName}! En 2 horas tenés:`,
    ``,
    `📋 *Servicio:* ${params.serviceName}`,
    `👤 *Profesional:* ${params.staffName}`,
    `🕐 *Horario:* ${params.time} hs`,
    ``,
    `¡Te esperamos! 👋`,
  ].join("\n");

  await sendWhatsAppMessage(chatId, message);
}

/**
 * Sends a booking cancellation WhatsApp message.
 */
export async function sendBookingCancellationWhatsApp(params: {
  phone: string;
  clientName: string;
  businessName: string;
  serviceName: string;
  date: string;
  time: string;
}): Promise<void> {
  const chatId = formatArgentinePhone(params.phone);

  const message = [
    `❌ *Turno cancelado — ${params.businessName}*`,
    ``,
    `Hola ${params.clientName}, tu turno de *${params.serviceName}* del ${params.date} a las ${params.time} hs fue cancelado.`,
    ``,
    `Si querés reservar otro turno visitá nuestro link o respondé este mensaje.`,
  ].join("\n");

  await sendWhatsAppMessage(chatId, message);
}
