import * as z from 'zod/mini'

/**
 * zod en su versión ligera (`zod/mini`: funciones en vez de métodos, así el
 * bundle solo lleva lo que se usa) y sin compilar con `new Function`: la CSP
 * prohíbe eval y los esquemas son pequeños. Todo el dominio importa `z` desde
 * aquí para que la opción rija antes de crear cualquier esquema.
 */
z.config({ jitless: true })

export { z }
