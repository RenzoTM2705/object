# OBJECT

**Demo: https://object-3d.vercel.app**

Configurador 3D de producto. La primera demostración es **Zancada**, una zapatilla que se personaliza pieza a pieza: material, color y accesorios, con el resultado en tiempo real.

![Configurador de OBJECT con los paneles laterales en ante lacre](docs/captura.jpg)

## Qué se puede hacer

- **Elegir piezas** desde la lista o con un clic sobre la zapatilla (14 piezas en 4 grupos).
- **Cambiar material y color**: cada pieza admite solo sus materiales (ante, malla técnica, cuero liso, lona, goma, cordón, metal…), con relieve y acabado propios, y colores de la paleta o libres.
- **Activar accesorios**: cabos con herretes y placa en el talón, con piezas editables propias.
- **Mirarla de cerca**: cámara libre, seis vistas fijas, encuadre automático de la pieza elegida y comparación con el diseño original.
- **Galería del perfil** (`/galeria`, en otra pestaña): Zancada y todos tus diseños guardados, para abrirlos o eliminarlos. El modelo con el que trabajas se mantiene al recargar.
- **Deshacer, rehacer y restablecer.**
- **Guardar y compartir**: el enlace de la barra de direcciones siempre reproduce el diseño; «Mis diseños» los guarda en el navegador.
- **Descargar imágenes** en tres formatos: cuadrada (1080×1080), horizontal (1920×1080) y ficha técnica (1240×1754).
- **Descargar el modelo 3D (GLB)**: cada pieza es un objeto con su material, listo para Blender o cualquier visor; el archivo se puede volver a abrir en OBJECT para seguir editándolo.
- **Importar un modelo propio (GLB)**: cada malla pasa a ser una pieza editable; antes de abrirlo se nombran, se agrupan y se elige cuáles editar. Se guarda en «Mis diseños» de este navegador.
- **Editar un modelo propio**: renombrar el modelo y sus piezas, o reagruparlas, después de importarlo.
- **Cuenta con correo y contraseña** (Supabase): «Mis diseños» se guarda en la nube y se ve desde cualquier dispositivo, los diseños del navegador se pueden subir a la cuenta y los modelos propios se comparten por enlace (quien lo abre no necesita cuenta). Sin Supabase configurado, todo funciona como antes, sin cuentas.
- Interfaz en **español e inglés**, para escritorio, tableta y móvil, y manejable con teclado (también el visor 3D).

## Stack

React 19, TypeScript, Vite, Tailwind CSS 4, three.js con React Three Fiber y drei, Zustand y zod. Pruebas con Vitest, Playwright y axe-core. Gestor de paquetes: pnpm.

## Requisitos

- Node.js 22 o superior
- pnpm 11

## Uso

```bash
pnpm install
pnpm run dev          # desarrollo en http://localhost:5173
pnpm run build        # compilación de producción en dist/
pnpm run preview      # sirve dist/ con las cabeceras de seguridad de producción
```

## Calidad

```bash
pnpm run lint         # oxlint
pnpm run typecheck    # TypeScript
pnpm test             # pruebas unitarias (Vitest)
pnpm run test:e2e     # pruebas e2e: escritorio, móvil y tableta (Playwright, con axe-core)
pnpm run test:db      # seguridad de la base de datos (pgTAP: RLS, Storage, límites); reinicia la base local
```

Las pruebas de cuentas y de base de datos usan un Supabase local (necesita Docker en marcha):

```bash
pnpm run supabase:start   # Postgres, Auth, Storage y una bandeja de correo de prueba (Mailpit, puerto 54324)
pnpm run supabase:stop
```

`pnpm run test:e2e` escribe `.env.e2e.local` (no versionado) con los datos del Supabase local y sirve dos compilaciones: con cuentas en :4173 y sin cuentas en :4174. Ningún correo sale del equipo.

Las pruebas e2e compilan la app y la sirven con la misma política de seguridad de contenido (CSP) que producción. Incluyen auditoría de accesibilidad WCAG 2.2 AA, comprobaciones de seguridad y presupuestos de peso.

## Estructura

```
src/domain/       reglas del configurador: configuración, enlaces, resumen
src/products/     definición declarativa de cada producto (piezas, materiales, paleta, vistas)
src/store/        estado con Zustand (configuración con historial, vista, diseños, avisos)
src/features/     interfaz: configurador, visor 3D, diseños guardados, exportación
src/storage/      repositorio de diseños (IndexedDB o memoria)
public/           modelo GLB optimizado y relieves de material
scripts/          preparación del modelo en Blender y generación de relieves
e2e/              pruebas Playwright
```

La arquitectura y las decisiones técnicas están en [CONTEXT.md](CONTEXT.md); el diseño de la interfaz, en [docs/UX.md](docs/UX.md).

## Despliegue

Publicado en Vercel con [vercel.json](vercel.json): compilación con pnpm, cabeceras de seguridad (CSP, HSTS, nosniff…) y caché permanente para los archivos con hash. Una prueba unitaria comprueba que esas cabeceras coinciden con las de [security-headers.ts](security-headers.ts), que son las que usan las pruebas e2e.

La web publicada usa el proyecto de Supabase `object-db`. Sin variables de entorno la app funciona sin cuentas. Para activarlas en otro despliegue hacen falta `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (ver [.env.example](.env.example)), aplicar las migraciones de [supabase/migrations](supabase/migrations) y poner el origen de Supabase en `PRODUCTION_SUPABASE_ORIGIN` de [security-headers.ts](security-headers.ts) y en la CSP de [vercel.json](vercel.json).

Para probar un despliegue con las mismas pruebas e2e:

```bash
E2E_URL=https://object-3d.vercel.app pnpm run test:e2e
```

## Documentación

[PROJECT_BRIEF.md](PROJECT_BRIEF.md) · [CONTEXT.md](CONTEXT.md) · [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md) · [docs/UX.md](docs/UX.md) · [docs/LICENCIAS.md](docs/LICENCIAS.md) · [AGENTS.md](AGENTS.md)

## Créditos

- Modelo 3D base generado con [Meshy AI](https://www.meshy.ai) (licencia [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.es)), segmentado por piezas y adaptado para OBJECT, sin la textura de color original.
- Tipografías Schibsted Grotesk y Newsreader (SIL Open Font License 1.1), alojadas en la propia app.
- Relieves de material y accesorios del modelo: creación propia.

Detalle en [docs/LICENCIAS.md](docs/LICENCIAS.md).
