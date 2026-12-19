-- Deshace 20261219120000_cuentas.sql. Borra los diseños y enlaces de todos los usuarios:
-- ejecutar solo con copia de seguridad y aprobación explícita.
drop policy if exists "cualquiera lee los modelos compartidos" on storage.objects;
drop policy if exists "cada usuario borra de su carpeta" on storage.objects;
drop policy if exists "cada usuario cambia su carpeta" on storage.objects;
drop policy if exists "cada usuario lee su carpeta" on storage.objects;
drop policy if exists "cada usuario sube a su carpeta" on storage.objects;
-- El bucket se vacía desde el panel o la API de Storage antes de borrarlo.
delete from storage.buckets where id = 'modelos';
drop function if exists public.is_shared_model(text);
drop function if exists public.get_shared_design(text);
drop table if exists public.shares;
drop function if exists public.share_id();
drop table if exists public.designs;
drop function if exists public.designs_actualizado();
drop function if exists public.designs_limite();
