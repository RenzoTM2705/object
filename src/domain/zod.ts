import { z } from 'zod'

/**
 * zod sin compilación con `new Function`: la CSP prohíbe eval y los
 * esquemas son pequeños, así que la validación interpretada basta.
 * Todo el dominio importa `z` desde aquí para que la opción rija antes
 * de crear cualquier esquema.
 */
z.config({ jitless: true })

export { z }
