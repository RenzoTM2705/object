# Plan de implementación (roadmap)

Cada fase se trabaja en su rama, se integra en `develop` con `--no-ff` y **requiere aprobación explícita** antes de empezar.

| Fase | Rama | Entregable | Estado |
|---|---|---|---|
| 0 Inspección y planificación | — | Plan y decisiones | Aprobada |
| 1 Fundamentos | `feat/base-proyecto` | Base funcional, arquitectura de estado, modelo segmentado | Aprobada e integrada |
| 2 Dirección de arte e interfaz | `feat/sistema-visual` | Sistema visual, panel, editor contextual, responsive | Aprobada e integrada |
| 3 Preparación e integración 3D | `feat/escena-3d` | GLB preparado y optimizado, escena R3F, luces, controles | Aprobada e integrada |
| 4 Motor de personalización | `feat/motor-personalizacion` | Selección, color, material, textura, accesorios, resaltado | Aprobada e integrada |
| 5 Experiencia avanzada | `feat/experiencia-avanzada` | Vistas, encuadre de pieza, comparación, transiciones | Aprobada e integrada |
| 6 Guardado y compartición | `feat/guardado-compartir` | IndexedDB, enlaces `?c=v1.<deflate+base64url>` | Aprobada e integrada |
| 7 Exportación y cotización | `feat/exportacion-cotizacion` | 3 formatos PNG, resumen, cotización demo | Aprobada e integrada |
| 8 Calidad y optimización | `fix/calidad`, `feat/optimizacion` | QA, accesibilidad, rendimiento | Aprobada e integrada |
| 9 Documentación y despliegue | `doc/despliegue` | README, Vercel (con autorización) | Hecha y publicada |
| 10 Exportar e importar GLB | `feat/exportar-glb`, `feat/reabrir-glb`, `feat/importar-modelo` | Exportar el diseño como GLB editable, reabrirlo, importar modelos propios | Aprobada y publicada |
| 11 Editar modelo importado | `feat/editar-modelo` | Renombrar el modelo y sus piezas, y reagruparlas, después de importarlo | Aprobada y publicada |
| 12 Cuentas (Supabase, correo y contraseña) | `feat/cuentas-base`, `feat/cuentas-acceso` | Login, «Mis diseños» en la nube, compartir modelos propios por enlace | Aprobada y publicada |
| 13 Perfil y galería | `feat/galeria-perfil`, `fix/titulo-pestana` | Galería `/galeria`, modelo que se mantiene al recargar; sin «Volver a Zancada», pin ni subida | Aprobada y publicada |

## Spike del modelo 3D (Fase 1)

Candidato: Innerscene "High-top sneaker" (CC0, ver `docs/LICENCIAS.md`). Archivo fuente fuera del repo: `E:\Proyectos\_modelos\innerscene\high-top-sneaker.glb`.

**Estructura — apta**
- Par de zapatillas, 7 mallas por pie, ~7.400 triángulos por pie, UVs en todas.
- Piezas: suela, banda vulcanizada (mediasuela), puntera, upper (lona + forro como materiales separados), lengüeta (lona + forro), cordones + ojales (materiales separados), plantilla.
- 11 texturas JPEG 2048 px (10,8 MB). Las de color son casi planas (desviación ~0,02): se pueden descartar y teñir por color; los mapas de normales aportan el tejido.

**Calidad visual — insuficiente para "premium"**
- Silueta en bloque, puntera facetada con picos sueltos en la punta, banda de goma arrugada, cordones gruesos y poligonales, cuello con bordes dentados.

**Faltan respecto al brief**
- Paneles laterales y talón (forman parte del upper; habría que cortar caras).
- Logotipo (no existe; se añadiría como calcomanía).

### Candidato 2: modelo aportado por el usuario

Archivo fuera del repo: `D:\Archivos\Fotos\zapatilla-ejemplo.glb` (9,5 MB, generado con pygltflib; sin licencia ni autor en los metadatos).

- **Calidad visual — buena:** zapatilla de running con silueta moderna, mediasuela esculpida, tirador trasero y textura de malla.
- **Estructura — no apta tal cual:** una sola malla y un solo material (~81.000 triángulos). Las 107 "islas" son trozos de UV, no piezas. Color, cordones, ojales y grafismos están horneados en un atlas de 2048 px. Patrón típico de modelo generado por IA o fotogrametría.
- **Implicación:** la personalización por piezas exige segmentarlo (asignar cada cara a una pieza en Blender) y sustituir el color horneado por luminancia × color elegido en el shader. Cordones y ojales están fundidos con el upper: su separación será aproximada.
- **Riesgos:** origen y licencia sin verificar; pseudo-texto en el talón y franjas laterales que conviene neutralizar para no evocar una marca real.

**Decisión:** el usuario eligió el candidato 2 (Meshy, CC BY 4.0) y su segmentación en Blender.

### Resultado de la segmentación

Script reproducible: `scripts/blender/preparar_zapatilla.py` (+ optimización con gltf-transform, ver `CONTEXT.md`).

- 11 piezas como mallas separadas: suela, mediasuela, empeine (`upper`), paneles laterales, puntera, talón, lengüeta, forro, plantilla, cordones y tirador.
- Fronteras: cortes planos (puntera, talón, laterales), isolínea suave entre mediasuela y upper, relieve para cordones y rayos para el interior.
- Textura de color eliminada (y con ella etiquetas, franjas y pseudo-texto). Se conservan el mapa de normales y una oclusión ambiental horneada.
- Resultado: `public/models/zapatilla-alta.glb`, 707 KB (original 9,5 MB), ~88.000 triángulos, carga en ~80 ms en local con meshopt + WebP.

**Limitaciones conocidas** (se revisan en la Fase 3):
- Frontera forro/lengüeta/cuello algo irregular en el borde superior.
- Cordones y ojales no se pueden separar entre sí: los ojales son parte del empeine.
- El mapa de normales conserva relieves leves de las franjas y del texto del talón.
- No hay logotipo: se añadirá como calcomanía en una fase posterior.

## Riesgos
1. Calidad del modelo base (ver arriba).
2. Peso de texturas: objetivo < 3 MB con WebP 1024 + meshopt.
3. Longitud de URL al compartir: solo ids y colores hex.
4. Rendimiento en equipos modestos: niveles de calidad (DPR, sombras, entorno).
5. Memoria WebGL en iOS al exportar en alta resolución.
6. Sin backend: guardado y cotización son demostrativos.
