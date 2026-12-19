-- Cuentas de OBJECT: diseños por usuario, archivos de modelos propios y enlaces compartidos.
-- Reversión: supabase/rollback/20261219120000_cuentas.down.sql

-- Diseños ---------------------------------------------------------------------

create table public.designs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  product_id text not null check (char_length(product_id) between 1 and 64),
  configuration jsonb not null check (jsonb_typeof(configuration) = 'object' and pg_column_size(configuration) <= 65536),
  -- Solo en modelos propios: su definición y la ruta de su archivo en Storage.
  product jsonb check (product is null or (jsonb_typeof(product) = 'object' and pg_column_size(product) <= 262144)),
  model_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint designs_modelo_completo check ((product is null) = (model_path is null)),
  constraint designs_ruta_del_dueno check (model_path is null or model_path = user_id::text || '/' || id::text || '.glb')
);

create index designs_user_updated on public.designs (user_id, updated_at desc);

alter table public.designs enable row level security;

create policy "cada usuario lee sus diseños" on public.designs
  for select to authenticated using (user_id = (select auth.uid()));
create policy "cada usuario crea sus diseños" on public.designs
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "cada usuario cambia sus diseños" on public.designs
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "cada usuario borra sus diseños" on public.designs
  for delete to authenticated using (user_id = (select auth.uid()));

revoke all on public.designs from anon, authenticated;
grant select, insert, update, delete on public.designs to authenticated;

-- Máximo 50 diseños por usuario (el mismo tope que en el navegador).
create function public.designs_limite() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 0));
  if (select count(*) from public.designs where user_id = new.user_id) >= 50 then
    raise exception 'limite-disenos' using errcode = 'P0001';
  end if;
  return new;
end $$;

create trigger designs_limite before insert on public.designs
  for each row execute function public.designs_limite();

create function public.designs_actualizado() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger designs_actualizado before update on public.designs
  for each row execute function public.designs_actualizado();

-- Enlaces compartidos ---------------------------------------------------------

create function public.share_id() returns text
language sql volatile set search_path = '' as $$
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789', 1 + (get_byte(b, i) % 57), 1), '')
  from extensions.gen_random_bytes(12) b, generate_series(0, 11) i
$$;

create table public.shares (
  id text primary key default public.share_id() check (id ~ '^[A-Za-z0-9]{10,16}$'),
  design_id uuid not null unique references public.designs (id) on delete cascade,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.shares enable row level security;

create policy "cada usuario ve sus enlaces" on public.shares
  for select to authenticated using (owner_id = (select auth.uid()));
create policy "cada usuario comparte sus diseños" on public.shares
  for insert to authenticated with check (
    owner_id = (select auth.uid())
    and exists (select 1 from public.designs d where d.id = design_id and d.user_id = (select auth.uid()))
  );
create policy "cada usuario borra sus enlaces" on public.shares
  for delete to authenticated using (owner_id = (select auth.uid()));

revoke all on public.shares from anon, authenticated;
grant select, insert, delete on public.shares to authenticated;

-- Lectura pública de un diseño compartido, sin revelar al dueño.
create function public.get_shared_design(share_id text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'name', d.name,
    'product_id', d.product_id,
    'configuration', d.configuration,
    'product', d.product,
    'model_path', d.model_path
  )
  from public.shares s
  join public.designs d on d.id = s.design_id
  where s.id = share_id
$$;

revoke all on function public.get_shared_design(text) from public;
grant execute on function public.get_shared_design(text) to anon, authenticated;

create function public.is_shared_model(path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.shares s join public.designs d on d.id = s.design_id where d.model_path = path
  )
$$;

revoke all on function public.is_shared_model(text) from public;
grant execute on function public.is_shared_model(text) to anon, authenticated;

-- Archivos de modelos propios -------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('modelos', 'modelos', false, 26214400, array['model/gltf-binary']);

create policy "cada usuario sube a su carpeta" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'modelos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "cada usuario lee su carpeta" on storage.objects
  for select to authenticated
  using (bucket_id = 'modelos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "cada usuario cambia su carpeta" on storage.objects
  for update to authenticated
  using (bucket_id = 'modelos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'modelos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "cada usuario borra de su carpeta" on storage.objects
  for delete to authenticated
  using (bucket_id = 'modelos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "cualquiera lee los modelos compartidos" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'modelos' and public.is_shared_model(name));
