import { BookingStatus, Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { rescheduleBooking, updateBookingStatus } from "@/lib/bookingActions";
import {
  addDaysToDateString,
  businessDateRangeToUtc,
  getBusinessMonthRange,
  utcToBusinessDateString,
} from "@/lib/timezone";

export type AssistantActor = {
  userId: string;
  role?: string;
  businessId: string;
  timezone: string;
};

type ToolResult = {
  ok: boolean;
  summary: string;
  data?: unknown;
};

const statusSchema = z.enum(["PENDING", "CONFIRMED", "CANCELLED", "REJECTED"]);
const timeSchema = z.string().regex(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/);

const toolSchemas = {
  list_bookings: z.object({
    dateFrom: z.string().optional(),
    dateTo: z.string().optional(),
    status: statusSchema.optional(),
    limit: z.number().min(1).max(100).default(20).optional(),
  }),
  update_booking_status: z.object({
    bookingId: z.string().min(1),
    status: statusSchema,
  }),
  update_booking_notes: z.object({
    bookingId: z.string().min(1),
    notes: z.string().max(1000),
  }),
  reschedule_booking: z.object({
    bookingId: z.string().min(1),
    newDate: z.string(),
    newStartTime: timeSchema,
  }),
  list_services: z.object({
    includeInactive: z.boolean().default(true).optional(),
  }),
  update_service: z.object({
    serviceId: z.string().min(1),
    name: z.string().min(1).max(100).optional(),
    description: z.string().max(500).nullable().optional(),
    durationMinutes: z.number().min(5).max(480).optional(),
    priceCents: z.number().min(0).optional(),
    isActive: z.boolean().optional(),
  }),
  search_clients: z.object({
    query: z.string().min(1),
    limit: z.number().min(1).max(50).default(10).optional(),
  }),
  list_availability: z.object({
    staffUserId: z.string().optional(),
  }),
  create_availability: z.object({
    staffUserId: z.string().optional(),
    dayOfWeek: z.number().min(0).max(6).nullable().optional(),
    date: z.string().nullable().optional(),
    startTime: timeSchema,
    endTime: timeSchema,
    isRecurring: z.boolean().default(true).optional(),
    isActive: z.boolean().default(true).optional(),
  }),
  update_availability: z.object({
    availabilityId: z.string().min(1),
    dayOfWeek: z.number().min(0).max(6).nullable().optional(),
    date: z.string().nullable().optional(),
    startTime: timeSchema.optional(),
    endTime: timeSchema.optional(),
    isRecurring: z.boolean().optional(),
    isActive: z.boolean().optional(),
  }),
  get_metrics: z.object({
    from: z.string().optional(),
    to: z.string().optional(),
  }),
};

export type AssistantToolName = keyof typeof toolSchemas;

export const sensitiveAssistantTools = new Set<AssistantToolName>([
  "reschedule_booking",
  "create_availability",
  "update_availability",
]);

export function requiresAssistantConfirmation(name: AssistantToolName, rawArgs: unknown) {
  if (sensitiveAssistantTools.has(name)) return true;

  if (name === "update_booking_status") {
    const args = toolSchemas.update_booking_status.parse(rawArgs ?? {});
    return args.status === "CANCELLED" || args.status === "REJECTED";
  }

  if (name === "update_service") {
    const args = toolSchemas.update_service.parse(rawArgs ?? {});
    return args.isActive === false;
  }

  return false;
}

export const assistantToolDefinitions = [
  {
    type: "function",
    function: {
      name: "list_bookings",
      description: "Lista reservas del negocio por rango de fechas y estado.",
      parameters: {
        type: "object",
        properties: {
          dateFrom: { type: "string", description: "Fecha local YYYY-MM-DD. Si falta, usa hoy." },
          dateTo: { type: "string", description: "Fecha local YYYY-MM-DD. Si falta, usa dateFrom." },
          status: { type: "string", enum: ["PENDING", "CONFIRMED", "CANCELLED", "REJECTED"] },
          limit: { type: "number" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "update_booking_status",
      description: "Cambia el estado de una reserva del negocio.",
      parameters: {
        type: "object",
        properties: {
          bookingId: { type: "string" },
          status: { type: "string", enum: ["PENDING", "CONFIRMED", "CANCELLED", "REJECTED"] },
        },
        required: ["bookingId", "status"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "update_booking_notes",
      description: "Agrega o reemplaza notas internas de una reserva.",
      parameters: {
        type: "object",
        properties: { bookingId: { type: "string" }, notes: { type: "string" } },
        required: ["bookingId", "notes"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "reschedule_booking",
      description: "Reprograma una reserva usando la validacion real de disponibilidad.",
      parameters: {
        type: "object",
        properties: {
          bookingId: { type: "string" },
          newDate: { type: "string", description: "YYYY-MM-DD" },
          newStartTime: { type: "string", description: "HH:mm" },
        },
        required: ["bookingId", "newDate", "newStartTime"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "list_services",
      description: "Lista servicios del negocio.",
      parameters: {
        type: "object",
        properties: { includeInactive: { type: "boolean" } },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "update_service",
      description: "Edita un servicio, incluyendo pausar o reactivar.",
      parameters: {
        type: "object",
        properties: {
          serviceId: { type: "string" },
          name: { type: "string" },
          description: { type: ["string", "null"] },
          durationMinutes: { type: "number" },
          priceCents: { type: "number" },
          isActive: { type: "boolean" },
        },
        required: ["serviceId"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "search_clients",
      description: "Busca clientes o invitados por nombre, email o telefono.",
      parameters: {
        type: "object",
        properties: { query: { type: "string" }, limit: { type: "number" } },
        required: ["query"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "list_availability",
      description: "Lista disponibilidad configurada por profesional.",
      parameters: {
        type: "object",
        properties: { staffUserId: { type: "string" } },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_availability",
      description: "Crea disponibilidad recurrente o puntual para un profesional.",
      parameters: {
        type: "object",
        properties: {
          staffUserId: { type: "string" },
          dayOfWeek: { type: ["number", "null"] },
          date: { type: ["string", "null"] },
          startTime: { type: "string" },
          endTime: { type: "string" },
          isRecurring: { type: "boolean" },
          isActive: { type: "boolean" },
        },
        required: ["startTime", "endTime"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "update_availability",
      description: "Edita una disponibilidad existente.",
      parameters: {
        type: "object",
        properties: {
          availabilityId: { type: "string" },
          dayOfWeek: { type: ["number", "null"] },
          date: { type: ["string", "null"] },
          startTime: { type: "string" },
          endTime: { type: "string" },
          isRecurring: { type: "boolean" },
          isActive: { type: "boolean" },
        },
        required: ["availabilityId"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_metrics",
      description: "Obtiene metricas operativas del negocio.",
      parameters: {
        type: "object",
        properties: {
          from: { type: "string", description: "YYYY-MM-DD" },
          to: { type: "string", description: "YYYY-MM-DD" },
        },
      },
    },
  },
] as const;

function formatBooking(booking: {
  id: string;
  startTime: Date;
  endTime: Date;
  status: BookingStatus;
  guestName: string | null;
  guestEmail: string | null;
  guestPhone: string | null;
  client: { name: string | null; email: string | null } | null;
  staff: { name: string | null } | null;
  service: { name: string; durationMinutes: number; priceCents: number; currency: string };
}) {
  return {
    id: booking.id,
    cliente: booking.guestName ?? booking.client?.name ?? booking.client?.email ?? "Sin nombre",
    contacto: booking.guestEmail ?? booking.client?.email ?? booking.guestPhone ?? null,
    servicio: booking.service.name,
    profesional: booking.staff?.name ?? "Sin nombre",
    estado: booking.status,
    inicio: booking.startTime.toISOString(),
    fin: booking.endTime.toISOString(),
    duracionMinutos: booking.service.durationMinutes,
  };
}

async function assertBookingInBusiness(bookingId: string, businessId: string) {
  const booking = await prisma.booking.findUnique({ where: { id: bookingId }, select: { businessId: true } });
  if (!booking || booking.businessId !== businessId) throw new Error("Reserva no encontrada en este negocio.");
}

async function resolveStaffMembership(actor: AssistantActor, staffUserId?: string) {
  const userId = staffUserId ?? actor.userId;
  const membership = await prisma.businessStaff.findUnique({
    where: { businessId_userId: { businessId: actor.businessId, userId } },
  });
  if (!membership) throw new Error("Profesional no encontrado en este negocio.");
  return membership;
}

export async function executeAssistantTool(
  name: AssistantToolName,
  rawArgs: unknown,
  actor: AssistantActor
): Promise<ToolResult> {
  const args = toolSchemas[name].parse(rawArgs ?? {});

  switch (name) {
    case "list_bookings": {
      const typed = args as z.infer<typeof toolSchemas.list_bookings>;
      const today = utcToBusinessDateString(new Date(), actor.timezone);
      const dateFrom = typed.dateFrom ?? today;
      const dateTo = typed.dateTo ?? dateFrom;
      const range = businessDateRangeToUtc(dateFrom, dateTo, actor.timezone);
      const where: Prisma.BookingWhereInput = {
        businessId: actor.businessId,
        startTime: { gte: range.start, lt: range.end },
        ...(typed.status ? { status: typed.status } : {}),
      };
      const bookings = await prisma.booking.findMany({
        where,
        take: typed.limit ?? 20,
        orderBy: { startTime: "asc" },
        include: {
          client: { select: { name: true, email: true } },
          staff: { select: { name: true } },
          service: { select: { name: true, durationMinutes: true, priceCents: true, currency: true } },
        },
      });
      return {
        ok: true,
        summary: `Encontré ${bookings.length} turno(s) entre ${dateFrom} y ${dateTo}.`,
        data: bookings.map(formatBooking),
      };
    }

    case "update_booking_status": {
      const typed = args as z.infer<typeof toolSchemas.update_booking_status>;
      await assertBookingInBusiness(typed.bookingId, actor.businessId);
      const booking = await updateBookingStatus({
        bookingId: typed.bookingId,
        actor,
        status: typed.status,
      });
      return { ok: true, summary: `Reserva actualizada a ${typed.status}.`, data: formatBooking(booking) };
    }

    case "update_booking_notes": {
      const typed = args as z.infer<typeof toolSchemas.update_booking_notes>;
      await assertBookingInBusiness(typed.bookingId, actor.businessId);
      const booking = await updateBookingStatus({
        bookingId: typed.bookingId,
        actor,
        notes: typed.notes,
      });
      return { ok: true, summary: "Notas de la reserva actualizadas.", data: formatBooking(booking) };
    }

    case "reschedule_booking": {
      const typed = args as z.infer<typeof toolSchemas.reschedule_booking>;
      await assertBookingInBusiness(typed.bookingId, actor.businessId);
      const booking = await rescheduleBooking({
        bookingId: typed.bookingId,
        actor,
        newDate: typed.newDate,
        newStartTime: typed.newStartTime,
      });
      return { ok: true, summary: "Reserva reprogramada correctamente.", data: formatBooking(booking) };
    }

    case "list_services": {
      const typed = args as z.infer<typeof toolSchemas.list_services>;
      const services = await prisma.service.findMany({
        where: { businessId: actor.businessId, ...(typed.includeInactive ? {} : { isActive: true }) },
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          description: true,
          durationMinutes: true,
          priceCents: true,
          currency: true,
          isActive: true,
        },
      });
      return { ok: true, summary: `Encontré ${services.length} servicio(s).`, data: services };
    }

    case "update_service": {
      const typed = args as z.infer<typeof toolSchemas.update_service>;
      const existing = await prisma.service.findUnique({ where: { id: typed.serviceId }, select: { businessId: true } });
      if (!existing || existing.businessId !== actor.businessId) throw new Error("Servicio no encontrado en este negocio.");
      const service = await prisma.service.update({
        where: { id: typed.serviceId },
        data: {
          ...(typed.name !== undefined ? { name: typed.name } : {}),
          ...(typed.description !== undefined ? { description: typed.description } : {}),
          ...(typed.durationMinutes !== undefined ? { durationMinutes: typed.durationMinutes } : {}),
          ...(typed.priceCents !== undefined ? { priceCents: typed.priceCents } : {}),
          ...(typed.isActive !== undefined ? { isActive: typed.isActive } : {}),
        },
        select: { id: true, name: true, durationMinutes: true, priceCents: true, currency: true, isActive: true },
      });
      return { ok: true, summary: `Servicio ${service.name} actualizado.`, data: service };
    }

    case "search_clients": {
      const typed = args as z.infer<typeof toolSchemas.search_clients>;
      const q = typed.query.toLowerCase();
      const bookings = await prisma.booking.findMany({
        where: { businessId: actor.businessId },
        take: 300,
        orderBy: { startTime: "desc" },
        include: { client: { select: { id: true, name: true, email: true, phone: true } } },
      });
      const map = new Map<string, { name: string; email: string | null; phone: string | null; bookings: number }>();
      for (const booking of bookings) {
        const name = booking.guestName ?? booking.client?.name ?? booking.client?.email ?? "Sin nombre";
        const email = booking.guestEmail ?? booking.client?.email ?? null;
        const phone = booking.guestPhone ?? booking.client?.phone ?? null;
        const haystack = `${name} ${email ?? ""} ${phone ?? ""}`.toLowerCase();
        if (!haystack.includes(q)) continue;
        const key = email ?? phone ?? name;
        const current = map.get(key) ?? { name, email, phone, bookings: 0 };
        current.bookings += 1;
        map.set(key, current);
      }
      const clients = Array.from(map.values()).slice(0, typed.limit ?? 10);
      return { ok: true, summary: `Encontré ${clients.length} cliente(s).`, data: clients };
    }

    case "list_availability": {
      const typed = args as z.infer<typeof toolSchemas.list_availability>;
      const staffMembership = typed.staffUserId ? await resolveStaffMembership(actor, typed.staffUserId) : null;
      const availability = await prisma.availability.findMany({
        where: { businessId: actor.businessId, ...(staffMembership ? { staffId: staffMembership.id } : {}) },
        orderBy: [{ isRecurring: "desc" }, { dayOfWeek: "asc" }, { date: "asc" }, { startTime: "asc" }],
        include: { staffMember: { include: { user: { select: { id: true, name: true, email: true } } } } },
      });
      return { ok: true, summary: `Encontré ${availability.length} bloque(s) de disponibilidad.`, data: availability };
    }

    case "create_availability": {
      const typed = args as z.infer<typeof toolSchemas.create_availability>;
      const staff = await resolveStaffMembership(actor, typed.staffUserId);
      const availability = await prisma.availability.create({
        data: {
          businessId: actor.businessId,
          staffId: staff.id,
          dayOfWeek: typed.isRecurring === false ? null : typed.dayOfWeek ?? null,
          date: typed.isRecurring === false && typed.date ? typed.date : null,
          startTime: typed.startTime,
          endTime: typed.endTime,
          isRecurring: typed.isRecurring ?? true,
          isActive: typed.isActive ?? true,
        },
      });
      return { ok: true, summary: "Disponibilidad creada.", data: availability };
    }

    case "update_availability": {
      const typed = args as z.infer<typeof toolSchemas.update_availability>;
      const existing = await prisma.availability.findUnique({
        where: { id: typed.availabilityId },
        select: { businessId: true },
      });
      if (!existing || existing.businessId !== actor.businessId) throw new Error("Disponibilidad no encontrada en este negocio.");
      const availability = await prisma.availability.update({
        where: { id: typed.availabilityId },
        data: {
          ...(typed.dayOfWeek !== undefined ? { dayOfWeek: typed.dayOfWeek } : {}),
          ...(typed.date !== undefined ? { date: typed.date } : {}),
          ...(typed.startTime !== undefined ? { startTime: typed.startTime } : {}),
          ...(typed.endTime !== undefined ? { endTime: typed.endTime } : {}),
          ...(typed.isRecurring !== undefined ? { isRecurring: typed.isRecurring } : {}),
          ...(typed.isActive !== undefined ? { isActive: typed.isActive } : {}),
        },
      });
      return { ok: true, summary: "Disponibilidad actualizada.", data: availability };
    }

    case "get_metrics": {
      const typed = args as z.infer<typeof toolSchemas.get_metrics>;
      const today = utcToBusinessDateString(new Date(), actor.timezone);
      const weekStart = typed.from ?? today;
      const weekEnd = typed.to ?? addDaysToDateString(weekStart, 6);
      const todayRange = businessDateRangeToUtc(today, today, actor.timezone);
      const weekRange = businessDateRangeToUtc(weekStart, weekEnd, actor.timezone);
      const monthRange = getBusinessMonthRange(new Date(), actor.timezone);
      const [todayBookings, weekBookings, monthlyBookings, services] = await Promise.all([
        prisma.booking.findMany({ where: { businessId: actor.businessId, startTime: { gte: todayRange.start, lt: todayRange.end } } }),
        prisma.booking.findMany({
          where: { businessId: actor.businessId, startTime: { gte: weekRange.start, lt: weekRange.end } },
          include: { service: { select: { priceCents: true } } },
        }),
        prisma.booking.count({
          where: {
            businessId: actor.businessId,
            startTime: { gte: monthRange.start, lt: monthRange.end },
          },
        }),
        prisma.service.count({ where: { businessId: actor.businessId, isActive: true } }),
      ]);
      const confirmedWeek = weekBookings.filter((booking) => booking.status === "CONFIRMED");
      const revenueCents = confirmedWeek.reduce(
        (total, booking) => total + (booking.servicePriceCentsSnapshot ?? booking.service.priceCents),
        0
      );
      return {
        ok: true,
        summary: "Métricas calculadas.",
        data: {
          todayTotal: todayBookings.length,
          todayConfirmed: todayBookings.filter((booking) => booking.status === "CONFIRMED").length,
          weekConfirmed: confirmedWeek.length,
          weekRevenueCents: revenueCents,
          monthlyBookings: monthlyBookings,
          activeServices: services,
        },
      };
    }
  }
}
