import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendBookingReminder2hWhatsApp } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

/**
 * Runs every hour (configured in vercel.json).
 * Sends a 2h WhatsApp reminder for confirmed bookings starting in 90-150 min,
 * BUT only if the booking was made MORE than 24h before the appointment
 * (advance booking). Last-minute bookings already received the confirmation.
 */
export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const secret = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const now = new Date();
  const windowStart = new Date(now.getTime() + 90 * 60 * 1000);  // en 90 minutos
  const windowEnd = new Date(now.getTime() + 150 * 60 * 1000);   // en 150 minutos

  // Only remind if booked with more than 24h of advance notice.
  // We check this by ensuring createdAt < startTime - 24h.
  // Since windowStart ≈ now + 90min, we approximate:
  // createdAt < now + 90min - 24h = now - 22.5h ≈ now - 23h (safe margin)
  const advanceThreshold = new Date(now.getTime() - 23 * 60 * 60 * 1000);

  const bookings = await prisma.booking.findMany({
    where: {
      status: "CONFIRMED",
      reminder2hSentAt: null,
      startTime: { gte: windowStart, lte: windowEnd },
      createdAt: { lt: advanceThreshold }, // booked with advance notice
    },
    include: {
      client: { select: { name: true, phone: true } },
      staff: { select: { name: true } },
      business: { select: { name: true, timezone: true } },
      service: { select: { name: true } },
    },
  });

  const results = await Promise.allSettled(
    bookings.map(async (booking) => {
      const phone = booking.guestPhone ?? booking.client?.phone ?? null;
      if (!phone) return; // no phone → skip

      const tz = booking.businessTimezone || booking.business.timezone;
      const timeLocal = new Date(booking.startTime).toLocaleString("es-AR", {
        timeZone: tz,
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      });
      const dateLocal = new Date(booking.startTime).toLocaleString("es-AR", {
        timeZone: tz,
        weekday: "long",
        day: "numeric",
        month: "long",
      });

      await sendBookingReminder2hWhatsApp({
        phone,
        clientName: booking.guestName ?? booking.client?.name ?? "Cliente",
        businessName: booking.business.name,
        serviceName: booking.service.name,
        date: dateLocal,
        time: timeLocal,
        staffName: booking.staff.name ?? "Profesional",
      });

      await prisma.booking.update({
        where: { id: booking.id },
        data: { reminder2hSentAt: new Date() },
      });

      await prisma.notification.create({
        data: {
          businessId: booking.businessId,
          userId: booking.clientId ?? null,
          bookingId: booking.id,
          channel: "SMS",
          type: "BOOKING_REMINDER",
          to: phone,
          subject: `Tu turno de ${booking.service.name} es en 2 horas`,
          message: `Recordatorio 2h enviado para el turno del ${booking.startTime.toISOString()}`,
          sentAt: new Date(),
        },
      });
    })
  );

  const sent = results.filter((r) => r.status === "fulfilled").length;
  const failed = results.filter((r) => r.status === "rejected").length;

  results.forEach((r, i) => {
    if (r.status === "rejected") {
      console.error(`[cron/reminders-2h] Error booking[${i}]:`, (r as PromiseRejectedResult).reason);
    }
  });

  return NextResponse.json({ ok: true, checked: bookings.length, sent, failed });
}
