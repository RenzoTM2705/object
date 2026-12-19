# QA_REPORT.md

> Fase 8. Auditoría hecha por el mismo agente que desarrolla (no independiente): herramientas automáticas, revisión manual y mediciones reproducibles.

## Funcionalidad auditada

Toda la aplicación (configurador, visor, guardado, enlaces, exportación y cotización) en escritorio, móvil y tableta vertical y horizontal.

## Requisitos evaluados

| ID | Requisito | Estado |
|---|---|---|
| RNF accesibilidad | WCAG 2.2 AA | Verificado con axe (sin infracciones en 6 estados × 4 dispositivos) y revisión de teclado |
| RNF responsive | Móvil, tableta y escritorio sin desbordes | Verificado de 320 px a 1280 px |
| RNF rendimiento | Interfaz rápida; 3D sin bloquear la carga | Verificado con mediciones en 4G lenta y CPU ×4 |
| RNF seguridad | Sin secretos; entradas validadas; CSP | Verificado |

## Pruebas ejecutadas

| Comando / verificación | Resultado | Notas |
|---|---|---|
| `pnpm lint` / `pnpm typecheck` | OK | |
| `pnpm test` | 51/51 | |
| `pnpm test:e2e` | 88/88 en dos pasadas | 4 proyectos: escritorio, móvil, tableta, tableta horizontal |
| axe-core (WCAG 2.2 A/AA) | 0 infracciones | `e2e/accesibilidad.spec.ts` |
| Recorrido con Tab | Orden lógico, foco visible en todo | El visor 3D ahora es enfocable |
| `pnpm audit --prod` | Sin vulnerabilidades | 4 moderadas en dependencias de desarrollo (ver hallazgos) |
| Búsqueda de secretos en el historial | Nada | |
| Carga en 4G lenta (1,6 Mbps, 150 ms, CPU ×4) | Zapatilla visible 11,3 s → 8,2 s; interfaz 1,5 s | Medición antes/después en el mismo equipo |
| Comparación de render antes/después | ≤ 0,1 % de píxeles distintos | Modelo simplificado y relieves a 256 px |

## Hallazgos

| Severidad | Hallazgo | Archivo / ubicación | Estado |
|---|---|---|---|
| MEDIO | Botones de idioma: el texto visible («es») no estaba en el nombre accesible («Español») | `src/app/LocaleSwitch.tsx` | Corregido |
| MEDIO | El visor 3D no se podía girar ni acercar con teclado | `src/features/configurator/Stage.tsx` | Corregido: flechas y +/− |
| MEDIO | Interruptores sin foco visible (casilla oculta) | `src/features/configurator/SwitchTrack.tsx` | Corregido |
| MEDIO | 24 px de desplazamiento horizontal a 320 px | `src/features/configurator/TopBar.tsx` | Corregido |
| MEDIO | zod usaba `new Function`, incompatible con una CSP sin eval | `src/domain/zod.ts` | Corregido (`jitless`) |
| MEDIO | El modelo y los relieves esperaban al fragmento del visor (cascada) | `src/app/preloadViewerAssets.ts` | Corregido |
| BAJO | Relieves a 512 px (686 KB) y modelo de 722 KB | `public/` | Corregido: 125 KB y 464 KB |
| BAJO | Cargadores HDR/EXR/Draco sin uso en el visor | `StudioEnvironment.tsx`, `ShoeModel.tsx` | Corregido |
| BAJO | Ayuda del visor con «clic» y «rueda» en pantallas táctiles | `Stage.tsx` | Corregido |
| BAJO | 4 vulnerabilidades moderadas (minimatch, glob) en @gltf-transform/cli | Dependencia de desarrollo | Aceptado: solo se usa en local con archivos propios |
| BAJO | Tras llegar el modelo hay ~1,6 s de compilación de shaders con CPU ×4 | Visor | Aceptado: medido con gráficos por software (SwiftShader); no representativo de GPU real |

## Estado de aprobación

APROBADO CON OBSERVACIONES (pendiente de aprobación del usuario).

## Correcciones pendientes

- [ ] Fase 9: replicar `security-headers.ts` en el hosting y comprobar que comprime el `.glb` — Developer.

## Firma

- Fecha: 2026-12-18
- Auditado por: Developer (autoauditoría) — Claude Opus 5.5
