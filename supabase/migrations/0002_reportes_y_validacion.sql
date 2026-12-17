-- ============================================================
-- Reportes de cámaras con validación por consenso (estilo Waze)
--
-- Reglas:
--  * Una cámara NUEVA reportada por la comunidad queda 'pendiente' y NO genera
--    alertas hasta que 3 conductores distintos la confirmen. Con 3 votos de
--    "no la vi" (y más que de "sí está") se rechaza.
--  * Una cámara OFICIAL nunca se elimina por votos. Si 5 o más conductores
--    distintos dicen que no la vieron (y más que los que sí), se marca
--    needs_review para que una persona la revise. (En Medellín los equipos
--    rotan entre puntos: "no la vi hoy" no significa que no exista.)
--  * Un voto por persona y por punto (el último cuenta).
--  * Solo se vota estando a menos de 150 m del punto.
--  * Máximo 30 reportes por persona cada 24 h.
--  * Un reporte nuevo a menos de 30 m de un punto existente cuenta como voto
--    "sí está" de ese punto, no como un duplicado.
-- ============================================================

-- ---------- Columnas nuevas de cameras ----------
alter table public.cameras
  add column bearing_deg smallint check (bearing_deg between 0 and 359),
  add column speed_limit_kmh smallint check (speed_limit_kmh between 5 and 130),
  add column origin text not null default 'oficial' check (origin in ('oficial', 'comunidad')),
  add column validation text not null default 'validada' check (validation in ('pendiente', 'validada', 'rechazada')),
  add column needs_review boolean not null default false,
  add column created_by uuid references public.profiles(id);

-- ---------- camera_reports: un voto por persona y por punto ----------
alter table public.camera_reports drop constraint camera_reports_report_type_check;
alter table public.camera_reports alter column camera_id set not null;
alter table public.camera_reports add column updated_at timestamptz not null default now();
alter table public.camera_reports add constraint camera_reports_report_type_check
  check (report_type in ('nueva', 'existe', 'no_vista'));
alter table public.camera_reports add constraint camera_reports_one_vote unique (camera_id, reported_by);
create index camera_reports_user_day_idx on public.camera_reports (reported_by, updated_at);

-- Los reportes SOLO se crean por las funciones de abajo (validan cercanía,
-- límites y consenso). Se cierra el insert directo desde el cliente.
drop policy "reportes: crear propios" on public.camera_reports;
revoke insert, update, delete on public.camera_reports from authenticated, anon;

drop function public.report_camera(uuid, text, double precision, double precision);

-- ---------- Conteo de votos ----------
create function public.camera_vote_counts(p_camera_id uuid)
returns table (confirms integer, not_seen integer)
language sql stable security definer set search_path = public as $$
  select
    (count(distinct reported_by) filter (where report_type in ('nueva', 'existe')))::integer,
    (count(distinct reported_by) filter (where report_type = 'no_vista'))::integer
  from camera_reports
  where camera_id = p_camera_id and updated_at > now() - interval '60 days';
$$;

-- ---------- Recalcular el estado de validación ----------
create function public.recompute_camera_validation(p_camera_id uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare
  cam cameras%rowtype;
  c integer;
  n integer;
begin
  select * into cam from cameras where id = p_camera_id;
  if not found then return; end if;
  select confirms, not_seen into c, n from camera_vote_counts(p_camera_id);

  if cam.origin = 'comunidad' then
    if cam.validation = 'pendiente' then
      if c >= 3 and c > n then
        update cameras set validation = 'validada', status = 'activa' where id = p_camera_id;
      elsif n >= 3 and n > c then
        update cameras set validation = 'rechazada' where id = p_camera_id;
      end if;
    elsif cam.validation = 'validada' and n >= 5 and n > c then
      update cameras set validation = 'rechazada' where id = p_camera_id;
    end if;
  else
    -- Oficial: nunca se elimina por votos, solo se marca para revisión humana.
    update cameras set needs_review = (n >= 5 and n > c) where id = p_camera_id;
  end if;
end $$;

-- ---------- Votar una cámara existente ----------
create function public.report_camera_vote(
  p_camera_id uuid, p_vote text, p_lat double precision, p_lng double precision)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  cam cameras%rowtype;
  c integer;
  n integer;
begin
  if uid is null then raise exception 'no_autenticado'; end if;
  if p_vote not in ('existe', 'no_vista') then raise exception 'voto_invalido'; end if;
  if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
    raise exception 'ubicacion_invalida';
  end if;

  if (select count(*) from camera_reports where reported_by = uid and updated_at > now() - interval '24 hours') >= 30 then
    raise exception 'limite_diario';
  end if;

  select * into cam from cameras where id = p_camera_id and validation <> 'rechazada';
  if not found then raise exception 'camara_no_existe'; end if;

  if not st_dwithin(cam.location, st_makepoint(p_lng, p_lat)::geography, 150) then
    raise exception 'muy_lejos';
  end if;

  insert into camera_reports (camera_id, reported_by, report_type, location)
  values (p_camera_id, uid, p_vote, st_makepoint(p_lng, p_lat)::geography)
  on conflict (camera_id, reported_by)
  do update set report_type = excluded.report_type, location = excluded.location, updated_at = now();

  perform recompute_camera_validation(p_camera_id);

  select * into cam from cameras where id = p_camera_id;
  select confirms, not_seen into c, n from camera_vote_counts(p_camera_id);
  return jsonb_build_object('camera_id', p_camera_id, 'validation', cam.validation,
    'confirmations', c, 'not_seen', n, 'needs_review', cam.needs_review);
end $$;

-- ---------- Reportar una cámara nueva ----------
create function public.report_new_camera(
  p_lat double precision, p_lng double precision, p_heading integer default null)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  here geography;
  near_id uuid;
  new_id uuid;
  cam cameras%rowtype;
  c integer;
  n integer;
  result text;
begin
  if uid is null then raise exception 'no_autenticado'; end if;
  if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
    raise exception 'ubicacion_invalida';
  end if;
  if (select count(*) from camera_reports where reported_by = uid and updated_at > now() - interval '24 hours') >= 30 then
    raise exception 'limite_diario';
  end if;

  here := st_makepoint(p_lng, p_lat)::geography;

  -- ¿Ya hay un punto a menos de 30 m? Entonces es una confirmación, no un duplicado.
  select id into near_id from cameras
   where validation <> 'rechazada' and st_dwithin(location, here, 30)
   order by st_distance(location, here) limit 1;

  if near_id is not null then
    insert into camera_reports (camera_id, reported_by, report_type, location)
    values (near_id, uid, 'existe', here)
    on conflict (camera_id, reported_by)
    do update set report_type = 'existe', location = excluded.location, updated_at = now();
    new_id := near_id;
    result := 'ya_existia';
  else
    insert into cameras (location, camera_type, status, origin, validation, created_by, bearing_deg)
    values (here, 'fotodeteccion', 'sin_confirmar', 'comunidad', 'pendiente', uid,
            case when p_heading is not null then ((p_heading % 360) + 360) % 360 end)
    returning id into new_id;
    insert into camera_reports (camera_id, reported_by, report_type, location)
    values (new_id, uid, 'nueva', here);
    result := 'creada';
  end if;

  perform recompute_camera_validation(new_id);

  select * into cam from cameras where id = new_id;
  select confirms, not_seen into c, n from camera_vote_counts(new_id);
  return jsonb_build_object('result', result, 'camera_id', new_id, 'validation', cam.validation,
    'confirmations', c, 'not_seen', n);
end $$;

-- ---------- Cámaras cercanas (ahora con validación y voto propio) ----------
drop function public.cameras_nearby(double precision, double precision, integer);

create function public.cameras_nearby(lat double precision, lng double precision, radius_m integer default 3000)
returns table (
  id uuid,
  latitude double precision,
  longitude double precision,
  address text,
  camera_type text,
  status camera_status,
  bearing_deg smallint,
  speed_limit_kmh smallint,
  origin text,
  validation text,
  confirmations integer,
  not_seen integer,
  my_vote text,
  signage_reported boolean,
  certification_verified boolean,
  operator_licensed boolean,
  plan_required boolean
)
language sql stable security definer set search_path = public as $$
  with me as (
    select coalesce((select has_paid_plan from profiles where id = auth.uid()), false) as paid
  )
  select
    c.id,
    st_y(c.location::geometry),
    st_x(c.location::geometry),
    c.address,
    c.camera_type,
    c.status,
    c.bearing_deg,
    c.speed_limit_kmh,
    c.origin,
    c.validation,
    coalesce(v.confirms, 0),
    coalesce(v.not_seen, 0),
    mv.report_type,
    case when me.paid then c.signage_reported end,
    case when me.paid then c.certification_verified end,
    case when me.paid then c.operator_licensed end,
    not me.paid
  from cameras c
  cross join me
  left join lateral camera_vote_counts(c.id) v on true
  left join camera_reports mv on mv.camera_id = c.id and mv.reported_by = auth.uid()
  where auth.uid() is not null
    and c.validation <> 'rechazada'
    and st_dwithin(c.location, st_makepoint(lng, lat)::geography, least(radius_m, 10000))
  order by st_distance(c.location, st_makepoint(lng, lat)::geography)
  limit 200;
$$;

-- ---------- Permisos: solo usuarios con sesión ----------
revoke all on function public.camera_vote_counts(uuid) from public, anon, authenticated;
revoke all on function public.recompute_camera_validation(uuid) from public, anon, authenticated;
revoke all on function public.report_camera_vote(uuid, text, double precision, double precision) from public, anon;
revoke all on function public.report_new_camera(double precision, double precision, integer) from public, anon;
revoke all on function public.cameras_nearby(double precision, double precision, integer) from public, anon;
grant execute on function public.report_camera_vote(uuid, text, double precision, double precision) to authenticated;
grant execute on function public.report_new_camera(double precision, double precision, integer) to authenticated;
grant execute on function public.cameras_nearby(double precision, double precision, integer) to authenticated;
