import { z } from '@/domain/zod'
import { idSchema, partStateSchema } from '@/domain/configuration/schema'
import type { Configuration } from '@/domain/configuration/schema'
import type { ProductDefinition } from '@/domain/product/types'

/**
 * Bloque `extras.object` de la escena de un GLB exportado por OBJECT.
 * `configuration` se valida después contra el producto (normalizeConfiguration).
 */
export const MODEL_FILE_FORMAT = 1

/** Lo que un modelo importado necesita para reconstruirse; materiales y paleta salen del catálogo. */
export type ModelFileProduct = Pick<ProductDefinition, 'id' | 'name' | 'label' | 'groups' | 'parts' | 'accessories' | 'views'>

export interface ModelFileExtras {
  readonly formato: typeof MODEL_FILE_FORMAT
  readonly configuration: Configuration
  readonly product?: ModelFileProduct
}

const text = (max: number) => z.string().check(z.trim(), z.minLength(1), z.maxLength(max))
const localized = z.object({ es: text(80), en: text(80) })
const meshName = z.string().check(z.minLength(1), z.maxLength(120))
const finite = z.number().check(z.refine(Number.isFinite))

export const modelFileProductSchema = z.object({
  id: idSchema,
  name: text(60),
  label: localized,
  groups: z.array(z.object({ id: idSchema, label: localized })).check(z.minLength(1), z.maxLength(20)),
  parts: z
    .array(
      z.object({
        id: idSchema,
        label: localized,
        description: z.object({ es: z.string().check(z.maxLength(120)), en: z.string().check(z.maxLength(120)) }),
        groupId: idSchema,
        meshNames: z.array(meshName).check(z.minLength(1), z.maxLength(32)),
        materialIds: z.array(idSchema).check(z.minLength(1), z.maxLength(32)),
        allowCustomColor: z.boolean(),
        defaults: partStateSchema,
      }),
    )
    .check(z.minLength(1), z.maxLength(64)),
  accessories: z
    .array(
      z.object({
        id: idSchema,
        label: localized,
        description: z.object({ es: z.string().check(z.maxLength(120)), en: z.string().check(z.maxLength(120)) }),
        meshNames: z.array(meshName).check(z.maxLength(32)),
        partIds: z.array(idSchema).check(z.maxLength(32)),
        enabledByDefault: z.boolean(),
      }),
    )
    .check(z.maxLength(16)),
  views: z
    .array(z.object({ id: idSchema, label: localized, direction: z.tuple([finite, finite, finite]) }))
    .check(z.minLength(1), z.maxLength(8)),
})

export const modelFileExtrasSchema = z.object({
  formato: z.literal(MODEL_FILE_FORMAT),
  configuration: z.unknown(),
  product: z.optional(modelFileProductSchema),
})

export type ParsedModelFileExtras = z.infer<typeof modelFileExtrasSchema>

/** Valida `extras` de la escena; null si el archivo no es de OBJECT o no es válido. */
export function parseModelFileExtras(extras: unknown): ParsedModelFileExtras | null {
  if (typeof extras !== 'object' || extras === null || !('object' in extras)) return null
  const parsed = modelFileExtrasSchema.safeParse((extras as { object: unknown }).object)
  return parsed.success ? parsed.data : null
}
