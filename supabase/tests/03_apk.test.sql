-- Pruebas de la migración 0004 (APK en Supabase Storage).
\set ON_ERROR_STOP on
\set QUIET on

reset role;

create function pg_temp.expect_error(q text, expected text) returns void language plpgsql as $$
begin
  begin
    execute q;
  exception when others then
    if sqlerrm like '%' || expected || '%' then return; end if;
    raise exception 'PRUEBA FALLÓ: se esperaba "%" pero salió "%" en: %', expected, sqlerrm, q;
  end;
  raise exception 'PRUEBA FALLÓ: se esperaba error "%" pero no hubo error en: %', expected, q;
end $$;

create function pg_temp.check(cond boolean, descripcion text) returns void language plpgsql as $$
begin
  if not cond then raise exception 'PRUEBA FALLÓ: %', descripcion; end if;
  raise notice 'ok  - %', descripcion;
end $$;

-- Bucket público con límite y MIME del APK
select pg_temp.check(
  (select public and file_size_limit = 209715200
     and allowed_mime_types = array['application/vnd.android.package-archive']
   from storage.buckets where id = 'apk'),
  'el bucket apk es público y acepta el MIME del instalador');

-- service_role registra versiones (saltando RLS)
set role service_role;
insert into public.apk_releases (version_code, version_name, storage_path, size_bytes, sha256, active)
values
  (1001, '1.0.1', 'vialsecure-1001.apk', 1000000, repeat('a', 64), true),
  (1002, '1.0.2', 'vialsecure-1002.apk', 1000000, repeat('b', 64), true),
  (1003, '1.0.3', 'vialsecure-1003.apk', 1000000, repeat('c', 64), false);

-- anon no puede leer la tabla ni descargar metadatos desde PostgREST
set role anon;
select pg_temp.expect_error($$select * from public.apk_releases$$, 'permission denied');

-- authenticated solo ve las versiones activas
set role authenticated;
select pg_temp.check(
  (select count(*) from public.apk_releases) = 2 and not exists (
    select 1 from public.apk_releases where version_code = 1003),
  'authenticated solo ve versiones activas');
select pg_temp.check(
  (select version_code from public.apk_releases order by version_code desc limit 1) = 1002,
  'la última versión activa es la de mayor version_code');
select pg_temp.expect_error(
  $$insert into public.apk_releases (version_code, version_name, storage_path, size_bytes, sha256)
    values (1004, '1.0.4', 'x.apk', 10, repeat('d', 64))$$,
  'permission denied');

\echo
\echo 'TODAS LAS PRUEBAS DE APK PASARON'
