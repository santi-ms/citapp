import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendWhatsAppMessage, formatArgentinePhone } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Normaliza un número de teléfono a solo dígitos */
function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, "");
}

/** Extrae dígitos del chatId de WAHA (ej: "5493756630607@c.us" → "5493756630607") */
function chatIdToDigits(chatId: string): string {
  return chatId.split("@")[0].replace(/\D/g, "");
}

/**
 * Busca el próximo turno CONFIRMED asociado a un teléfono.
 * Compara los últimos 10 dígitos para tolerar variaciones de formato.
 */
async function findUpcomingBookingByPhone(senderDigits: string) {
  const last10 = senderDigits.slice(-10);
  const now = new Date();

  const bookings = await prisma.booking.findMany({
    where: {
      status: "CONFIRMED",
      startTime: { gte: now },
    },
    include: {
      client: { select: { name: true, phone: true, email: true } },
      staff: { select: { name: true } },
      service: { select: { name: true } },
      business: {
        select: {
          name: true,
          slug: true,
          phone: true,
          timezone: true,
          owner: { select: { name: true, phone: true } },
        },
      },
    },
    orderBy: { startTime: "asc" },
  });

  return (
    bookings.find((b) => {
      const gDigits = b.guestPhone ? normalizePhone(b.guestPhone).slice(-10) : null;
      const cDigits = b.client?.phone ? normalizePhone(b.client.phone).slice(-10) : null;
      return gDigits === last10 || cDigits === last10;
    }) ?? null
  );
}

// ─── Webhook handler ──────────────────────────────────────────────────────────

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // WAHA envía distintos tipos de eventos — solo nos interesan mensajes entrantes de texto
    const event: string = body.event ?? "";
    const payload = body.payload ?? {};

    // Ignorar eventos que no sean mensajes, o mensajes propios
    if (!event.startsWith("message") || payload.fromMe === true) {
      return NextResponse.json({ ok: true });
    }

    const from: string = payload.from ?? "";
    const rawText: string = (payload.body ?? "").trim();

    // Solo procesar chatIds individuales (@c.us), no grupos (@g.us)
    if (!from.endsWith("@c.us") || !rawText) {
      return NextResponse.json({ ok: true });
    }

    const senderDigits = chatIdToDigits(from);
    const reply = rawText.replace(/\s+/g, "");

    // Solo procesar respuestas 1, 2 o 3
    if (!["1", "2", "3"].includes(reply)) {
      return NextResponse.json({ ok: true });
    }

    // Buscar turno activo del remitente
    const booking = await findUpcomingBookingByPhone(senderDigits);

    if (!booking) {
      await sendWhatsAppMessage(
        from,
        "No encontré ningún turno próximo asociado a tu número. Si tenés dudas, contactanos directamente."
      );
      return NextResponse.json({ ok: true });
    }

    const businessName = booking.business.name;
    const businessSlug = booking.business.slug;
    const bookingLink = `https://citalo.ar/reservar/${businessSlug}`;
    const tz = booking.businessTimezone || booking.business.timezone;
    const serviceName = booking.serviceNameSnapshot ?? booking.service.name;
    const clientName = booking.guestName ?? booking.client?.name ?? "Cliente";

    const formattedDate = booking.startTime.toLocaleDateString("es-AR", {
      weekday: "long",
      day: "numeric",
      month: "long",
      timeZone: tz,
    });
    const formattedTime = booking.startTime.toLocaleTimeString("es-AR", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: tz,
    });

    // ── Opción 3: Todo bien ───────────────────────────────────────────────────
    if (reply === "3") {
      await sendWhatsAppMessage(
        from,
        `¡Perfecto, te esperamos! 🙌\n\n📅 *${formattedDate}* a las *${formattedTime} hs*\n📍 *${businessName}*`
      );
      return NextResponse.json({ ok: true });
    }

    // ── Opción 1: Cambiar horario ─────────────────────────────────────────────
    if (reply === "1") {
      await sendWhatsAppMessage(
        from,
        `Para cambiar el horario de tu turno, reservá el nuevo horario desde este link:\n\n🔗 ${bookingLink}\n\nTu turno actual (*${formattedDate}* a las *${formattedTime} hs*) seguirá activo hasta que lo canceles respondiendo *2*.`
      );
      return NextResponse.json({ ok: true });
    }

    // ── Opción 2: Cancelar ────────────────────────────────────────────────────
    if (reply === "2") {
      // Verificar que el turno no sea en menos de 1h (protección mínima)
      const hoursUntil = (booking.startTime.getTime() - Date.now()) / 3_600_000;
      if (hoursUntil < 1) {
        await sendWhatsAppMessage(
          from,
          `⚠️ Tu turno es en menos de 1 hora y ya no se puede cancelar por este medio.\n\nContactá directamente a *${businessName}* para avisar.`
        );
        return NextResponse.json({ ok: true });
      }

      // Cancelar en la base de datos
      await prisma.booking.update({
        where: { id: booking.id },
        data: { status: "CANCELLED" },
      });

      // Registrar notificación
      await prisma.notification.create({
        data: {
          businessId: booking.businessId,
          userId: booking.clientId ?? null,
          bookingId: booking.id,
          channel: "SMS",
          type: "BOOKING_CANCELLATION",
          to: senderDigits,
          subject: "Turno cancelado vía WhatsApp",
          message: `${clientName} canceló el turno de ${serviceName} (${formattedDate} ${formattedTime}) via WhatsApp.`,
          sentAt: new Date(),
        },
      });

      // Notificar al dueño del negocio por WhatsApp (si tiene teléfono)
      const ownerPhone = booking.business.owner?.phone ?? booking.business.phone ?? null;
      if (ownerPhone) {
        const ownerChatId = formatArgentinePhone(ownerPhone);
        sendWhatsAppMessage(
          ownerChatId,
          `❌ *Turno cancelado por el cliente*\n\n👤 *Cliente:* ${clientName}\n📋 *Servicio:* ${serviceName}\n📅 *Fecha:* ${formattedDate}\n🕐 *Horario:* ${formattedTime} hs`
        ).catch(console.error);
      }

      // Confirmar al cliente
      await sendWhatsAppMessage(
        from,
        `✅ Tu turno de *${serviceName}* del *${formattedDate}* a las *${formattedTime} hs* fue cancelado correctamente.\n\nSi querés reservar otro turno: 🔗 ${bookingLink}`
      );

      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[WhatsApp Webhook] Error:", err);
    // Siempre devolver 200 para que WAHA no reintente indefinidamente
    return NextResponse.json({ ok: true });
  }
}
