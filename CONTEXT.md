# CONTEXT.md

> Arquitectura y decisiones estructurales de OBJECT (equivale a ARCHITECTURE.md).

## Propósito
Configurador 3D de producto, neutral respecto a marca y categoría. La primera demo es una zapatilla de caña alta personalizable por piezas.

## Stack
| Pieza | Elección |
|---|---|
| Framework | React 19.3 + Vite 8.4 |
| Lenguaje | TypeScript 7 (strict, `noUncheckedIndexedAccess`) |
| Estilos | Tailwind CSS 4.3 (`@tailwindcss/vite`, tokens en `@theme`) |
| 3D | three 0.187, @react-three/fiber 9.8, @react-three/drei 10.7 |
| Animación | motion 15 |
| Estado | zustand 5.1 |
| Validación | zod 4.6 |
| Compresión URL | fflate 0.8 |
| Lint | oxlint (react, typescript, jsx-a11y) |
| Testing | Vitest 5 (unitarias, entorno node) + Playwright 1.66 (e2e, escritorio y móvil) |
| Modelo 3D | Blender 5.3 (`E:\Blender`) por línea de comandos + @gltf-transform/cli |
| Hosting | Vercel (pendiente) |
| Gestor | pnpm 11 |

## Arquitectura
```
products/<id>/definition.ts  →  domain/product (tipos)        datos declarativos del producto
domain/configuration          →  esquema zod versionado, defaults, normalización de datos externos
store/configurator            →  Zustand: configuración, selección, historial (deshacer/rehacer)
scene/ (Fase 3)               →  Canvas R3F; cada pieza se suscribe solo a su estado (usePartState)
features/ (Fases 2–7)         →  panel, editor contextual, resumen, comparar, compartir, exportar, cotizar
services/ (Fases 6–7)         →  StorageAdapter (IndexedDB → Supabase), QuoteService (demo → backend)
i18n/                         →  diccionarios ES/EN tipados; idioma persistido en localStorage
```

Principios:
- **Producto como datos.** Las piezas se mapean a nombres de malla del GLB; añadir una categoría es añadir una definición.
- **Datos externos nunca confiables.** Todo lo que llega de URL o almacenamiento pasa por `normalizeConfiguration`: esquema → producto → valores permitidos; lo desconocido se descarta con aviso y lo que falta toma su valor por defecto.
- **Esquema versionado.** `schemaVersion` literal; subirla exige una migración explícita.
- **Renderizado granular.** La escena no se suscribe a toda la configuración, solo a cada pieza.
- **Historial acotado** a 50 pasos; restablecer y cargar son pasos deshacibles.

## Estructura de carpetas
```text
src/
  app/            shell, conmutador de idioma
  domain/         product (tipos), configuration (esquema, normalización)
  products/       una carpeta por producto
  store/          stores Zustand
  i18n/           diccionarios y estado de idioma
  styles/         Tailwind y tokens
scripts/blender/  preparación del modelo (bpy)
e2e/              pruebas Playwright
public/models/    GLB optimizados
```

## Variables de entorno
Ninguna en esta fase. Supabase y el servicio de cotización se documentarán aquí al integrarse.

## Decisiones técnicas
| Decisión | Motivo | Contexto |
|---|---|---|
| Store vanilla (`createStore`) + hook | Testeable sin React; una instancia por producto | Fase 1 |
| Pieza = lista de mallas + materiales permitidos | No ofrecer opciones que el modelo no representa | Fase 1 |
| Color separado de material | El material define PBR; el color tiñe. Permite paleta + color libre por pieza | Fase 1 |
| Solo materiales/colores/texturas + accesorios | Sin variantes geométricas en v1 | Decisión del usuario, Fase 0 |
| Texturas de color del modelo descartables | Son casi planas (desviación ~0,02); el detalle está en los mapas de normales | Spike Fase 1 |

## Requisitos no funcionales
Ver `PROJECT_BRIEF.md`. Objetivo de peso del GLB < 3 MB; WebGL 2; `prefers-reduced-motion` respetado.
