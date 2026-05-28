import { z } from "zod";

const bufferSchema = z.number().min(0).max(240);

export const createServiceSchema = z.object({
  name: z.string().min(1, "El nombre es requerido").max(100),
  description: z.string().max(500).nullish(),
  durationMinutes: z.number().min(5, "La duracion minima es 5 minutos").max(480),
  priceCents: z.number().min(0, "El precio no puede ser negativo"),
  currency: z.string().default("ARS"),
  businessId: z.string().min(1, "ID de negocio invalido"),
  image: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
  bufferBeforeMinutes: bufferSchema.optional(),
  bufferAfterMinutes: bufferSchema.optional(),
});

export const updateServiceSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).nullable().optional(),
  durationMinutes: z.number().min(5).max(480).optional(),
  priceCents: z.number().min(0).optional(),
  currency: z.string().optional(),
  image: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
  bufferBeforeMinutes: bufferSchema.optional(),
  bufferAfterMinutes: bufferSchema.optional(),
});

export type CreateServiceInput = z.infer<typeof createServiceSchema>;
export type UpdateServiceInput = z.infer<typeof updateServiceSchema>;
