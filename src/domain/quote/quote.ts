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

const quoteSchema = z
  .object({
    name: z.string().trim().min(2, 'nombre-requerido').max(QUOTE_LIMITS.name, 'nombre-largo'),
    email: z.string().trim().max(254, 'correo-invalido').pipe(z.email('correo-invalido')),
    kind: z.enum(['particular', 'empresa']),
    company: z.string().trim().max(QUOTE_LIMITS.company, 'empresa-larga'),
    quantity: z
      .string()
      .trim()
      .regex(/^\d{1,5}$/, 'cantidad-invalida')
      .transform(Number)
      .pipe(z.number().int().min(1, 'cantidad-invalida').max(QUOTE_LIMITS.quantity, 'cantidad-invalida')),
    comment: z.string().trim().max(QUOTE_LIMITS.comment, 'comentario-largo'),
  })
  .superRefine((value, ctx) => {
    if (value.kind === 'empresa' && value.company.length < 2) {
      ctx.addIssue({ code: 'custom', path: ['company'], message: 'empresa-requerida' })
    }
  })

export type QuoteRequest = z.output<typeof quoteSchema>
export type QuoteField = keyof QuoteRequest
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
