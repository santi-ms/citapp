import { z } from 'zod';

const timeRegex = /^([0-1][0-9]|2[0-3]):[0-5][0-9]$/;

export const createAvailabilitySchema = z.object({
  businessId: z.string().cuid('ID de negocio inválido'),
  staffId: z.string().cuid('ID de staff inválido'), // BusinessStaff.id
  dayOfWeek: z.number().min(0).max(6).nullable().optional(),
  date: z.string().nullable().optional(),
  startTime: z.string().regex(timeRegex, 'Formato de hora inválido (HH:mm)'),
  endTime: z.string().regex(timeRegex, 'Formato de hora inválido (HH:mm)'),
  isRecurring: z.boolean().default(true),
  isActive: z.boolean().default(true),
}).refine(
  (data) => (data.dayOfWeek !== null && data.dayOfWeek !== undefined) || data.date,
  { message: 'Debe especificar un día de la semana o una fecha específica' }
).refine(
  (data) => {
    if (data.startTime && data.endTime) {
      const [sh, sm] = data.startTime.split(':').map(Number);
      const [eh, em] = data.endTime.split(':').map(Number);
      return eh * 60 + em > sh * 60 + sm;
    }
    return true;
  },
  { message: 'La hora de fin debe ser posterior a la hora de inicio' }
);

export const updateAvailabilitySchema = z.object({
  staffId: z.string().cuid().optional(),
  dayOfWeek: z.number().min(0).max(6).nullable().optional(),
  date: z.string().nullable().optional(),
  startTime: z.string().regex(timeRegex, 'Formato de hora inválido (HH:mm)').optional(),
  endTime: z.string().regex(timeRegex, 'Formato de hora inválido (HH:mm)').optional(),
  isRecurring: z.boolean().optional(),
  isActive: z.boolean().optional(),
}).refine(
  (data) => {
    if (data.startTime && data.endTime) {
      const [sh, sm] = data.startTime.split(':').map(Number);
      const [eh, em] = data.endTime.split(':').map(Number);
      return eh * 60 + em > sh * 60 + sm;
    }
    return true;
  },
  { message: 'La hora de fin debe ser posterior a la hora de inicio' }
);

export type CreateAvailabilityInput = z.infer<typeof createAvailabilitySchema>;
export type UpdateAvailabilityInput = z.infer<typeof updateAvailabilitySchema>;
