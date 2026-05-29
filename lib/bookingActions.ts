"use server";

import { BookingStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  businessDateToUtcRange,
  getBusinessMonthRange,
  localDateTimeToUtc,
  normalizeTime,
  utcDateOnlyString,
} from "@/lib/timezone";
import {
  sendBookingApproved,
  sendBookingCancellation,
  sendBookingConfirmation,
  sendBookingRejected,
  sendBookingRescheduled,
  sendNewBookingAlert,
} from "@/lib/email/templates";
import {
  sendBookingConfirmationWhatsApp,
  sendBookingCancellationWhatsApp,
} from "@/lib/whatsapp";

const MAX_RETRIES = 2;
const ACTIVE_BOOKING_STATUSES: BookingStatus[] = ["PENDING", "CONFIRMED"];

type CreateBookingInput = {
  serviceId: string;
  date: string;
  startTime: string;
  clientId?: string | null;
  clientEmail?: string;
  clientName?: string;
  guestName?: string;
  guestPhone?: string;
  guestEmail?: string;
  preferredStaffUserId?: string | null;
};

type Actor = {
  userId: string;
  role?: string;
  businessId?: string | null;
};

function isSerializationError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && (error as { code: string }).code === "P2034";
}

function priceLabel(cents: number, currency: string) {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency }).format(cents / 100);
}

function parseTimeToMinutes(time: string) {
  const [hour, minute] = normalizeTime(time).split(":").map(Number);
  return (hour ?? 0) * 60 + (minute ?? 0);
}

function isStartAlignedToServiceDuration(startTime: string, availabilityStartTime: string, durationMinutes: number) {
  const offset = parseTimeToMinutes(startTime) - parseTimeToMinutes(availabilityStartTime);
  return offset >= 0 && offset % durationMinutes === 0;
}

const publicBookingInclude = {
  client: true,
  staff: true,
  service: true,
  business: { include: { owner: { select: { id: true, name: true, email: true } } } },
} satisfies Prisma.BookingInclude;

type PublicBooking = Prisma.BookingGetPayload<{ include: typeof publicBookingInclude }>;

async function checkFreePlanLimit(
  tx: Prisma.TransactionClient,
  business: { id: string; plan: string; timezone: string }
) {
  if (business.plan !== "FREE") return;
  const { start, end } = getBusinessMonthRange(new Date(), business.timezone);
  const monthlyCount = await tx.booking.count({
    where: {
      businessId: business.id,
      startTime: { gte: start, lt: end },
    },
  });
  if (monthlyCount >= 10) {
    throw new Error(
      "PLAN_LIMIT: Este negocio alcanzó el límite de 10 reservas del plan gratuito. Contactá al negocio para más información."
    );
  }
}

async function findCandidateStaff(
  tx: Prisma.TransactionClient,
  args: {
    businessId: string;
    date: string;
    startTime: string;
    endTime: string;
    durationMinutes: number;
    dayOfWeek: number;
    preferredStaffUserId?: string | null;
  }
) {
  const candidateStaff = await tx.businessStaff.findMany({
    where: {
      businessId: args.businessId,
      ...(args.preferredStaffUserId ? { userId: args.preferredStaffUserId } : {}),
      availabilities: {
        some: {
          isActive: true,
          OR: [
            {
              isRecurring: true,
              dayOfWeek: args.dayOfWeek,
              startTime: { lte: args.startTime },
              endTime: { gte: args.endTime },
            },
            {
              isRecurring: false,
              date: {
                gte: localDateTimeToUtc(args.date, "00:00", "UTC"),
                lt: localDateTimeToUtc(args.date, "23:59", "UTC"),
              },
              startTime: { lte: args.startTime },
              endTime: { gte: args.endTime },
            },
          ],
        },
      },
    },
    include: {
      user: true,
      availabilities: { where: { isActive: true } },
    },
  });

  return candidateStaff.filter((staff) =>
    staff.availabilities.some((availability) => {
      const matchesRecurring =
        availability.isRecurring && availability.dayOfWeek !== null && availability.dayOfWeek === args.dayOfWeek;
      const matchesSpecific = !availability.isRecurring && availability.date && utcDateOnlyString(availability.date) === args.date;

      return (
        (matchesRecurring || matchesSpecific) &&
        availability.startTime <= args.startTime &&
        availability.endTime >= args.endTime &&
        isStartAlignedToServiceDuration(args.startTime, availability.startTime, args.durationMinutes)
      );
    })
  );
}

async function staffHasConflict(
  tx: Prisma.TransactionClient,
  args: {
    businessId: string;
    staffUserId: string;
    start: Date;
    end: Date;
    bufferBeforeMinutes: number;
    bufferAfterMinutes: number;
    excludeBookingId?: string;
  }
) {
  const candidateBlockedStart = new Date(args.start.getTime() - args.bufferBeforeMinutes * 60000);
  const candidateBlockedEnd = new Date(args.end.getTime() + args.bufferAfterMinutes * 60000);
  const overlap = await tx.booking.findFirst({
    where: {
      businessId: args.businessId,
      staffId: args.staffUserId,
      status: { in: ACTIVE_BOOKING_STATUSES },
      ...(args.excludeBookingId ? { id: { not: args.excludeBookingId } } : {}),
      startTime: { lt: candidateBlockedEnd },
      endTime: { gt: candidateBlockedStart },
    },
    include: {
      service: { select: { bufferBeforeMinutes: true, bufferAfterMinutes: true } },
    },
  });
  if (!overlap) return false;

  const overlapBlockedStart = new Date(overlap.startTime.getTime() - (overlap.service?.bufferBeforeMinutes ?? 0) * 60000);
  const overlapBlockedEnd = new Date(overlap.endTime.getTime() + (overlap.service?.bufferAfterMinutes ?? 0) * 60000);
  return candidateBlockedStart < overlapBlockedEnd && candidateBlockedEnd > overlapBlockedStart;
}

async function sendCreateNotifications(
  booking: PublicBooking,
  input: CreateBookingInput,
  date: string,
  startTime: string
) {
  const recipientEmail = input.guestEmail ?? input.clientEmail ?? booking.client?.email ?? "";
  const recipientName = input.guestName ?? booking.client?.name ?? "Cliente";
  const serviceName = booking.serviceNameSnapshot ?? booking.service.name;
  const serviceCurrency = booking.serviceCurrencySnapshot ?? booking.service.currency;
  const servicePrice = booking.servicePriceCentsSnapshot ?? booking.service.priceCents;

  if (recipientEmail) {
    try {
      await sendBookingConfirmation({
        clientName: recipientName,
        clientEmail: recipientEmail,
        serviceName,
        startTime: booking.startTime,
        endTime: booking.endTime,
        professionalName: booking.staff.name || "Profesional",
        businessName: booking.business.name,
        timeZone: booking.businessTimezone || booking.business.timezone,
        price: priceLabel(servicePrice, serviceCurrency),
      });

      await prisma.notification.create({
        data: {
          businessId: booking.businessId,
          userId: booking.clientId ?? null,
          bookingId: booking.id,
          channel: "EMAIL",
          type: "BOOKING_CONFIRMATION",
          to: recipientEmail,
          subject: "Confirmación de reserva",
          message: `Reserva confirmada: ${serviceName} el ${date} a las ${startTime}.`,
          sentAt: new Date(),
        },
      });
    } catch (emailError) {
      await prisma.notification.create({
        data: {
          businessId: booking.businessId,
          userId: booking.clientId ?? null,
          bookingId: booking.id,
          channel: "EMAIL",
          type: "BOOKING_CONFIRMATION",
          to: recipientEmail,
          subject: "Confirmación de reserva",
          message: `Reserva confirmada: ${serviceName} el ${date} a las ${startTime}.`,
          error: emailError instanceof Error ? emailError.message : "Error desconocido",
        },
      });
    }
  }

  // WhatsApp notification
  const clientPhone = input.guestPhone ?? booking.client?.phone ?? null;
  if (clientPhone) {
    const tz = booking.businessTimezone || booking.business.timezone;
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
    sendBookingConfirmationWhatsApp({
      phone: clientPhone,
      clientName: recipientName,
      businessName: booking.business.name,
      serviceName,
      date: formattedDate,
      time: formattedTime,
      staffName: booking.staff.name || "Profesional",
      bookingId: booking.id,
    }).catch(console.error);
  }

  const owner = booking.business.owner;
  const calendarUrl = `${process.env.NEXTAUTH_URL ?? "https://citalo.ar"}/admin/calendar`;
  const alertData = {
    clientName: input.guestName ?? booking.client?.name ?? "Invitado",
    serviceName,
    startTime: booking.startTime,
    endTime: booking.endTime,
    professionalName: booking.staff.name || "Profesional",
    businessName: booking.business.name,
    calendarUrl,
    timeZone: booking.businessTimezone || booking.business.timezone,
  };

  if (owner?.email) {
    sendNewBookingAlert({
      ...alertData,
      recipientName: owner.name || "Dueño",
      recipientEmail: owner.email,
    }).catch(console.error);
  }

  if (booking.staff.email && booking.staffId !== owner?.id) {
    sendNewBookingAlert({
      ...alertData,
      recipientName: booking.staff.name || "Profesional",
      recipientEmail: booking.staff.email,
    }).catch(console.error);
  }
}

export async function createBooking(input: CreateBookingInput, attempt = 0): Promise<ReturnType<typeof _createBooking>> {
  try {
    return await _createBooking(input);
  } catch (error) {
    if (isSerializationError(error) && attempt < MAX_RETRIES) {
      return createBooking(input, attempt + 1);
    }
    throw error;
  }
}

async function _createBooking(input: CreateBookingInput) {
  const startNormalized = normalizeTime(input.startTime);
  const service = await prisma.service.findFirst({
    where: { id: input.serviceId, isActive: true },
    include: { business: true },
  });
  if (!service) throw new Error("Servicio no encontrado");
  if (service.business.status !== "ACTIVE") throw new Error("Este negocio no está aceptando reservas.");

  const start = localDateTimeToUtc(input.date, startNormalized, service.business.timezone);
  const end = new Date(start.getTime() + service.durationMinutes * 60000);
  const endNormalized = normalizeTime(
    `${Math.floor((service.durationMinutes + Number(startNormalized.slice(0, 2)) * 60 + Number(startNormalized.slice(3, 5))) / 60)
      .toString()
      .padStart(2, "0")}:${((service.durationMinutes + Number(startNormalized.slice(3, 5))) % 60)
      .toString()
      .padStart(2, "0")}`
  );
  const dayOfWeek = new Date(`${input.date}T12:00:00Z`).getUTCDay();

  const booking = await prisma.$transaction(
    async (tx) => {
      await checkFreePlanLimit(tx, { id: service.businessId, plan: service.business.plan, timezone: service.business.timezone });

      const candidateStaff = await findCandidateStaff(tx, {
        businessId: service.businessId,
        date: input.date,
        startTime: startNormalized,
        endTime: endNormalized,
        durationMinutes: service.durationMinutes,
        dayOfWeek,
        preferredStaffUserId: input.preferredStaffUserId,
      });

      if (candidateStaff.length === 0) throw new Error("No hay profesionales disponibles para ese horario.");

      let selectedStaff: (typeof candidateStaff)[number] | null = null;
      for (const staff of candidateStaff) {
        const hasConflict = await staffHasConflict(tx, {
          businessId: service.businessId,
          staffUserId: staff.userId,
          start,
          end,
          bufferBeforeMinutes: service.bufferBeforeMinutes,
          bufferAfterMinutes: service.bufferAfterMinutes,
        });
        if (!hasConflict) {
          selectedStaff = staff;
          break;
        }
      }

      if (!selectedStaff) throw new Error("El horario ya no está disponible.");

      return tx.booking.create({
        data: {
          businessId: service.businessId,
          ...(input.clientId ? { clientId: input.clientId } : {}),
          staffId: selectedStaff.userId,
          serviceId: service.id,
          startTime: start,
          endTime: end,
          status: "CONFIRMED",
          guestName: input.guestName ?? null,
          guestPhone: input.guestPhone ?? null,
          guestEmail: input.guestEmail ?? null,
          serviceNameSnapshot: service.name,
          serviceDurationMinutesSnapshot: service.durationMinutes,
          servicePriceCentsSnapshot: service.priceCents,
          serviceCurrencySnapshot: service.currency,
          businessTimezone: service.business.timezone,
        },
        include: publicBookingInclude,
      });
    },
    { isolationLevel: "Serializable" }
  );

  await sendCreateNotifications(booking, input, input.date, startNormalized);
  return booking;
}

export async function rescheduleBooking(args: {
  bookingId: string;
  actor: Actor;
  newDate: string;
  newStartTime: string;
}) {
  return prisma.$transaction(
    async (tx) => {
      const existing = await tx.booking.findUnique({
        where: { id: args.bookingId },
        include: {
          client: { select: { id: true, name: true, email: true } },
          staff: { select: { id: true, name: true } },
          business: { select: { id: true, name: true, cancelRescheduleHours: true, timezone: true } },
          service: true,
        },
      });
      if (!existing) throw new Error("Reserva no encontrada");

      const isClient = existing.clientId === args.actor.userId;
      const isBusiness =
        (args.actor.role === "BUSINESS_OWNER" || args.actor.role === "STAFF") &&
        existing.businessId === args.actor.businessId;
      if (!isClient && !isBusiness) throw new Error("No tenés permiso para modificar esta reserva");

      const minHours = existing.business.cancelRescheduleHours ?? 2;
      const startTime = normalizeTime(args.newStartTime);
      const newStart = localDateTimeToUtc(args.newDate, startTime, existing.business.timezone);
      if ((newStart.getTime() - Date.now()) / 3600000 < minHours && isClient && !isBusiness) {
        throw new Error(`El nuevo turno debe ser con al menos ${minHours} hora${minHours !== 1 ? "s" : ""} de anticipación.`);
      }

      const duration = existing.serviceDurationMinutesSnapshot ?? existing.service.durationMinutes;
      const newEnd = new Date(newStart.getTime() + duration * 60000);
      const hasConflict = await staffHasConflict(tx, {
        businessId: existing.businessId,
        staffUserId: existing.staffId,
        start: newStart,
        end: newEnd,
        bufferBeforeMinutes: existing.service.bufferBeforeMinutes,
        bufferAfterMinutes: existing.service.bufferAfterMinutes,
        excludeBookingId: existing.id,
      });
      if (hasConflict) throw new Error("El horario elegido ya no está disponible. Por favor elegí otro.");

      const { start: dayStart, end: dayEnd } = businessDateToUtcRange(args.newDate, existing.business.timezone);
      const dayOfWeek = new Date(`${args.newDate}T12:00:00Z`).getUTCDay();
      const endMinutes = Number(startTime.slice(0, 2)) * 60 + Number(startTime.slice(3, 5)) + duration;
      const endNormalized = `${Math.floor(endMinutes / 60).toString().padStart(2, "0")}:${(endMinutes % 60)
        .toString()
        .padStart(2, "0")}`;
      const staffAvailability = await tx.businessStaff.findFirst({
        where: {
          businessId: existing.businessId,
          userId: existing.staffId,
          availabilities: {
            some: {
              isActive: true,
              OR: [
                { isRecurring: true, dayOfWeek, startTime: { lte: startTime }, endTime: { gte: endNormalized } },
                {
                  isRecurring: false,
                  date: { gte: dayStart, lt: dayEnd },
                  startTime: { lte: startTime },
                  endTime: { gte: endNormalized },
                },
              ],
            },
          },
        },
        include: {
          availabilities: { where: { isActive: true } },
        },
      });
      const hasAlignedAvailability = staffAvailability?.availabilities.some((availability) => {
        const matchesRecurring =
          availability.isRecurring && availability.dayOfWeek !== null && availability.dayOfWeek === dayOfWeek;
        const matchesSpecific = !availability.isRecurring && availability.date && utcDateOnlyString(availability.date) === args.newDate;

        return (
          (matchesRecurring || matchesSpecific) &&
          availability.startTime <= startTime &&
          availability.endTime >= endNormalized &&
          isStartAlignedToServiceDuration(startTime, availability.startTime, duration)
        );
      });
      if (!hasAlignedAvailability) throw new Error("El profesional no tiene disponibilidad para ese horario.");

      const updated = await tx.booking.update({
        where: { id: existing.id },
        data: { startTime: newStart, endTime: newEnd, status: "PENDING" },
        include: {
          client: { select: { id: true, name: true, email: true } },
          staff: { select: { id: true, name: true } },
          business: { select: { id: true, name: true, timezone: true } },
          service: { select: { name: true, durationMinutes: true, priceCents: true, currency: true } },
        },
      });

      const recipientEmail = updated.guestEmail ?? updated.client?.email;
      if (recipientEmail) {
        await sendBookingRescheduled({
          clientName: updated.guestName ?? updated.client?.name ?? "Cliente",
          clientEmail: recipientEmail,
          serviceName: updated.serviceNameSnapshot ?? updated.service.name,
          startTime: newStart,
          endTime: newEnd,
          oldStartTime: existing.startTime,
          professionalName: updated.staff.name || "Profesional",
          businessName: updated.business.name,
          timeZone: updated.businessTimezone || updated.business.timezone,
        });
        await tx.notification.create({
          data: {
            businessId: updated.businessId,
            userId: updated.clientId,
            bookingId: updated.id,
            channel: "EMAIL",
            type: "BOOKING_RESCHEDULED",
            to: recipientEmail,
            subject: "Turno reprogramado",
            message: `Tu turno de ${updated.serviceNameSnapshot ?? updated.service.name} fue reprogramado.`,
            sentAt: new Date(),
          },
        });
      }
      return updated;
    },
    { isolationLevel: "Serializable" }
  );
}

export async function updateBookingStatus(args: { bookingId: string; actor: Actor; status?: BookingStatus; notes?: string }) {
  const existing = await prisma.booking.findUnique({
    where: { id: args.bookingId },
    include: {
      client: { select: { id: true, name: true, email: true, phone: true } },
      staff: { select: { id: true, name: true } },
      business: { select: { id: true, name: true, cancelRescheduleHours: true, timezone: true } },
      service: { select: { name: true, durationMinutes: true, priceCents: true, currency: true } },
    },
  });
  if (!existing) throw new Error("Reserva no encontrada");

  const isClient = existing.clientId === args.actor.userId;
  const isBusiness =
    (args.actor.role === "BUSINESS_OWNER" || args.actor.role === "STAFF") && existing.businessId === args.actor.businessId;
  if (!isClient && !isBusiness) throw new Error("No tenés permiso para modificar esta reserva");

  if (isClient && !isBusiness) {
    if (args.status !== "CANCELLED") throw new Error("Solo podés cancelar tus reservas.");
    const minHours = existing.business.cancelRescheduleHours ?? 2;
    const hoursUntil = (existing.startTime.getTime() - Date.now()) / 3600000;
    if (hoursUntil < minHours) {
      throw new Error(`Solo podés cancelar con al menos ${minHours} hora${minHours !== 1 ? "s" : ""} de anticipación.`);
    }
  }

  const updated = await prisma.booking.update({
    where: { id: args.bookingId },
    data: {
      ...(args.status ? { status: args.status } : {}),
      ...(args.notes !== undefined ? { notes: args.notes } : {}),
    },
    include: {
      client: { select: { id: true, name: true, email: true } },
      staff: { select: { id: true, name: true } },
      business: { select: { id: true, name: true, timezone: true } },
      service: { select: { name: true, durationMinutes: true, priceCents: true, currency: true } },
    },
  });

  const clientEmail = existing.guestEmail ?? existing.client?.email;
  const clientName = existing.guestName ?? existing.client?.name ?? "Cliente";
  const serviceName = existing.serviceNameSnapshot ?? existing.service.name;
  const servicePrice = existing.servicePriceCentsSnapshot ?? existing.service.priceCents;
  const serviceCurrency = existing.serviceCurrencySnapshot ?? existing.service.currency;

  if (clientEmail && args.status === "CONFIRMED" && existing.status === "PENDING") {
    await sendBookingApproved({
      clientName,
      clientEmail,
      serviceName,
      startTime: existing.startTime,
      endTime: existing.endTime,
      professionalName: existing.staff.name || "Profesional",
      businessName: existing.business.name,
      timeZone: existing.businessTimezone || existing.business.timezone,
      price: priceLabel(servicePrice, serviceCurrency),
    });
  }

  if (clientEmail && args.status === "REJECTED") {
    await sendBookingRejected({
      clientName,
      clientEmail,
      serviceName,
      startTime: existing.startTime,
      endTime: existing.endTime,
      professionalName: existing.staff.name || "Profesional",
      businessName: existing.business.name,
      timeZone: existing.businessTimezone || existing.business.timezone,
    });
  }

  if (clientEmail && args.status === "CANCELLED") {
    await sendBookingCancellation({
      clientName,
      clientEmail,
      serviceName,
      startTime: existing.startTime,
      endTime: existing.endTime,
      professionalName: existing.staff.name || "Profesional",
      businessName: existing.business.name,
      timeZone: existing.businessTimezone || existing.business.timezone,
    });
  }

  // WhatsApp cancellation notification
  if (args.status === "CANCELLED") {
    const cancelPhone = existing.guestPhone ?? existing.client?.phone ?? null;
    if (cancelPhone) {
      const tz = existing.businessTimezone || existing.business.timezone;
      const cancelDate = existing.startTime.toLocaleDateString("es-AR", {
        weekday: "long",
        day: "numeric",
        month: "long",
        timeZone: tz,
      });
      const cancelTime = existing.startTime.toLocaleTimeString("es-AR", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: tz,
      });
      sendBookingCancellationWhatsApp({
        phone: cancelPhone,
        clientName,
        businessName: existing.business.name,
        serviceName,
        date: cancelDate,
        time: cancelTime,
      }).catch(console.error);
    }
  }

  if (clientEmail && args.status) {
    await prisma.notification.create({
      data: {
        businessId: existing.businessId,
        userId: existing.clientId ?? null,
        bookingId: existing.id,
        channel: "EMAIL",
        type: args.status === "CONFIRMED" ? "BOOKING_CONFIRMATION" : "BOOKING_CANCELLATION",
        to: clientEmail,
        subject: args.status === "CONFIRMED" ? "Turno confirmado" : "Actualización de reserva",
        message: `Tu turno de ${serviceName} fue actualizado a ${args.status}.`,
        sentAt: new Date(),
      },
    });
  }

  return updated;
}

