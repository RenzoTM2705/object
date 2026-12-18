# MEMORY.md

> Información estable de OBJECT. No es un diario.

## Decisiones cerradas
- Git en español (`principal`, `desarrollo`, prefijos y tipos de commit en español). Diverge de la plantilla de la bóveda, que usa Conventional Commits en inglés: el proyecto lo exige.
- Documentación según la bóveda: `CONTEXT.md` = arquitectura, `docs/IMPLEMENTATION_PLAN.md` = roadmap, `docs/UX.md` = sistema visual. Sin duplicar.
- Tipografía serif editorial + sans de interfaz: excepción aprobada a `docs/UX.md` (que pide una sola familia).
- Estética clara editorial; interfaz ES/EN con conmutador; nunca mezclar idiomas en pantalla.
- Personalización limitada a material, color, textura y accesorios. Sin cambios geométricos simulados.
- Modelo de Meshy elegido por el usuario; el Innerscene CC0 se descartó por calidad. Antes de un uso comercial: revisar la sección 3.2 de los Términos de Meshy o pasar a un plan de pago.
- Dependencias aprobadas además del stack: zod, fflate, @gltf-transform/cli (dev).

## Restricciones vigentes
- Cada fase requiere aprobación explícita antes de empezar; el silencio no autoriza.
- Sin push, merge a `principal`, release ni despliegue sin autorización.
- Recursos externos solo con licencia verificada y registrada.
- Funciones locales (guardado, cotización, perfil) se presentan como demostración.

## Preferencias de colaboración
- Respuestas en español; informe de 8 puntos al cerrar cada fase.
- Explicar limitaciones técnicas con alternativas y recomendación, sin ocultarlas.

## Estado actual
- Fase: 2 (dirección de arte e interfaz) completada a falta de aprobación. Fase 1 integrada en `desarrollo`.
- Modelo base: Meshy (CC BY 4.0), segmentado en 11 piezas. Atribución a Meshy obligatoria en la app y el README.
