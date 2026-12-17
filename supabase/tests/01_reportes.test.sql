-- Pruebas de las migraciones 0001 + 0002 contra un Postgres con PostGIS.
-- Se ejecutan con scripts/test-db.sh (ver README).
\set ON_ERROR_STOP on
\set QUIET on

create function pg_temp.as_user(u uuid) returns void language sql as $$
  select set_config('request.jwt.claim.sub', coalesce(u::text, ''), false) $$;

-- esperar_error(consulta, mensaje_esperado): falla si NO lanza ese error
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

-- ===== Datos base =====
-- 7 usuarios (el trigger crea sus perfiles) y una cámara oficial
insert into auth.users (id, email)
select ('00000000-0000-0000-0000-00000000000' || g)::uuid, 'u' || g || '@test.co' from generate_series(1, 7) g;

insert into public.cameras (id, location, address, camera_type)
values ('aaaaaaaa-0000-0000-0000-000000000001', st_makepoint(-75.5812, 6.2442)::geography, 'Oficial A', 'velocidad');

-- Helpers de posición (1 m ≈ 1/111320 grados de latitud)
create function pg_temp.lat_m(base double precision, metros double precision) returns double precision
language sql as $$ select base + metros / 111320.0 $$;

set role authenticated;

-- ===== Permisos de 0001 =====
select pg_temp.as_user('00000000-0000-0000-0000-000000000001');
select pg_temp.check((select count(*) from public.cameras) = 0, 'el cliente NO puede leer la tabla cameras directo');
select pg_temp.expect_error($$update public.profiles set has_paid_plan = true where id = auth.uid()$$, 'permission denied');
select pg_temp.expect_error($$insert into public.camera_reports (camera_id, reported_by, report_type) values ('aaaaaaaa-0000-0000-0000-000000000001', auth.uid(), 'existe')$$, 'permission denied');

-- ===== Votar una cámara oficial =====
select pg_temp.check(
  (select (public.report_camera_vote('aaaaaaaa-0000-0000-0000-000000000001', 'existe', pg_temp.lat_m(6.2442, -100), -75.5812)->>'confirmations')::int) = 1,
  'votar "sí está" a 100 m suma 1 confirmación');
select pg_temp.expect_error($$select public.report_camera_vote('aaaaaaaa-0000-0000-0000-000000000001', 'existe', 6.2442 - 0.0045, -75.5812)$$, 'muy_lejos');
select pg_temp.check(
  (select (public.report_camera_vote('aaaaaaaa-0000-0000-0000-000000000001', 'existe', pg_temp.lat_m(6.2442, -100), -75.5812)->>'confirmations')::int) = 1,
  'votar dos veces lo mismo no cuenta doble');
select pg_temp.check(
  (select (r->>'confirmations')::int = 0 and (r->>'not_seen')::int = 1
     from (select public.report_camera_vote('aaaaaaaa-0000-0000-0000-000000000001', 'no_vista', pg_temp.lat_m(6.2442, -100), -75.5812) r) x),
  'cambiar el voto reemplaza el anterior (no suma)');
select pg_temp.expect_error($$select public.report_camera_vote('aaaaaaaa-0000-0000-0000-000000000001', 'borrar', 6.2442, -75.5812)$$, 'voto_invalido');
select pg_temp.expect_error($$select public.report_camera_vote(gen_random_uuid(), 'existe', 6.2442, -75.5812)$$, 'camara_no_existe');

-- ===== Cámara oficial: nunca se elimina por votos =====
do $$
declare i int; res jsonb;
begin
  for i in 2..6 loop
    perform pg_temp.as_user(('00000000-0000-0000-0000-00000000000' || i)::uuid);
    res := public.report_camera_vote('aaaaaaaa-0000-0000-0000-000000000001', 'no_vista', 6.2442, -75.5812);
  end loop;
  perform pg_temp.check((res->>'not_seen')::int = 6, '6 personas distintas dijeron "no la vi"');
  perform pg_temp.check((res->>'needs_review')::boolean, 'la oficial se marca para revisión humana');
  perform pg_temp.check(res->>'validation' = 'validada', 'la oficial SIGUE validada (nunca se borra por votos)');
end $$;

-- ===== Cámara nueva de la comunidad =====
select pg_temp.as_user('00000000-0000-0000-0000-000000000001');
create temp table nueva as
  select public.report_new_camera(6.2500, -75.5700, 95) as r;
grant all on nueva to authenticated;
select pg_temp.check((select r->>'result' from nueva) = 'creada' and (select r->>'validation' from nueva) = 'pendiente',
  'una cámara nueva queda pendiente');

select pg_temp.check(
  (select public.report_new_camera(pg_temp.lat_m(6.2500, 10), -75.5700, 95)->>'result') = 'ya_existia',
  'reportar a menos de 30 m de un punto existente NO crea duplicado');

select pg_temp.check(
  (select (public.report_new_camera(6.2500, -75.5700, 95)->>'confirmations')::int) = 1,
  'el mismo usuario no puede confirmar su propia cámara varias veces');

-- 2 confirmaciones más → se valida
select pg_temp.as_user('00000000-0000-0000-0000-000000000002');
select pg_temp.check(
  (select (public.report_camera_vote((select (r->>'camera_id')::uuid from nueva), 'existe', 6.2500, -75.5700)->>'validation')) = 'pendiente',
  'con 2 confirmaciones sigue pendiente');
select pg_temp.as_user('00000000-0000-0000-0000-000000000003');
select pg_temp.check(
  (select (public.report_camera_vote((select (r->>'camera_id')::uuid from nueva), 'existe', 6.2500, -75.5700)->>'validation')) = 'validada',
  'con 3 conductores distintos se valida');

-- ===== Una cámara nueva falsa se rechaza =====
select pg_temp.as_user('00000000-0000-0000-0000-000000000001');
create temp table falsa as select public.report_new_camera(6.2700, -75.5600, 0) as r;
grant all on falsa to authenticated;
do $$
declare i int; res jsonb; cid uuid := (select (f.r->>'camera_id')::uuid from falsa f);
begin
  for i in 2..4 loop
    perform pg_temp.as_user(('00000000-0000-0000-0000-00000000000' || i)::uuid);
    res := public.report_camera_vote(cid, 'no_vista', 6.2700, -75.5600);
  end loop;
  perform pg_temp.check(res->>'validation' = 'rechazada', '3 "no la vi" rechazan una cámara nueva');
end $$;

-- ===== cameras_nearby =====
select pg_temp.as_user('00000000-0000-0000-0000-000000000003');
select pg_temp.check((select count(*) from public.cameras_nearby(6.2500, -75.5700, 3000) where address is null and origin = 'comunidad') = 1,
  'cameras_nearby devuelve la cámara comunitaria validada');
select pg_temp.check((select count(*) from public.cameras_nearby(6.2700, -75.5600, 500)) = 0,
  'cameras_nearby NO devuelve las rechazadas');
select pg_temp.check((select my_vote from public.cameras_nearby(6.2500, -75.5700, 3000) limit 1) = 'existe',
  'cameras_nearby informa el voto propio');
select pg_temp.check((select bool_and(plan_required) and bool_and(signage_reported is null) from public.cameras_nearby(6.2442, -75.5812, 3000)),
  'sin plan Plus, los datos de pago llegan vacíos');

-- ===== Antifraude =====
select pg_temp.as_user(null);
select pg_temp.expect_error($$select public.report_new_camera(6.25, -75.57, null)$$, 'no_autenticado');
select pg_temp.check((select count(*) from public.cameras_nearby(6.25, -75.57, 3000)) = 0,
  'con rol authenticated pero sin sesión, cameras_nearby no devuelve nada');
set role anon;
select pg_temp.expect_error($$select * from public.cameras_nearby(6.25, -75.57, 3000)$$, 'permission denied');
select pg_temp.expect_error($$select public.report_new_camera(6.25, -75.57, null)$$, 'permission denied');
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-000000000007');
select pg_temp.expect_error($$select public.report_new_camera(95, -75.57, null)$$, 'ubicacion_invalida');

reset role;
insert into public.cameras (location, address)
select st_makepoint(-75.60 + g * 0.001, 6.30)::geography, 'masiva ' || g from generate_series(1, 30) g;
insert into public.camera_reports (camera_id, reported_by, report_type)
select id, '00000000-0000-0000-0000-000000000007', 'existe' from public.cameras where address like 'masiva %';
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-000000000007');
select pg_temp.expect_error($$select public.report_new_camera(6.4, -75.7, null)$$, 'limite_diario');

\echo
\echo 'TODAS LAS PRUEBAS PASARON'
