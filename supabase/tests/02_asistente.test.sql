-- Pruebas de 0003 (búsqueda de artículos y límite de uso). Los artículos son
-- SINTÉTICOS: sirven para probar el mecanismo (raíces, tildes, ranking), no la ley.
\set ON_ERROR_STOP on
\set QUIET on

create function pg_temp.expect_error(q text, expected text) returns void language plpgsql as $$
begin
  begin execute q;
  exception when others then
    if sqlerrm like '%' || expected || '%' then return; end if;
    raise exception 'PRUEBA FALLÓ: se esperaba "%" pero salió "%"', expected, sqlerrm;
  end;
  raise exception 'PRUEBA FALLÓ: se esperaba error "%" pero no hubo error', expected;
end $$;
create function pg_temp.check(cond boolean, descripcion text) returns void language plpgsql as $$
begin
  if not cond then raise exception 'PRUEBA FALLÓ: %', descripcion; end if;
  raise notice 'ok  - %', descripcion;
end $$;

insert into public.codigo_meta (ley, fuente, actualizado, sample) values ('Ley de prueba', 'sintético', '2026-01-01', false);
insert into public.codigo_articulos (numero, orden, titulo, capitulo, texto) values
 ('1', 1, 'Velocidad máxima de prueba', 'Capítulo A', '[PRUEBA] Los vehículos no podrán exceder el límite de velocidad señalado en cada vía urbana.'),
 ('2', 2, 'Documentos del conductor de prueba', 'Capítulo A', '[PRUEBA] El conductor deberá portar la licencia de conducción y el seguro obligatorio vigente.'),
 ('3', 3, 'Retenes de prueba', 'Capítulo B', '[PRUEBA] Las autoridades podrán detener los vehículos para verificar los documentos exigidos.'),
 ('106', 4, 'Señales de prueba', 'Capítulo B', '[PRUEBA] Los semáforos y las señales deben respetarse en todo momento.'),
 ('129A', 5, 'Artículo con letra de prueba', 'Capítulo C', '[PRUEBA] Texto de prueba sobre una regla con letra.');

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000a1', 'asistente@test.co');

set role service_role;

select pg_temp.check((select numero from public.buscar_articulos('¿Cuál es la velocidad máxima que puedo llevar?', 3) limit 1) = '1',
  'una pregunta natural sobre velocidad encuentra el artículo de velocidad primero');
select pg_temp.check((select count(*) from public.buscar_articulos('licencia de conduccion', 5) where numero = '2') = 1,
  'busca sin tildes y encuentra texto con tildes');
select pg_temp.check((select count(*) from public.buscar_articulos('documento', 5) where numero in ('2','3')) = 2,
  'las raíces en español encuentran plurales y singulares (documento/documentos)');
select pg_temp.check((select numero from public.buscar_articulos('dime el artículo 106 por favor', 3) limit 1) = '106',
  'mencionar "artículo 106" lo pone primero');
select pg_temp.check((select numero from public.buscar_articulos('art. 129a', 3) limit 1) = '129A',
  'el número con letra también se reconoce, sin importar mayúsculas');
select pg_temp.check((select count(*) from public.buscar_articulos('el de la que', 5)) = 0,
  'una consulta de pura palabrería no devuelve artículos (nada que citar)');
select pg_temp.check((select count(*) from public.buscar_articulos('xyzqw cosa inexistente', 5)) = 0,
  'sin coincidencias devuelve vacío en vez de inventar');
select pg_temp.check((select count(*) from public.buscar_articulos('vehículos conductor autoridades señales', 100)) <= 12,
  'limita la cantidad de artículos devueltos');

-- límite de uso diario
select pg_temp.check(public.assistant_take('00000000-0000-0000-0000-0000000000a1', 3) = 2, 'la 1ª consulta deja 2');
select pg_temp.check(public.assistant_take('00000000-0000-0000-0000-0000000000a1', 3) = 1, 'la 2ª consulta deja 1');
select pg_temp.check(public.assistant_take('00000000-0000-0000-0000-0000000000a1', 3) = 0, 'la 3ª consulta deja 0');
select pg_temp.expect_error($$select public.assistant_take('00000000-0000-0000-0000-0000000000a1', 3)$$, 'limite_diario');

-- los clientes NO tienen acceso
reset role;
set role authenticated;
select pg_temp.expect_error($$select * from public.buscar_articulos('velocidad', 3)$$, 'permission denied');
select pg_temp.expect_error($$select public.assistant_take('00000000-0000-0000-0000-0000000000a1', 3)$$, 'permission denied');
select pg_temp.check((select count(*) from public.codigo_articulos) = 0, 'el cliente no puede leer los artículos directo (RLS)');
set role anon;
select pg_temp.expect_error($$select * from public.buscar_articulos('velocidad', 3)$$, 'permission denied');
reset role;

\echo
\echo 'PRUEBAS DEL ASISTENTE (BD) PASARON'
