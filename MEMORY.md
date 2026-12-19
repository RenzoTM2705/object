# MEMORY.md

> Información estable de OBJECT. No es un diario.

## Decisiones cerradas
- Git: ramas `main`, `develop` y `feat/`, `fix/`, `doc/` con nombre en español (cambio pedido por el usuario tras la Fase 5; las ramas antiguas se renombraron). Commits con tipos en español (`añadir:`, `corregir:`…), a diferencia de la plantilla, que usa Conventional Commits en inglés.
- Documentación según la bóveda: `CONTEXT.md` = arquitectura, `docs/IMPLEMENTATION_PLAN.md` = roadmap, `docs/UX.md` = sistema visual. Sin duplicar.
- Tipografía serif editorial + sans de interfaz: excepción aprobada a `docs/UX.md` (que pide una sola familia).
- Estética clara editorial; interfaz ES/EN con conmutador; nunca mezclar idiomas en pantalla.
- Personalización limitada a material, color, textura y accesorios. Sin cambios geométricos simulados.
- Modelo de Meshy elegido por el usuario; el Innerscene CC0 se descartó por calidad. Antes de un uso comercial: revisar la sección 3.2 de los Términos de Meshy o pasar a un plan de pago.
- Dependencias aprobadas además del stack: zod, fflate, @gltf-transform/cli (dev).

## Restricciones vigentes
- Cada fase requiere aprobación explícita antes de empezar; el silencio no autoriza.
- Sin push, merge a `main`, release ni despliegue sin autorización.
- Recursos externos solo con licencia verificada y registrada.
- Funciones locales (guardado, cotización, perfil) se presentan como demostración.

## Preferencias de colaboración
- Respuestas en español; informe de 8 puntos al cerrar cada fase.
- Explicar limitaciones técnicas con alternativas y recomendación, sin ocultarlas.

## Estado actual
- Fases 1 a 10 terminadas e integradas en `main` (v1 + archivos GLB).
- Todas las ramas de trabajo se suben a GitHub, no solo `main` y `develop`, para que se vea el proceso completo.
- Publicado: https://object-three.vercel.app (Vercel, proyecto `object`) · repositorio público https://github.com/RenzoTM2705/object (`main` y `develop`).
- Commits con el correo noreply de GitHub (configurado en este repositorio); el historial se reescribió antes del primer push.
- Modelo base: Meshy (CC BY 4.0), segmentado. Atribución visible en la app (`Credits`) y en el README.
- Pendiente fuera de v1: verificar los Términos de Meshy (3.2) antes de un uso comercial; licencia del código sin decidir (todos los derechos reservados).
