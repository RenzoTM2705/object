import { z } from '@/domain/zod'

/** Versión actual del esquema. Cambiarla exige añadir una migración. */
export const CONFIGURATION_SCHEMA_VERSION = 1

export const HEX_COLOR = /^#[0-9a-f]{6}$/

const idSchema = z
  .string()
  .min(1)
  .max(48)
  .regex(/^[a-z0-9-]+$/, 'identificador inválido')

export const partStateSchema = z.object({
  materialId: idSchema,
  color: z.string().toLowerCase().regex(HEX_COLOR, 'color inválido'),
})

export const configurationSchema = z.object({
  schemaVersion: z.literal(CONFIGURATION_SCHEMA_VERSION),
  productId: idSchema,
  name: z.string().trim().max(60).optional(),
  parts: z.record(idSchema, partStateSchema),
  accessories: z.record(idSchema, z.boolean()),
})

export type Configuration = z.infer<typeof configurationSchema>
