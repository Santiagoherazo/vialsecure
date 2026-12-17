-- ============================================================
-- APK Android alojado en Supabase Storage (autoactualización)
--
-- El workflow de GitHub Actions sube el APK al bucket público `apk`
-- y registra la versión con service_role. La app autenticada lee la
-- última versión activa y, si su versionCode es mayor al instalado,
-- descarga el APK y abre el instalador de Android.
-- ============================================================

create table public.apk_releases (
  version_code integer primary key check (version_code > 0),
  version_name text not null,
  storage_path text not null,
  size_bytes bigint not null check (size_bytes > 0),
  sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  notes text,
  mandatory boolean not null default false,
  active boolean not null default true,
  published_at timestamptz not null default now()
);
create index apk_releases_activa_idx on public.apk_releases (active, version_code desc);

alter table public.apk_releases enable row level security;

-- Solo usuarios con sesión pueden consultar versiones activas.
create policy "apk: leer versiones activas" on public.apk_releases
  for select to authenticated using (active);

revoke all on public.apk_releases from anon, authenticated;
grant select on public.apk_releases to authenticated;
grant all on public.apk_releases to service_role;

-- Bucket público para descargar el instalador sin exponer credenciales.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('apk', 'apk', true, 209715200, array['application/vnd.android.package-archive'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "apk: descargar instalador" on storage.objects
  for select to public using (bucket_id = 'apk');
