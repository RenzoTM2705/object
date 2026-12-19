# CURRENT_TASK.md

## Objetivo actual
Fase 12: cuentas con Supabase (correo y contraseña), «Mis diseños» en la nube y compartir modelos propios por enlace.

## Estado
- Fase 11: aprobada, integrada en `develop` (local). Sin push ni deploy.
- Fase 12: aprobada, integrada en `develop` (local). Sin push ni deploy; producción sigue sin cuentas.

## Trabajo completado
- [x] Tests primero (commit `probar:` antes del código): pgTAP (36), Vitest (auth, errores, configuración, repositorio en la nube, cambio de repositorio) y e2e `cuentas.spec.ts` + `sin-cuentas.spec.ts`.
- [x] Migración `supabase/migrations/20261219120000_cuentas.sql` (+ reversión en `supabase/rollback/`).
- [x] Cliente diferido, store de sesión, diálogos «Cuenta» y «Nueva contraseña», diseños en la nube, enlaces `?s=`.

## Pendiente de decisión del usuario
- Test `designsCloud.test.ts` corregido con aprobación del usuario (compara contenido, no identidad). Unitarias 117/117.
- Publicar: proyecto de Supabase, claves con /secreto, CSP de producción, nota de privacidad, SMTP (Resend opcional).

## Última actualización
- Fecha: 2026-12-19
