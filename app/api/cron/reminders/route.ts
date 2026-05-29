import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendBookingReminderWhatsApp } from "@/lib/whatsapp";
import { addDaysToDateString, businessDateToUtcRange, utcToBusinessDateString } from "@/lib/timezone";

export const dynamic = "force-dynamic";

/**
 * Runs once per day (configured in vercel.json).
 * Sends a 24h WhatsApp reminder for tomorrow's confirmed bookings,
 * BUT only if the booking was made MORE than 24h before the appointment
 * (i.e. booked with advance notice). Last-minute bookings (within 24h)
 * already received the confirmation and don't need an extra reminder.
 */
export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const secret = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const targetDate = addDaysToDateString(utcToBusinessDateString(new Date()), 1);
  const { start: startOfDayUTC, end: endOfDayUTC } = businessDateToUtcRange(targetDate);

  // Only remind bookings created BEFORE today started — meaning the booking
  // was made with more than ~24h notice. Bookings created today for tomorrow
  // are "last-minute" and get only the initial confirmation.
  const bookings = await prisma.booking.findMany({
    where: {
      status: "CONFIRMED",
      reminderSentAt: null,
      startTime: { gte: startOfDayUTC, lt: endOfDayUTC },
      createdAt: { lt: startOfDayUTC }, // booked before today → advance notice
    },
    include: {
      client: { select: { name: true, phone: true } },
      staff: { select: { name: true } },
      business: { select: { name: true, timezone: true } },
      service: { select: { name: true } },
    },
  });

  const results = await Promise.allSettled(
    bookings
      .map(async (booking) => {
        const phone = booking.guestPhone ?? booking.client?.phone ?? null;
        if (!phone) return; // no phone → skip

        const tz = booking.businessTimezone || booking.business.timezone;
        const startLocal = new Date(booking.startTime).toLocaleString("es-AR", {
          timeZone: tz,
          weekday: "long",
          day: "numeric",
          month: "long",
        });
        const timeLocal = new Date(booking.startTime).toLocaleString("es-AR", {
          timeZone: tz,
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        });

        await sendBookingReminderWhatsApp({
          phone,
          clientName: booking.guestName ?? booking.client?.name ?? "Cliente",
          businessName: booking.business.name,
          serviceName: booking.service.name,
          date: startLocal,
          time: timeLocal,
          staffName: booking.staff.name ?? "Profesional",
        });

        await prisma.booking.update({
          where: { id: booking.id },
          data: { reminderSentAt: new Date() },
        });

        await prisma.notification.create({
          data: {
            businessId: booking.businessId,
            userId: booking.clientId ?? null,
            bookingId: booking.id,
            channel: "SMS",
            type: "BOOKING_REMINDER",
            to: phone,
            subject: `Recordatorio: ${booking.service.name} mañana`,
            message: `Recordatorio 24h enviado para el turno del ${booking.startTime.toISOString()}`,
            sentAt: new Date(),
          },
        });
      })
  );

  const sent = results.filter((r) => r.status === "fulfilled").length;
  const failed = results.filter((r) => r.status === "rejected").length;

  results.forEach((r, i) => {
    if (r.status === "rejected") {
      console.error(`[cron/reminders] Error booking[${i}]:`, (r as PromiseRejectedResult).reason);
    }
  });

  return NextResponse.json({
    ok: true,
    date: targetDate,
    checked: bookings.length,
    sent,
    failed,
  });
}
