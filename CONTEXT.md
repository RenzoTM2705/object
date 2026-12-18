# CONTEXT.md

> Documento vivo de arquitectura y decisiones estructurales. Actualízalo cuando cambien el stack, los módulos, las integraciones o las decisiones de arquitectura; no por cada ajuste pequeño.

## Propósito
[Describe en 1–3 frases qué producto se construye, para quién y qué problema resuelve.]

## Alcance y usuarios
- Usuarios principales: [definir]
- Problema / necesidad: [definir]
- Funcionalidades incluidas: [definir]
- Fuera de alcance: [definir]

## Stack
- Framework y versión: [definir]
- Lenguaje: [definir]
- Estilos/UI: [definir]
- Routing: [definir]
- Formularios/validación: [definir]
- Backend/API: [definir o N/A]
- Base de datos: [definir o N/A]
- Hosting/deploy: [definir]
- Testing: [definir]
- Analítica: [definir o pendiente de consentimiento]

## Arquitectura
[Describe el flujo y las capas. Ejemplo: páginas/rutas → componentes → hooks/servicios → API.]
[Si hay base de datos, incluye el modelo de datos de alto nivel (entidades principales y relaciones) y el flujo de migraciones.]

## Agentes y herramientas

| Agente | Modelo | Permisos | Invocación |
|---|---|---|---|
| `architect` | Modelo de razonamiento avanzado | Lectura/planificación; edición bajo aprobación | Seleccionar en el entorno de agentes |
| `developer` | Modelo de ejecución económico (gratuito) | Edición y shell; operaciones destructivas requieren aprobación | Agente por defecto |
| `qa` | Modelo de razonamiento avanzado | Sin edición de código; solo `QA_REPORT.md` y checks permitidos | Seleccionar para auditar |
| `context-manager` | Modelo de ejecución económico (gratuito) | Solo documentación y `.agent-state/` | Bajo demanda |

La configuración concreta de agentes depende del entorno que uses; esta plantilla describe roles y permisos. El agente de ejecución por defecto es `developer`. El estado vivo está en `.agent-state/`. Las reglas completas y el protocolo de transferencia están en `AGENTS.md`.

## Estructura de carpetas
```text
src/
  app/          # configuración, providers y rutas
  pages/        # vistas/rutas
  components/   # componentes reutilizables
  features/     # funcionalidades agrupadas por dominio
  services/     # clientes API e integraciones
  hooks/        # hooks compartidos
  utils/        # funciones puras y helpers
  styles/       # estilos globales y tokens
  assets/       # recursos locales
```
Adapta este árbol al proyecto real; no crees carpetas vacías solo para cumplir una plantilla.

## Integraciones y variables de entorno
| Variable | Uso | Expuesta al cliente | Obligatoria |
|---|---|---:|---:|
| [VITE_PUBLIC_API_URL] | [URL pública de API] | Sí, no es secreto | [Sí/No] |

Documenta nombres y propósito, nunca valores secretos. Mantén `.env.example` actualizado.

## Decisiones técnicas
| Decisión | Motivo | Fecha / contexto |
|---|---|---|
| [Decisión] | [Razón] | [Contexto] |

## Requisitos no funcionales
- Responsive: móvil, tablet y escritorio.
- Accesibilidad: objetivo WCAG 2.2 AA cuando sea viable.
- Rendimiento: imágenes optimizadas, carga diferida cuando corresponda y evitar JS innecesario.
- Seguridad: validación server-side, mínimo privilegio y secretos fuera del cliente.
- SEO: metadatos por ruta cuando el sitio sea indexable.
- Observabilidad (si hay backend): logs útiles en producción, health check y alertas básicas; errores sin trazas sensibles.
