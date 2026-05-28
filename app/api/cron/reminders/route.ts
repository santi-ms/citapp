import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendBookingReminder } from "@/lib/email/templates";
import { addDaysToDateString, businessDateToUtcRange, utcToBusinessDateString } from "@/lib/timezone";

export const dynamic = "force-dynamic";

// Runs once per day and sends the 24h reminder for tomorrow in the business timezone.
export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const secret = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const targetDate = addDaysToDateString(utcToBusinessDateString(new Date()), 1);
  const { start: startOfDayUTC, end: endOfDayUTC } = businessDateToUtcRange(targetDate);

  const bookings = await prisma.booking.findMany({
    where: {
      status: "CONFIRMED",
      reminderSentAt: null,
      startTime: { gte: startOfDayUTC, lt: endOfDayUTC },
    },
    include: {
      client: { select: { name: true, email: true } },
      staff: { select: { name: true } },
      business: { select: { name: true, timezone: true } },
      service: { select: { name: true, durationMinutes: true, priceCents: true, currency: true } },
    },
  });

  const results = await Promise.allSettled(
    bookings
      .filter((b) => b.guestEmail || b.client?.email)
      .map(async (booking) => {
        const recipientEmail = (booking.guestEmail ?? booking.client?.email)!;
        const recipientName = booking.guestName ?? booking.client?.name ?? "Cliente";
        const price = new Intl.NumberFormat("es-AR", {
          style: "currency",
          currency: booking.service.currency,
        }).format(booking.service.priceCents / 100);

        await sendBookingReminder({
          clientName: recipientName,
          clientEmail: recipientEmail,
          serviceName: booking.service.name,
          startTime: booking.startTime,
          endTime: booking.endTime,
          professionalName: booking.staff.name ?? "Profesional",
          businessName: booking.business.name,
          timeZone: booking.businessTimezone || booking.business.timezone,
          price,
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
            channel: "EMAIL",
            type: "BOOKING_REMINDER",
            to: recipientEmail,
            subject: `Recordatorio: ${booking.service.name} mañana`,
            message: `Recordatorio enviado para el turno del ${booking.startTime.toISOString()}`,
            sentAt: new Date(),
          },
        });
      })
  );

  const sent = results.filter((r) => r.status === "fulfilled").length;
  const failed = results.filter((r) => r.status === "rejected").length;

  results.forEach((r, i) => {
    if (r.status === "rejected") {
      console.error(`Error en recordatorio booking[${i}]:`, r.reason);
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
