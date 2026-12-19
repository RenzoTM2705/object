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
domain/configuration          →  esquema zod versionado, defaults, normalización de datos externos, enlaces (share.ts), resumen (summary.ts)
domain/zod.ts                 →  zod/mini configurado sin eval (único punto de importación)
features/export               →  composición de los PNG y diálogo «Exportar diseño» (resumen, imágenes y GLB)
storage/                      →  repositorio de diseños: IndexedDB o memoria
app/persistence               →  arranque desde enlace o borrador y sincronización de la URL
store/configurator            →  Zustand: configuración, selección, historial (deshacer/rehacer)
store/designs, store/notice    →  Zustand: diseños guardados (validados al leer) y avisos
store/view                    →  Zustand: órdenes de cámara, encuadre automático, comparación con el original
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
scripts/blender/  preparación del modelo y accesorios (bpy)
scripts/texturas/ relieves procedurales de material
e2e/              pruebas Playwright
public/models/    GLB optimizados
public/textures/  relieves de material (WebP)
```

## Pipeline del modelo 3D
```bash
E:\Blender\blender.exe -b --factory-startup --python scripts/blender/preparar_zapatilla.py -- <fuente.glb> <tmp>/zapatilla-alta.glb
E:\Blender\blender.exe -b --factory-startup --python scripts/blender/anadir_accesorios.py -- <tmp>/zapatilla-alta.glb <tmp>/zapatilla-acc.glb
pnpm exec gltf-transform optimize <tmp>/zapatilla-acc.glb <tmp>/opt.glb \
  --texture-compress webp --texture-size 1024 --compress meshopt \
  --join false --palette false --instance false --flatten false --simplify false
# Fase 8: mitad de vértices con error ≤ 0,05 % y bordes fijos (sin grietas entre piezas),
# y oclusión a 512 px (es de baja frecuencia). 722 KB → 464 KB, 0,1 % de píxeles distintos.
pnpm exec gltf-transform simplify <tmp>/opt.glb <tmp>/simp.glb --ratio 0.5 --error 0.0005 --lock-border true
pnpm exec gltf-transform resize <tmp>/simp.glb <tmp>/res.glb --width 512 --height 512 --pattern oclusion
pnpm exec gltf-transform meshopt <tmp>/res.glb public/models/zapatilla-alta.glb
```
`anadir_accesorios.py` modela los cabos del cordón, los herretes y la placa del talón (sin UV: el relieve es triplanar).

Relieves de material (mapas de normales propios; se calculan a 512 px y se guardan a 256 px WebP, 125 KB los seis):
```bash
E:\Blender\blender.exe -b --factory-startup --python scripts/texturas/generar_relieves.py -- <ruta absoluta>/public/textures/relieves
```
La fuente (Meshy, 9,5 MB) no se versiona. `definition.test.ts` comprueba que las mallas del GLB y la definición coinciden.

## Variables de entorno
| Variable | Uso |
|---|---|
| `VITE_SUPABASE_URL` | URL del proyecto de Supabase. Sin ella, no hay cuentas. |
| `VITE_SUPABASE_ANON_KEY` | Clave pública (anon). Segura en el navegador: la protegen las políticas RLS. |

Solo en pruebas (`.env.e2e.local`, generado por `scripts/supabase-env.mjs`): `E2E_SUPABASE_SERVICE_KEY` y `E2E_MAILPIT_URL` del Supabase local. Nunca llevan prefijo `VITE_`, así que no entran en el bundle.

## Decisiones técnicas
| Decisión | Motivo | Contexto |
|---|---|---|
| Store vanilla (`createStore`) + hook | Testeable sin React; una instancia por producto | Fase 1 |
| Pieza = lista de mallas + materiales permitidos | No ofrecer opciones que el modelo no representa | Fase 1 |
| Color separado de material | El material define PBR; el color tiñe. Permite paleta + color libre por pieza | Fase 1 |
| Solo materiales/colores/texturas + accesorios | Sin variantes geométricas en v1 | Decisión del usuario, Fase 0 |
| Modelo: una malla por pieza, sin textura de color | Selección por raycast trivial y color libre por pieza; elimina grafismos de la referencia | Fase 1 |
| Materiales del GLB compartidos | gltf-transform deduplica; la escena creará un material por pieza en tiempo de ejecución | Fase 1 |
| GLB optimizado con meshopt + WebP, sin simplificar | Simplificar por malla abre costuras entre piezas | Fase 1 |
| Dirección de arte: Patronaje + Muestrario | Elegida por el usuario entre 3 maquetas; detalle en `docs/UX.md` | Fase 2 |
| Fuentes autoalojadas con @fontsource-variable | Sin peticiones a terceros ni cookies; licencia OFL | Fase 2 |
| Combinación por defecto propia (hueso, grafito, tiza, tinta) | Se aleja del colorway de la referencia | Fase 2 |
| Visor 3D en fragmento diferido (`lazy`) | La interfaz se pinta sin esperar a three.js (fragmento principal ~100 KB gzip) | Fase 3 |
| `frameloop="demand"` y materiales actualizados fuera de React | Sin coste en reposo; cambiar un color no re-renderiza componentes | Fase 3 |
| Iluminación con `Lightformer` locales | Sin descargar HDRI de terceros | Fase 3 |
| Cota publicada por un canal propio (`anchorBus`) | Se actualiza por fotograma sin estado de React | Fase 3 |
| Relieve de material triplanar en el shader (`onBeforeCompile`) | Las UV del modelo son un atlas con islas de escala desigual; la proyección en coordenadas de mundo da una escala real y uniforme, y un solo programa sirve a todas las piezas | Fase 4 |
| Relieves generados con un script propio | Sin licencias de terceros y ligeros (125 KB en total desde la Fase 8) | Decisión del usuario, Fase 4 |
| Accesorio = mallas que se ocultan + piezas propias editables | Sin cambiar el esquema: la configuración ya guardaba accesorios como booleanos; una pieza de accesorio oculto no se puede seleccionar | Fase 4 |
| Store de vista aparte (`store/view`) | Cámara, comparación y encuadre no son configuración: no entran en el historial ni en el enlace compartido | Fase 5 |
| Comparación en el mismo visor | Sin duplicar escena ni coste de render; decisión del usuario | Fase 5 |
| Transiciones de material por fotograma hacia un objetivo | Sin librería de animación en el visor; se detiene sola (`frameloop="demand"`) | Fase 5 |
| Enlace con solo las diferencias respecto al original, deflate + base64url | Enlaces cortos; se valida con zod y `normalizeConfiguration`; límites de 2 KB de enlace y 8 KB descomprimido contra enlaces manipulados | Fase 6 |
| IndexedDB sin dependencias tras una interfaz (`storage/designs`) | Se prueba con la implementación en memoria; sin IndexedDB, los diseños duran la sesión | Fase 6 |
| URL y borrador sincronizados con `replaceState` (300 ms) | El enlace de la barra siempre sirve para compartir y no ensucia el historial | Fase 6 |
| Exportación con canvas 2D sobre una captura del lienzo WebGL a tamaño fijo | Sin dependencias; el visor registra la captura en `captureBus` y la interfaz no importa three.js | Fase 7 |
| ~~Cotización solo en el cliente~~ Retirada (2026-12-19): OBJECT es una muestra del modelo; «Cotizar» pasa a «Exportar» | v1 no tiene backend; el formulario no deja datos personales en ningún sitio | Fase 7 |
| Galería en `/galeria` (misma app, otra entrada) y modelo activo en IndexedDB (`object-sesion`) | Abrir en pestaña nueva comparte sesión y diseños sin servidor; recargar no pierde el modelo propio | Fase 13 |
| CSP estricta sin eval (`security-headers.ts`), aplicada en `vite preview` | Las e2e corren con ella; zod en modo `jitless`; meshopt necesita `'wasm-unsafe-eval'` | Fase 8 |
| `zod/mini` en lugar de zod clásico | Mismo paquete; −13 KB comprimidos en la carga inicial | Fase 8 |
| Entorno de luz propio (`StudioEnvironment`) y `GLTFLoader` de three con meshopt | Render idéntico sin los cargadores HDR/EXR/gainmap/Draco de drei | Fase 8 |
| Precarga del modelo y relieves desde JS tras el primer pintado | Elimina la cascada sin competir con la interfaz (desde el HTML la retrasaba 1,5 s) | Fase 8 |
| Presupuestos de peso en e2e | Interfaz < 110 KB, visor < 290 KB, modelo < 500 KB, relieves < 160 KB; cada recurso una sola vez | Fase 8 |
| Despliegue en Vercel con `vercel.json` (cabeceras, caché, HSTS) y 404 propia bilingüe | Las cabeceras se comprueban contra `security-headers.ts` en `config.test.ts` | Fase 9 |
| Atribución del modelo visible en la app (`Credits`) | Exigida por la licencia CC BY 4.0 de Meshy | Fase 9 |
| Exportación GLB con `GLTFExporter`: una malla con nombre por pieza visible, `MeshPhysicalMaterial` limpio (sheen y clearcoat por extensión KHR), atributos Float32 y texturas PNG | Que se abra sin extensiones obligatorias en Blender y otros programas; el relieve triplanar no cabe en glTF y no se exporta | Fase 10 |
| Configuración en `extras.object` de la escena (`formato: 1`, validado con zod en `src/domain/model-file/extras.ts`) | Reabrir el diseño en OBJECT sin servidor; un modelo importado viaja también con su definición (sin materiales: salen del catálogo) | Fase 10 |
| Producto intercambiable en `configuratorStore` (`loadProduct`) y coordinación en `src/store/activeModel.ts` | Abrir modelos propios sin recargar; al volver a la demo se recupera su diseño | Fase 10 |
| Modelos propios: GLB ≤ 25 MB, sin Draco ni KTX2, una pieza por malla, escalados a ≤ 0,29 × 0,15 m y apoyados en el suelo | Reutilizar cámara, sombra y relieve de la demo sin decodificadores nuevos | Fase 10 |
| Modelos propios guardados en IndexedDB con su `Blob`; sin enlace compartible | No hay servidor donde alojar el archivo; compartir se hace descargando el GLB | Fase 10 |
| Editar un modelo importado (`applyModelEdits` en `src/domain/product/editModel.ts`, `renameImport` y `replaceProduct`) solo cambia nombres y grupos, nunca ids ni mallas | El diseño, el historial y la pieza seleccionada siguen siendo válidos; no hace falta migrar nada | Fase 11 |
| Nombres de pieza obligatorios y distintos (sin distinguir mayúsculas), también al preparar el modelo | Evita piezas indistinguibles en el panel y en Blender | Fase 11 |
| Cuentas con Supabase Auth (correo y contraseña, confirmación por correo, flujo implícito) | Un solo servicio para login, base de datos y archivos; plan gratuito | Fase 12 |
| `public.designs` y `public.shares` con RLS por `auth.uid()`; anónimos sin acceso a las tablas | Cada usuario solo ve y toca lo suyo; probado con pgTAP (`supabase/tests`) | Fase 12 |
| Lectura pública de lo compartido solo mediante `get_shared_design` y `is_shared_model` (security definer) | El visitante ve el diseño compartido y su archivo, nunca el dueño ni lo no compartido | Fase 12 |
| Bucket privado `modelos`, ruta `{usuario}/{diseño}.glb` comprobada también por CHECK en `designs` | Nadie escribe en la carpeta de otro; un diseño no puede apuntar a un archivo ajeno | Fase 12 |
| Límite de 50 diseños por usuario con un trigger | El mismo tope que en el navegador, aplicado en el servidor | Fase 12 |
| supabase-js (≈56 KB gz) y los diálogos de cuenta se cargan a demanda | Solo con sesión guardada, enlace del correo, `?s=` o al abrir «Cuenta»; la interfaz sigue bajo 110 KB | Fase 12 |
| «Mis diseños» cambia de repositorio con la sesión (`useRepository`); el archivo de un modelo en la nube se descarga al abrirlo | El resto de la app no distingue navegador y cuenta | Fase 12 |

## Requisitos no funcionales
Ver `PROJECT_BRIEF.md`. Objetivo de peso del GLB < 3 MB; WebGL 2; `prefers-reduced-motion` respetado.
