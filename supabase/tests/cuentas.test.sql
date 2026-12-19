-- Pruebas de seguridad de las cuentas: RLS de diseños y enlaces, límites y Storage.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

-- Dos usuarios de prueba.
insert into auth.users (id, email, aud, role, instance_id)
values
  ('00000000-0000-0000-0000-00000000000a', 'a@object.test', 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000'),
  ('00000000-0000-0000-0000-00000000000b', 'b@object.test', 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000');

create function pg_temp.como(usuario text) returns void language plpgsql as $$
begin
  execute 'reset role';
  if usuario is null then
    execute 'set local role anon';
    perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  else
    execute 'set local role authenticated';
    perform set_config('request.jwt.claims', json_build_object('sub', usuario, 'role', 'authenticated')::text, true);
  end if;
end $$;
grant execute on function pg_temp.como(text) to anon, authenticated;

-- Estructura
select has_table('public', 'designs', 'existe la tabla de diseños');
select has_table('public', 'shares', 'existe la tabla de enlaces');
select ok((select relrowsecurity from pg_class where oid = 'public.designs'::regclass), 'designs tiene RLS');
select ok((select relrowsecurity from pg_class where oid = 'public.shares'::regclass), 'shares tiene RLS');
select ok(exists (select 1 from storage.buckets where id = 'modelos' and not public), 'el bucket modelos existe y es privado');
select is((select file_size_limit from storage.buckets where id = 'modelos'), 26214400::bigint, 'el bucket limita los modelos a 25 MB');

-- El usuario A guarda un diseño.
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select lives_ok(
  $$ insert into public.designs (id, name, product_id, configuration)
     values ('10000000-0000-0000-0000-000000000001', 'Suela terracota', 'zapatilla-alta', '{"productId":"zapatilla-alta"}') $$,
  'A guarda un diseño propio');
select is((select user_id from public.designs where id = '10000000-0000-0000-0000-000000000001'),
  '00000000-0000-0000-0000-00000000000a'::uuid, 'el diseño queda a nombre de A');
select throws_ok(
  $$ insert into public.designs (name, product_id, configuration) values ('', 'zapatilla-alta', '{}') $$,
  '23514', null, 'un diseño necesita nombre');
select throws_ok(
  $$ insert into public.designs (name, product_id, configuration) values (repeat('x', 61), 'zapatilla-alta', '{}') $$,
  '23514', null, 'el nombre no pasa de 60 caracteres');
select throws_ok(
  $$ insert into public.designs (name, product_id, configuration) values ('Lista', 'zapatilla-alta', '[]') $$,
  '23514', null, 'la configuración es un objeto');
select throws_ok(
  $$ insert into public.designs (id, name, product_id, configuration, product, model_path)
     values ('10000000-0000-0000-0000-000000000002', 'Ajeno', 'propio-x', '{}', '{}',
             '00000000-0000-0000-0000-00000000000b/10000000-0000-0000-0000-000000000002.glb') $$,
  '23514', null, 'el modelo de un diseño vive en la carpeta de su dueño');
select throws_ok(
  $$ insert into public.designs (name, product_id, configuration, product) values ('Sin archivo', 'propio-x', '{}', '{}') $$,
  '23514', null, 'un modelo propio necesita su archivo');
select throws_ok(
  $$ insert into public.designs (user_id, name, product_id, configuration)
     values ('00000000-0000-0000-0000-00000000000b', 'Suplantación', 'zapatilla-alta', '{}') $$,
  '42501', null, 'A no puede guardar diseños a nombre de B');

-- B no ve, no cambia y no borra lo de A.
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select is((select count(*) from public.designs), 0::bigint, 'B no ve los diseños de A');
update public.designs set name = 'Robado' where id = '10000000-0000-0000-0000-000000000001';
delete from public.designs where id = '10000000-0000-0000-0000-000000000001';
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select is((select name from public.designs where id = '10000000-0000-0000-0000-000000000001'), 'Suela terracota',
  'B no puede cambiar ni borrar los diseños de A');
select throws_ok(
  $$ update public.designs set user_id = '00000000-0000-0000-0000-00000000000b' where id = '10000000-0000-0000-0000-000000000001' $$,
  '42501', null, 'A no puede regalar un diseño a B');

-- Un visitante sin sesión no ve nada.
select pg_temp.como(null);
select throws_ok($$ select count(*) from public.designs $$, '42501', null, 'sin sesión no se leen diseños');
select throws_ok($$ select count(*) from public.shares $$, '42501', null, 'sin sesión no se listan enlaces');

-- Límite de 50 diseños por usuario.
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
insert into public.designs (name, product_id, configuration)
select 'Diseño ' || n, 'zapatilla-alta', '{}' from generate_series(2, 50) n;
select is((select count(*) from public.designs), 50::bigint, 'A llega a 50 diseños');
select throws_ok(
  $$ insert into public.designs (name, product_id, configuration) values ('Uno más', 'zapatilla-alta', '{}') $$,
  'P0001', 'limite-disenos', 'no se pasa de 50 diseños');
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select lives_ok(
  $$ insert into public.designs (id, name, product_id, configuration)
     values ('20000000-0000-0000-0000-000000000001', 'De B', 'zapatilla-alta', '{}') $$,
  'el límite es por usuario');

-- Modelo propio de A con su archivo en Storage.
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
delete from public.designs where name like 'Diseño %';
select lives_ok(
  $$ insert into public.designs (id, name, product_id, configuration, product, model_path)
     values ('10000000-0000-0000-0000-000000000003', 'Lámpara', 'propio-lampara', '{}', '{"name":"Lampara"}',
             '00000000-0000-0000-0000-00000000000a/10000000-0000-0000-0000-000000000003.glb') $$,
  'A guarda un modelo propio');
select lives_ok(
  $$ insert into storage.objects (bucket_id, name, owner_id)
     values ('modelos', '00000000-0000-0000-0000-00000000000a/10000000-0000-0000-0000-000000000003.glb', '00000000-0000-0000-0000-00000000000a') $$,
  'A sube el archivo a su carpeta');
select throws_ok(
  $$ insert into storage.objects (bucket_id, name, owner_id)
     values ('modelos', '00000000-0000-0000-0000-00000000000b/intruso.glb', '00000000-0000-0000-0000-00000000000a') $$,
  '42501', null, 'A no puede subir archivos a la carpeta de B');

select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select is((select count(*) from storage.objects where bucket_id = 'modelos'), 0::bigint, 'B no ve los archivos de A');
select pg_temp.como(null);
select is((select count(*) from storage.objects where bucket_id = 'modelos'), 0::bigint, 'sin sesión no se ve ningún archivo sin compartir');

-- Enlaces: A comparte su modelo; B no puede compartir lo de A.
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select throws_ok(
  $$ insert into public.shares (design_id) values ('10000000-0000-0000-0000-000000000003') $$,
  '42501', null, 'B no puede compartir un diseño de A');
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select lives_ok(
  $$ insert into public.shares (id, design_id) values ('enlaceprueba1', '10000000-0000-0000-0000-000000000003') $$,
  'A comparte su modelo');
select ok((select id from public.shares where design_id = '10000000-0000-0000-0000-000000000003') ~ '^[A-Za-z0-9]{10,16}$',
  'el identificador del enlace es corto y sin símbolos');

select pg_temp.como(null);
select is((public.get_shared_design('enlaceprueba1'))->>'name', 'Lámpara', 'cualquiera abre un diseño compartido');
select is((public.get_shared_design('enlaceprueba1'))->>'model_path',
  '00000000-0000-0000-0000-00000000000a/10000000-0000-0000-0000-000000000003.glb', 'el enlace indica el archivo del modelo');
select ok((public.get_shared_design('enlaceprueba1'))->'user_id' is null, 'el enlace no revela el dueño');
select is(public.get_shared_design('noexiste'), null, 'un enlace inexistente no devuelve nada');
select is((select count(*) from storage.objects where bucket_id = 'modelos'), 1::bigint, 'el archivo compartido se puede descargar');

-- Al borrar el diseño, el enlace deja de funcionar.
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
delete from public.designs where id = '10000000-0000-0000-0000-000000000003';
select pg_temp.como(null);
select is(public.get_shared_design('enlaceprueba1'), null, 'borrar el diseño anula su enlace');

select * from finish();
rollback;
