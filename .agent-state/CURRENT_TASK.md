# CURRENT_TASK.md

## Objetivo actual
Fase 11: editar el nombre de un modelo importado y de sus piezas. Después, Fase 12 (cuentas con Supabase), planificada.

## Estado
- Fase 11: implementada en `feat/editar-modelo` e integrada en `develop` (local). Pendiente de aprobación; sin push ni deploy.

## Trabajo completado
- [x] Tests primero (commit `probar:`): `editModel.test.ts`, `activeModel.test.ts`, 3 casos e2e en `e2e/glb.spec.ts`. No se modificaron después.
- [x] `ModelForm` compartido por «Preparar modelo» y «Editar modelo».
- [x] `applyModelEdits`, `renameImport`, `replaceProduct`; nombres obligatorios y distintos.

## Próxima acción
Esperar aprobación de la Fase 11. Para la Fase 12 el usuario debe aprobar dependencias (`@supabase/supabase-js`, CLI `supabase`), tener Docker en marcha y, para publicar, crear el proyecto de Supabase.

## Bloqueos y decisiones pendientes
- Aprobación de la Fase 11 y de lo que necesita la Fase 12.

## Última actualización
- Fecha: 2026-12-19
