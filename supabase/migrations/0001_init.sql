-- ============================================================
-- Esquema inicial del MVP — App de asistencia al conductor (Medellín)
-- ============================================================

create extension if not exists postgis;

-- ---------- Tipos ----------
create type driver_type as enum ('particular', 'plataforma', 'taxista');
create type insurance_coverage as enum ('solo_soat', 'soat_voluntaria', 'obligatorio_pasajeros');
create type camera_status as enum ('activa', 'inactiva', 'sin_confirmar');
create type case_type as enum ('fotomulta', 'choque', 'inmovilizacion', 'seguro_en_escena');
create type case_severity as enum ('nivel_1_basico', 'nivel_2_reactivo', 'nivel_3_crisis');
create type case_status as enum (
  'reportado', 'en_triage', 'en_revision_abogado', 'buscando_abogado',
  'asignado', 'resuelto', 'escalado_urgente'
);

-- ---------- Perfiles ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  city text not null default 'Medellín',
  driver_type driver_type,            -- null hasta completar el onboarding
  insurance_coverage insurance_coverage,
  has_paid_plan boolean not null default false,
  created_at timestamptz not null default now()
);

-- Crea el perfil automáticamente al registrarse
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Cámaras ----------
create table public.cameras (
  id uuid primary key default gen_random_uuid(),
  location geography(Point, 4326) not null,
  address text,
  camera_type text,
  status camera_status not null default 'sin_confirmar',
  -- datos del plan pago (nunca se exponen directo al cliente):
  signage_reported boolean,
  certification_verified boolean,
  operator_licensed boolean,
  created_at timestamptz not null default now()
);
create index cameras_location_idx on public.cameras using gist (location);

create table public.camera_reports (
  id uuid primary key default gen_random_uuid(),
  camera_id uuid references public.cameras(id) on delete cascade,
  reported_by uuid not null references public.profiles(id),
  report_type text not null
    check (report_type in ('activa','inactiva','sin_senalizacion','con_senalizacion','nueva')),
  location geography(Point, 4326),    -- para reportar una cámara que aún no existe
  evidence_path text,
  created_at timestamptz not null default now()
);

-- ---------- Abogados (se gestionan solo desde el backend / service role) ----------
create table public.lawyers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  license_number text not null,
  specialties text[] not null default '{}',
  is_on_call boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- Casos ----------
create table public.cases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id),
  camera_id uuid references public.cameras(id),
  case_type case_type not null,
  severity case_severity,
  status case_status not null default 'reportado',
  description text,
  location geography(Point, 4326),
  assigned_lawyer_id uuid references public.lawyers(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.case_evidence (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.cases(id) on delete cascade,
  storage_path text not null,
  evidence_type text,
  created_at timestamptz not null default now()
);

-- Resultado del triage: clasificación y resumen orientativo.
-- NUNCA es un documento legal; siempre pasa por un abogado.
create table public.case_triage_results (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.cases(id) on delete cascade,
  criteria jsonb not null,
  suggested_severity case_severity not null,
  merit_summary text,
  created_at timestamptz not null default now()
);

create table public.case_reviews (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.cases(id) on delete cascade,
  lawyer_id uuid not null references public.lawyers(id),
  outcome text,
  triage_was_accurate boolean,
  notes text,
  reviewed_at timestamptz not null default now()
);

create table public.coverage_incidents (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.cases(id) on delete cascade,
  minutes_without_lawyer integer not null,
  resolved_by text,
  created_at timestamptz not null default now()
);

-- ---------- Educación ----------
create table public.education_content (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  driver_types driver_type[] not null default '{}',  -- vacío = aplica a todos
  topic text,
  published_at timestamptz,
  created_at timestamptz not null default now()
);

-- ============================================================
-- Row Level Security
-- ============================================================
alter table public.profiles enable row level security;
alter table public.cameras enable row level security;
alter table public.camera_reports enable row level security;
alter table public.lawyers enable row level security;
alter table public.cases enable row level security;
alter table public.case_evidence enable row level security;
alter table public.case_triage_results enable row level security;
alter table public.case_reviews enable row level security;
alter table public.coverage_incidents enable row level security;
alter table public.education_content enable row level security;

-- Perfil: cada usuario ve y edita el suyo. has_paid_plan NO se puede
-- editar desde el cliente (lo cambia solo el backend al cobrar).
create policy "perfil: leer el propio" on public.profiles
  for select using (auth.uid() = id);
create policy "perfil: editar el propio" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

revoke update on public.profiles from authenticated;
grant update (full_name, driver_type, insurance_coverage) on public.profiles to authenticated;

-- Cámaras: SIN acceso directo desde el cliente. Todo pasa por las
-- funciones de abajo, que deciden qué columnas se ven según el plan.
-- (sin policies => nadie con rol authenticated/anon puede leerlas)

-- Reportes de cámara: el usuario crea los suyos, no lee los de otros.
create policy "reportes: crear propios" on public.camera_reports
  for insert with check (auth.uid() = reported_by);
create policy "reportes: ver propios" on public.camera_reports
  for select using (auth.uid() = reported_by);

-- Casos: solo los propios. Se CREAN vía Edge Function (service role),
-- porque el triage decide severidad y estado; el cliente solo lee.
create policy "casos: ver propios" on public.cases
  for select using (auth.uid() = user_id);

create policy "evidencia: ver la de mis casos" on public.case_evidence
  for select using (exists (
    select 1 from public.cases c where c.id = case_id and c.user_id = auth.uid()));

create policy "triage: ver el de mis casos" on public.case_triage_results
  for select using (exists (
    select 1 from public.cases c where c.id = case_id and c.user_id = auth.uid()));

-- Educación: lectura de lo publicado
create policy "educacion: leer publicado" on public.education_content
  for select using (published_at is not null and published_at <= now());

-- lawyers, case_reviews, coverage_incidents: sin policies => solo service role.

-- ============================================================
-- Funciones expuestas al cliente
-- ============================================================

-- Cámaras cercanas. Devuelve siempre lo básico; los campos del plan
-- pago salen NULL si el usuario no lo tiene (decisión en la base de
-- datos, no en el frontend).
create function public.cameras_nearby(lat double precision, lng double precision, radius_m integer default 3000)
returns table (
  id uuid,
  latitude double precision,
  longitude double precision,
  address text,
  camera_type text,
  status camera_status,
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
    case when me.paid then c.signage_reported end,
    case when me.paid then c.certification_verified end,
    case when me.paid then c.operator_licensed end,
    not me.paid
  from cameras c, me
  where auth.uid() is not null
    and st_dwithin(c.location, st_makepoint(lng, lat)::geography, least(radius_m, 10000))
  order by st_distance(c.location, st_makepoint(lng, lat)::geography)
  limit 100;
$$;

-- Reportar el estado de una cámara (consenso estilo Waze: el reporte
-- se guarda; el status oficial lo recalcula el backend por consenso).
create function public.report_camera(
  p_camera_id uuid, p_report_type text,
  p_lat double precision default null, p_lng double precision default null)
returns uuid
language plpgsql security invoker set search_path = public as $$
declare new_id uuid;
begin
  insert into camera_reports (camera_id, reported_by, report_type, location)
  values (
    p_camera_id, auth.uid(), p_report_type,
    case when p_lat is not null and p_lng is not null
         then st_makepoint(p_lng, p_lat)::geography end
  )
  returning id into new_id;
  return new_id;
end $$;

grant execute on function public.cameras_nearby(double precision, double precision, integer) to authenticated;
grant execute on function public.report_camera(uuid, text, double precision, double precision) to authenticated;

-- Bucket privado para evidencia (fotos de comparendos, daños, etc.)
insert into storage.buckets (id, name, public)
values ('evidencia', 'evidencia', false)
on conflict (id) do nothing;

create policy "evidencia: subir en mi carpeta" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'evidencia' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "evidencia: ver mi carpeta" on storage.objects
  for select to authenticated
  using (bucket_id = 'evidencia' and (storage.foldername(name))[1] = auth.uid()::text);
