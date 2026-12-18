# MEMORY.md

> Conserva solo información estable que evite repetir contexto. No es un diario ni un changelog.

## Decisiones cerradas
- [Decisión aprobada] — [razón breve].

## Restricciones vigentes
- [Restricción de cliente, producto, datos o infraestructura].

## Errores resueltos relevantes
- [Síntoma] — [causa raíz] — [solución / prevención].

## Preferencias de colaboración
- Preferir cambios pequeños y explicaciones claras.
- Antes de decisiones irreversibles o fuera del alcance, pedir confirmación.
- No asumir datos reales, secretos, contenido legal ni servicios contratados.

## Estado actual
- Fase: [idea / diseño / desarrollo / QA / lanzamiento / mantenimiento].
- Hecho: [resumen breve].
- Próximo: [siguiente paso].
- Bloqueos: [ninguno o detalle].

## Mantenimiento
Eliminar notas obsoletas. Mover decisiones arquitectónicas vigentes a `CONTEXT.md`; registrar cambios temporales en el sistema de issues/PR, no aquí.

El estado vivo (tarea activa, traspasos y auditorías) no se guarda aquí: vive en `.agent-state/CURRENT_TASK.md`, `.agent-state/HANDOFF.md` y `.agent-state/QA_REPORT.md`. No dupliques esa información en este archivo.
