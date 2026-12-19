# PROJECT_BRIEF.md

> Brief de OBJECT. Lo desconocido se marca `Por definir`; no se inventan datos.

## Resumen
- Nombre: OBJECT
- Tipo: app web (configurador 3D de producto), pieza de portafolio con base para producto comercial.
- Objetivo: permitir explorar un producto, personalizar sus componentes en tiempo real y generar una configuración guardable, compartible y apta para pedir cotización.
- Audiencia: consumidores y empresas.
- Problema que resuelve: visualizar con precisión un producto personalizado antes de solicitarlo.

## Alcance inicial
- Rutas: el configurador es la entrada directa (sin landing). Vistas de resumen y cotización dentro de la app.
- Imprescindible: zapatilla 3D, selección de piezas (modelo y panel), color/material/textura por pieza, accesorios, cámara libre + vistas fijas, modo inspección, comparar, deshacer/rehacer, restablecer, guardado local, enlace compartible, exportación en 3 formatos, resumen y solicitud de cotización demostrativa.
- Fuera de alcance (v1): compra, precios, autenticación real, backend, envío real de cotizaciones, variantes geométricas.
- CTA principal: exportar (imagen y modelo 3D). Secundario: compartir. La cotización se retiró el 2026-12-19: es una muestra del modelo.

## Contenido y marca
- Identidad propia de OBJECT (nombre del modelo demo y monograma: se proponen en Fase 2).
- Tono: exclusivo, preciso, creativo. Dirección: claro editorial.
- Tipografía: serif editorial + sans de interfaz (excepción documentada en `MEMORY.md`).
- Recursos externos: solo con licencia compatible, registrados en `docs/LICENCIAS.md`.
- Datos de contacto reales: no aplica.

## Requisitos funcionales
| ID | Requisito | Prioridad | Criterio de aceptación |
|---|---|---|---|
| RF-01 | Entrada directa al configurador | Must | La raíz muestra el producto 3D sin pantallas intermedias |
| RF-02 | Selección de piezas desde modelo y panel | Must | Clic/toque en la malla o en el panel selecciona la misma pieza |
| RF-03 | Color, material y textura por pieza | Must | Solo se ofrecen opciones válidas para cada pieza; se reflejan en tiempo real |
| RF-04 | Accesorios | Should | Se muestran/ocultan sin afectar al resto |
| RF-05 | Deshacer, rehacer, restablecer | Must | Cubierto por pruebas unitarias del store |
| RF-06 | Cámara libre y vistas lateral/frontal/trasera/superior/inferior | Must | Transición suave a cada vista |
| RF-07 | Modo inspección de materiales | Should | Acerca y reilumina sin bloquear la interacción |
| RF-08 | Comparar configuraciones | Should | Dos configuraciones visibles lado a lado |
| RF-09 | Guardado local | Must | Guardar y recuperar diseños tras recargar |
| RF-10 | Enlace compartible | Must | La URL recupera la configuración; datos inválidos se rechazan con aviso |
| RF-11 | Exportación en 3 formatos | Must | Se descargan PNG reales |
| RF-12 | ~~Cotización demostrativa~~ (retirada) | — | Formulario validado; la confirmación indica que es una demo |
| RF-13 | Interfaz ES/EN | Must | Conmutador; nunca se mezclan idiomas |

## Requisitos no funcionales
- Responsive: escritorio, tablet y móvil (selección por toque).
- Accesibilidad: objetivo WCAG 2.2 AA en controles de interfaz; alternativa por panel a la selección en 3D.
- SEO: mínimo (título, descripción, Open Graph); no es un sitio de contenido.
- Rendimiento: fluido en equipos modestos; GLB objetivo < 3 MB; niveles de calidad gráfica.
- Seguridad: validación de configuraciones importadas; sin secretos; sin prometer seguridad de backend.
- Navegadores: Chrome, Edge, Firefox y Safari actuales (WebGL 2).

## Integraciones
- Formulario: demostrativo (abstracción `QuoteService`), backend `Por definir`.
- Base de datos: futura Supabase (abstracción `StorageAdapter`).
- Analítica: no.
- Hosting: Vercel (despliegue solo con autorización).

## Preguntas abiertas
- [x] Modelo 3D: Meshy (CC BY 4.0), segmentado. Ver `docs/LICENCIAS.md`.
- [ ] Uso comercial: verificar Términos de Meshy (sección 3.2) o plan de pago.
