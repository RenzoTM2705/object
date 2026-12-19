import { z } from '@/domain/zod'

/**
 * Solicitud de cotización de demostración. Se valida en el cliente y no se
 * guarda ni se envía a ningún sitio (v1 no tiene backend).
 */
export type QuoteErrorCode =
  | 'nombre-requerido'
  | 'nombre-largo'
  | 'correo-invalido'
  | 'empresa-requerida'
  | 'empresa-larga'
  | 'cantidad-invalida'
  | 'comentario-largo'

export const QUOTE_LIMITS = { name: 80, company: 80, comment: 500, quantity: 10_000 } as const

const quantitySchema = z.pipe(
  z.pipe(z.string().check(z.trim(), z.regex(/^\d{1,5}$/, 'cantidad-invalida')), z.transform(Number)),
  z.number().check(z.gte(1, 'cantidad-invalida'), z.lte(QUOTE_LIMITS.quantity, 'cantidad-invalida')),
)

const quoteSchema = z
  .object({
    name: z.string().check(z.trim(), z.minLength(2, 'nombre-requerido'), z.maxLength(QUOTE_LIMITS.name, 'nombre-largo')),
    email: z.pipe(z.string().check(z.trim(), z.maxLength(254, 'correo-invalido')), z.email('correo-invalido')),
    kind: z.enum(['particular', 'empresa']),
    company: z.string().check(z.trim(), z.maxLength(QUOTE_LIMITS.company, 'empresa-larga')),
    quantity: quantitySchema,
    comment: z.string().check(z.trim(), z.maxLength(QUOTE_LIMITS.comment, 'comentario-largo')),
  })
  .check(
    z.refine((value) => value.kind !== 'empresa' || value.company.length >= 2, {
      message: 'empresa-requerida',
      path: ['company'],
    }),
  )

export type QuoteRequest = z.output<typeof quoteSchema>
export type QuoteField = Extract<keyof QuoteRequest, string>
export type QuoteInput = Record<QuoteField, string>

export type QuoteResult =
  | { ok: true; quote: QuoteRequest }
  | { ok: false; errors: Partial<Record<QuoteField, QuoteErrorCode>> }

const CODES = new Set<string>([
  'nombre-requerido',
  'nombre-largo',
  'correo-invalido',
  'empresa-requerida',
  'empresa-larga',
  'cantidad-invalida',
  'comentario-largo',
])

export function validateQuote(input: QuoteInput): QuoteResult {
  const parsed = quoteSchema.safeParse(input)
  if (parsed.success) {
    const quote = parsed.data
    return { ok: true, quote: quote.kind === 'particular' ? { ...quote, company: '' } : quote }
  }
  const errors: Partial<Record<QuoteField, QuoteErrorCode>> = {}
  for (const issue of parsed.error.issues) {
    const field = issue.path[0] as QuoteField | undefined
    if (!field || errors[field]) continue
    // Mensajes propios de zod (tipo, enumerado…) se agrupan en el código del campo.
    errors[field] = CODES.has(issue.message)
      ? (issue.message as QuoteErrorCode)
      : field === 'email'
        ? 'correo-invalido'
        : field === 'name'
          ? 'nombre-requerido'
          : 'cantidad-invalida'
  }
  return { ok: false, errors }
}
