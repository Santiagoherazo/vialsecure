-- ============================================================
-- Asistente: el Código de Tránsito en la base de datos, con búsqueda de
-- texto completo en español, para que la función del servidor le pase al
-- modelo SOLO los artículos relevantes.
--
-- Todo lo de aquí se usa desde la Edge Function con la service role; los
-- clientes (anon / authenticated) no tienen acceso directo.
-- ============================================================

create extension if not exists unaccent;

-- unaccent no es "immutable", así que no sirve para columnas generadas ni índices.
-- Este envoltorio lo es (el diccionario no cambia en la práctica).
create function public.immutable_unaccent(text)
returns text language sql immutable parallel safe strict as
$$ select public.unaccent('public.unaccent', $1) $$;

-- Una sola fila con el origen del texto, para citarlo en las respuestas y
-- negarse a responder si solo hay datos de prueba.
create table public.codigo_meta (
  id boolean primary key default true check (id),
  ley text not null,
  fuente text not null,
  actualizado date,
  sample boolean not null default false
);

create table public.codigo_articulos (
  numero text primary key,
  orden integer not null,
  titulo text,
  capitulo text,
  texto text not null,
  search tsvector generated always as (
    setweight(to_tsvector('spanish', public.immutable_unaccent(coalesce(titulo, ''))), 'A') ||
    setweight(to_tsvector('spanish', public.immutable_unaccent(texto)), 'B')
  ) stored
);
create index codigo_articulos_search_idx on public.codigo_articulos using gin (search);

alter table public.codigo_meta enable row level security;
alter table public.codigo_articulos enable row level security;
-- sin policies: ni anon ni authenticated pueden leerlas; solo service_role.

-- ---------- Búsqueda ----------
-- 1) Si la pregunta menciona "artículo 106", ese artículo va primero.
-- 2) El resto se busca por palabras clave (OR, con raíces en español), ordenado
--    por relevancia. Las palabras comunes ("el", "de", "que") las descarta el
--    propio diccionario español.
create function public.buscar_articulos(q text, n integer default 6)
returns table (numero text, titulo text, capitulo text, texto text, relevancia real)
language plpgsql stable security definer set search_path = public as $$
declare
  nums text[];
  lexemes text[];
  tsq tsquery;
begin
  n := least(greatest(coalesce(n, 6), 1), 12);

  select coalesce(array_agg(upper(m[1])), '{}') into nums
    from regexp_matches(public.immutable_unaccent(lower(coalesce(q, ''))),
                        'art(?:iculo)?s?\.?\s*(\d+[a-z]?(?:-\d+)?)', 'g') as m;

  select coalesce(array_agg(l), '{}') into lexemes
    from unnest(tsvector_to_array(to_tsvector('spanish', public.immutable_unaccent(coalesce(q, ''))))) as l;

  if cardinality(lexemes) > 0 then
    -- 'simple' porque los lexemas ya vienen con la raíz aplicada
    select to_tsquery('simple', string_agg(quote_literal(l), ' | ')) into tsq from unnest(lexemes) as l;
  end if;

  return query
  with exact as (
    select a.numero, a.titulo, a.capitulo, a.texto, 10::real as relevancia, a.orden
      from codigo_articulos a where upper(a.numero) = any(nums)
  ), ranked as (
    select a.numero, a.titulo, a.capitulo, a.texto, ts_rank_cd(a.search, tsq, 32)::real as relevancia, a.orden
      from codigo_articulos a
     where tsq is not null and a.search @@ tsq and upper(a.numero) <> all(nums)
     order by 5 desc, a.orden limit n
  )
  select u.numero, u.titulo, u.capitulo, u.texto, u.relevancia
    from (select * from exact union all select * from ranked) u
   order by u.relevancia desc, u.orden
   limit n;
end $$;

-- ---------- Límite de uso (control de costo) ----------
create table public.assistant_usage (
  user_id uuid not null references public.profiles(id) on delete cascade,
  day date not null,
  count integer not null default 0,
  primary key (user_id, day)
);
alter table public.assistant_usage enable row level security;

-- Registra una consulta y devuelve cuántas quedan hoy (hora de Colombia).
create function public.assistant_take(p_user uuid, p_limit integer default 30)
returns integer language plpgsql security definer set search_path = public as $$
declare c integer;
begin
  insert into assistant_usage (user_id, day, count)
  values (p_user, (now() at time zone 'America/Bogota')::date, 1)
  on conflict (user_id, day) do update set count = assistant_usage.count + 1
    where assistant_usage.count < p_limit
  returning count into c;
  if c is null then raise exception 'limite_diario'; end if;
  return p_limit - c;
end $$;

revoke all on function public.buscar_articulos(text, integer) from public, anon, authenticated;
revoke all on function public.assistant_take(uuid, integer) from public, anon, authenticated;
grant execute on function public.buscar_articulos(text, integer) to service_role;
grant execute on function public.assistant_take(uuid, integer) to service_role;
