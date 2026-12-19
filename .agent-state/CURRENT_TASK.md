# CURRENT_TASK.md

## Objetivo actual
Fase 12: cuentas con Supabase (correo y contraseña), «Mis diseños» en la nube y compartir modelos propios por enlace.

## Estado
- Fases 11 y 12: aprobadas y publicadas en https://object-three.vercel.app (2026-12-19).
- Supabase de producción: proyecto `object-db` (qzkcpgiiozpbsyucgpyl), migración `20261219120000` aplicada. Variables `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` en Vercel (Production).

## Trabajo completado
- [x] Tests primero (commit `probar:` antes del código): pgTAP (36), Vitest (auth, errores, configuración, repositorio en la nube, cambio de repositorio) y e2e `cuentas.spec.ts` + `sin-cuentas.spec.ts`.
- [x] Migración `supabase/migrations/20261219120000_cuentas.sql` (+ reversión en `supabase/rollback/`).
- [x] Cliente diferido, store de sesión, diálogos «Cuenta» y «Nueva contraseña», diseños en la nube, enlaces `?s=`.

## Pendiente del usuario
- Rotar el token de acceso y la contraseña de la base (se compartieron en el chat).
- Panel de Supabase: Site URL `https://object-three.vercel.app`, redirect `https://object-three.vercel.app/**`, confirmación por correo, contraseña mínima 8 con letras y números. SMTP propio (Resend) opcional.

## Última actualización
- Fecha: 2026-12-19
