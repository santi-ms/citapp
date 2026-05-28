import { prisma } from "./prisma";
import {
  addDaysToDateString,
  businessDateRangeToUtc,
  getDayOfWeekForDateString,
  localDateTimeToUtc,
  normalizeBusinessTimezone,
  utcDateOnlyString,
} from "./timezone";

export type TimeSlot = {
  start: string;
  end: string;
  available: boolean;
};

export type DaySlots = {
  date: string;
  slots: TimeSlot[];
};

function parseTimeToMinutes(time: string): number {
  const [hour, minute] = time.split(":").map(Number);
  return (hour ?? 0) * 60 + (minute ?? 0);
}

function minutesToTime(minutes: number): string {
  const hour = Math.floor(minutes / 60);
  const minute = minutes % 60;
  return `${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}`;
}

function generateSlotsInBlock(
  startMin: number,
  endMin: number,
  slotDurationMinutes: number,
  stepMinutes: number
): { start: string; end: string }[] {
  const slots: { start: string; end: string }[] = [];
  for (let time = startMin; time + slotDurationMinutes <= endMin; time += stepMinutes) {
    slots.push({
      start: minutesToTime(time),
      end: minutesToTime(time + slotDurationMinutes),
    });
  }
  return slots;
}

export async function getAvailabilitySlots(
  businessId: string,
  serviceId: string,
  fromDate: string,
  toDate: string,
  staffUserId?: string | null
): Promise<DaySlots[]> {
  const service = await prisma.service.findFirst({
    where: { id: serviceId, businessId, isActive: true },
    include: { business: { select: { timezone: true } } },
  });
  if (!service) throw new Error("Servicio no encontrado");

  const timeZone = normalizeBusinessTimezone(service.business.timezone);
  const durationMin = service.durationMinutes;
  const stepMin = durationMin;
  const candidateBufferBefore = service.bufferBeforeMinutes ?? 0;
  const candidateBufferAfter = service.bufferAfterMinutes ?? 0;
  const { start: from, end: to } = businessDateRangeToUtc(fromDate, toDate, timeZone);

  let targetBusinessStaffId: string | null = null;
  if (staffUserId) {
    const staff = await prisma.businessStaff.findUnique({
      where: { businessId_userId: { businessId, userId: staffUserId } },
    });
    targetBusinessStaffId = staff?.id ?? null;
    if (!targetBusinessStaffId) return [];
  }

  const [availabilities, bookings] = await Promise.all([
    prisma.availability.findMany({
      where: {
        businessId,
        isActive: true,
        ...(targetBusinessStaffId ? { staffId: targetBusinessStaffId } : {}),
      },
      include: {
        staffMember: { select: { userId: true } },
      },
    }),
    prisma.booking.findMany({
      where: {
        businessId,
        status: { in: ["PENDING", "CONFIRMED"] },
        startTime: { lt: to },
        endTime: { gt: from },
        ...(staffUserId ? { staffId: staffUserId } : {}),
      },
      include: {
        service: {
          select: {
            bufferBeforeMinutes: true,
            bufferAfterMinutes: true,
          },
        },
      },
    }),
  ]);

  const staffAvailMap = new Map<string, typeof availabilities>();
  for (const availability of availabilities) {
    const staffUserIdForAvailability = availability.staffMember.userId;
    if (!staffAvailMap.has(staffUserIdForAvailability)) staffAvailMap.set(staffUserIdForAvailability, []);
    staffAvailMap.get(staffUserIdForAvailability)!.push(availability);
  }

  const days: DaySlots[] = [];
  let currentDate = fromDate;
  const now = new Date();

  while (currentDate <= toDate) {
    const dateStr = currentDate;
    const dayOfWeek = getDayOfWeekForDateString(dateStr);
    const staffDayBlocks = new Map<string, { startMin: number; endMin: number }[]>();

    for (const [staffId, staffAvailabilities] of staffAvailMap) {
      const blocks: { startMin: number; endMin: number }[] = [];
      for (const availability of staffAvailabilities) {
        if (availability.isRecurring && availability.dayOfWeek !== null && availability.dayOfWeek === dayOfWeek) {
          blocks.push({
            startMin: parseTimeToMinutes(availability.startTime),
            endMin: parseTimeToMinutes(availability.endTime),
          });
        }

        if (!availability.isRecurring && availability.date && utcDateOnlyString(availability.date) === dateStr) {
          blocks.push({
            startMin: parseTimeToMinutes(availability.startTime),
            endMin: parseTimeToMinutes(availability.endTime),
          });
        }
      }
      if (blocks.length > 0) staffDayBlocks.set(staffId, blocks);
    }

    const slotSet = new Set<string>();
    const allSlots: { start: string; end: string }[] = [];
    for (const blocks of staffDayBlocks.values()) {
      for (const block of blocks) {
        for (const slot of generateSlotsInBlock(block.startMin, block.endMin, durationMin, stepMin)) {
          const key = `${slot.start}-${slot.end}`;
          if (!slotSet.has(key)) {
            slotSet.add(key);
            allSlots.push(slot);
          }
        }
      }
    }
    allSlots.sort((a, b) => a.start.localeCompare(b.start));

    const slots: TimeSlot[] = allSlots.map((slot) => {
      const slotStart = localDateTimeToUtc(dateStr, slot.start, timeZone);
      const slotEnd = localDateTimeToUtc(dateStr, slot.end, timeZone);
      const candidateBlockedStart = new Date(slotStart.getTime() - candidateBufferBefore * 60000);
      const candidateBlockedEnd = new Date(slotEnd.getTime() + candidateBufferAfter * 60000);
      const slotStartMin = parseTimeToMinutes(slot.start);
      const slotEndMin = slotStartMin + durationMin;

      if (slotStart <= now) return { start: slot.start, end: slot.end, available: false };

      const hasConflictWithBooking = (booking: (typeof bookings)[number]) => {
        const existingBlockedStart = new Date(
          booking.startTime.getTime() - (booking.service?.bufferBeforeMinutes ?? 0) * 60000
        );
        const existingBlockedEnd = new Date(
          booking.endTime.getTime() + (booking.service?.bufferAfterMinutes ?? 0) * 60000
        );
        return candidateBlockedStart < existingBlockedEnd && candidateBlockedEnd > existingBlockedStart;
      };

      if (staffUserId) {
        const staffBookings = bookings.filter((booking) => booking.staffId === staffUserId);
        return { start: slot.start, end: slot.end, available: !staffBookings.some(hasConflictWithBooking) };
      }

      let hasAvailableStaff = false;
      for (const [availableStaffUserId, blocks] of staffDayBlocks) {
        const covers = blocks.some((block) => slotStartMin >= block.startMin && slotEndMin <= block.endMin);
        if (!covers) continue;

        const staffBookings = bookings.filter((booking) => booking.staffId === availableStaffUserId);
        if (!staffBookings.some(hasConflictWithBooking)) {
          hasAvailableStaff = true;
          break;
        }
      }

      return { start: slot.start, end: slot.end, available: hasAvailableStaff };
    });

    days.push({ date: dateStr, slots });
    currentDate = addDaysToDateString(currentDate, 1);
  }

  return days;
}
