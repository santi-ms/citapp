import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendBookingReminder2h } from "@/lib/email/templates";

export const dynamic = "force-dynamic";

// Corre cada hora. Manda recordatorio de 2h a turnos CONFIRMADOS que empiezan
// en los próximos 90-150 minutos (ventana centrada en las 2h) y aún no recibieron este reminder.
export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const secret = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const now = new Date();
  const windowStart = new Date(now.getTime() + 90 * 60 * 1000);  // en 90 minutos
  const windowEnd = new Date(now.getTime() + 150 * 60 * 1000);   // en 150 minutos

  const bookings = await prisma.booking.findMany({
    where: {
      status: "CONFIRMED",
      reminder2hSentAt: null,
      startTime: { gte: windowStart, lte: windowEnd },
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

        await sendBookingReminder2h({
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
          data: { reminder2hSentAt: new Date() },
        });

        await prisma.notification.create({
          data: {
            businessId: booking.businessId,
            userId: booking.clientId ?? null,
            bookingId: booking.id,
            channel: "EMAIL",
            type: "BOOKING_REMINDER",
            to: recipientEmail,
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
      console.error(`Error en recordatorio 2h booking[${i}]:`, r.reason);
    }
  });

  return NextResponse.json({ ok: true, checked: bookings.length, sent, failed });
}
