-- Generado desde supabase/camaras-medellin.csv
-- Revisa el archivo antes de ejecutarlo en Supabase.
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.589028, 6.249144)::geography, 'Calle 44 por Carrera 70 calzada sur, sentido occidente - oriente', 'velocidad', 90, 50, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.589028, 6.249144)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.599365, 6.219153)::geography, 'Avenida 80 por carrera 76 calzada occidental, sentido norte - sur', 'velocidad', 180, 50, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.599365, 6.219153)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.552547, 6.215941)::geography, 'Carrera 22 por Calle 16 calzada sur, sentido norte - sur', 'velocidad', 180, 50, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.552547, 6.215941)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.586137, 6.207012)::geography, 'Carrera 52 por Calle 2 Sur, calzada occidental, sentido norte - sur', 'velocidad', 180, 60, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.586137, 6.207012)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.573461, 6.238541)::geography, 'Calle 37 por Carrera 51 calzada sur, sentido occidente - oriente', 'velocidad', 90, 50, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.573461, 6.238541)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.586986, 6.231884)::geography, 'Calle 30 por Carrera 66B calzada norte, sentido oriente - occidente', 'velocidad', 270, 50, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.586986, 6.231884)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.581439, 6.256153)::geography, 'Calle 50 por Carrera 65 calzada sur, sentido occidente - oriente', 'velocidad', 90, 60, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.581439, 6.256153)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.571181, 6.228845)::geography, 'Calle 29 por Carrera 44 calzada norte, sentido oriente - occidente', 'velocidad', 270, 60, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.571181, 6.228845)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.572454, 6.245455)::geography, 'Calle 44 (vía arteria) por Carrera 53 calzada norte, sentido oriente - occidente', 'velocidad', 270, 50, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.572454, 6.245455)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.582832, 6.188599)::geography, 'Av. Regional por Calle 17A Sur calzada oriental, sentido sur - norte', 'velocidad', 0, null, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.582832, 6.188599)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.576533, 6.220624)::geography, 'Avenida Regional por Calle 18, calzada oriental, sentido sur - norte', 'velocidad', 0, 80, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.576533, 6.220624)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.565254, 6.222488)::geography, 'Carrera 38 por Calle 19 calzada occidental, sentido norte - sur', 'velocidad', 180, 50, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.565254, 6.222488)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.602869, 6.243754)::geography, 'Avenida 80 por Calle 35 calzada occidental, sentido norte - sur', 'velocidad', 180, 50, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.602869, 6.243754)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.560771, 6.189844)::geography, 'Carrera 25 por Calle 9A Sur sentido sur - norte', 'velocidad', 0, 60, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.560771, 6.189844)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.576688, 6.220645)::geography, 'Av. Regional por Calle 18 calzada occidental, sentido sur - norte', 'velocidad', 0, 80, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.576688, 6.220645)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.580176, 6.220232)::geography, 'Av. Guayabal (vía arteria) por Calle 17 calzada oriental, sentido sur - norte', 'velocidad', 0, 50, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.580176, 6.220232)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.589245, 6.277602)::geography, 'Avenida 80 por Calle 76 calzada occidental, sentido norte - sur', 'velocidad', 180, 50, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.589245, 6.277602)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.5796, 6.2224)::geography, 'Avenida Guayabal calzada occidental (vía arteria) por Calle 20 , sentido norte - sur', 'velocidad', 180, 60, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.5796, 6.2224)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.580056, 6.20217)::geography, 'Autopista Sur por Calle 4 Sur, calzada occidental (vía distribuidora), sentido norte - sur', 'velocidad', 180, null, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.580056, 6.20217)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.574997, 6.212694)::geography, 'Calle 10 por Carrera 43F calzada norte, sentido occidente - oriente', 'velocidad', 90, 60, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.574997, 6.212694)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.568393, 6.209746)::geography, 'Calle 10 por Carrera 40 sentido occidente - oriente', 'velocidad', 90, 60, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.568393, 6.209746)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.595306, 6.269188)::geography, 'Avenida 80 por Calle 55 calzada oriental, sentido sur - norte', 'velocidad', 0, 50, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.595306, 6.269188)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.570035, 6.231443)::geography, 'Carrera 43A por Calle 31 calzada occidental, sentido norte - sur', 'velocidad', 180, 60, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.570035, 6.231443)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.589147, 6.207326)::geography, 'Avenida 80 por Carrera 65 calzada oriental, sentido sur - norte', 'velocidad', 0, 60, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.589147, 6.207326)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.575846, 6.218205)::geography, 'Carrera 48 por Calle 16A calzada occidental, sentido norte - sur', 'velocidad', 180, 50, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.575846, 6.218205)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.597072, 6.238947)::geography, 'Calle 33 por Carrera 76 calzada sur, sentido occidente - oriente', 'velocidad', 90, 60, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.597072, 6.238947)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.570145, 6.2897)::geography, 'Carrera 65 por Calle 95 calzada occidental, sentido norte - sur', 'velocidad', 180, 60, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.570145, 6.2897)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.591936, 6.222447)::geography, 'Carrera 70 por Calle 19 calzada oriental, sentido sur-norte', 'velocidad', 0, 60, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.591936, 6.222447)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.572341, 6.258198)::geography, 'Calle 57 por Carrera 57, sentido norte - sur (CAI Minorista)', 'velocidad', 180, 60, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.572341, 6.258198)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.583637, 6.226311)::geography, 'Carrera 65 por Calle 25 calzada oriental, sentido sur - norte', 'velocidad', 0, 60, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.583637, 6.226311)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.562689, 6.255434)::geography, 'Carrera 48 por Calle 58 sentido norte - sur', 'velocidad', 180, 60, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.562689, 6.255434)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.566521, 6.244673)::geography, 'Carrera 45 por Calle 46 calzada oriental, sentido sur - norte', 'velocidad', 0, 60, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.566521, 6.244673)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.586144, 6.206407)::geography, 'Carrera 52 por Calle 2 Sur calzada oriental, sentido sur - norte', 'velocidad', 0, 60, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.586144, 6.206407)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.589941, 6.197385)::geography, 'Carrera 52 por Calle 12 Sur calzada oriental, sentido sur - norte', 'velocidad', 0, 60, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.589941, 6.197385)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.573317, 6.276602)::geography, 'Carrera 65 por Calle 80 calzada occidental, norte - sur', 'velocidad', 180, 60, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.573317, 6.276602)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.59194, 6.223103)::geography, 'Carrera 70 por Calle 19 calzada occidental, sentido norte - sur', 'velocidad', 180, 60, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.59194, 6.223103)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.580725, 6.255948)::geography, 'Calle 50 por Carrera 65 calzada norte, sentido oriente - occidente', 'velocidad', 270, 60, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.580725, 6.255948)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.583422, 6.248214)::geography, 'Carrera 65 por Calle 44 sentido sur - norte', 'velocidad', 0, null, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.583422, 6.248214)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.556563, 6.261714)::geography, 'Calle 66/Calle 67 por Carrera 45 calzada sur, sentido occidente - oriente', 'velocidad', 90, 60, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.556563, 6.261714)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.58931, 6.239261)::geography, 'Avenida 33 por Carrera 66B calzada norte, sentido oriente - occidente', 'velocidad', 270, null, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.58931, 6.239261)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.570855, 6.209578)::geography, 'Carrera 43 A por Calle 9 calzada oriental, sentido sur - norte', 'velocidad', 0, null, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.570855, 6.209578)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.582868, 6.259885)::geography, 'Calle 55 por Carrera 67B, sentido occidente - oriente', 'velocidad', 90, 60, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.582868, 6.259885)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.569815, 6.186064)::geography, 'Carrera 34 por Calle 16 A Sur, sentido norte - sur', 'velocidad', 180, 60, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.569815, 6.186064)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.582668, 6.18962)::geography, 'Carrera 49 por Calle 17 Sur, sentido sur - norte', 'velocidad', 0, 80, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.582668, 6.18962)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.644709, 6.279011)::geography, 'Km 7 +300 Vía Túnel de Occidente calzada sur, sentido occidente - oriente', 'velocidad', 90, 60, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.644709, 6.279011)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.645019, 6.279099)::geography, 'Km 7 +300 Vía Túnel de Occidente calzada norte, sentido oriente - occidente', 'velocidad', 270, 60, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.645019, 6.279099)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.56601, 6.195643)::geography, 'Radar La Visitación (Carrera 32 x Calle 5 Sur), sentido sur', 'velocidad', 180, 60, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.56601, 6.195643)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.578398, 6.196922)::geography, 'Radar La Aguacatala (Carrera 48 x Calle 10 Sur)', 'velocidad', null, 60, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.578398, 6.196922)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.574606, 6.231349)::geography, 'Radar Punto Clave (Carrera 48 x Calle 29)', 'velocidad', null, 60, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.574606, 6.231349)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.576402, 6.210951)::geography, 'Radar Politécnico JIC (Carrera 48 x Calle 7)', 'velocidad', null, 60, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.576402, 6.210951)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.58005, 6.249763)::geography, 'Radar La Macarena (Autopista Sur x Calle 44A)', 'velocidad', 193, 80, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.58005, 6.249763)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.569993, 6.277471)::geography, 'Radar Barrio Caribe / Terminal del Norte I (Avenida Regional x Calle 77)', 'velocidad', 193, 80, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.569993, 6.277471)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.568468, 6.292111)::geography, 'Radar Prodenvases (Carrera 64C x Calle 97A)', 'velocidad', 198, 80, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.568468, 6.292111)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.578181, 6.264378)::geography, 'Radar Vivero Universidad Nacional (Carrera 65 x Calle 58)', 'velocidad', null, 60, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.578181, 6.264378)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.575589, 6.271337)::geography, 'Radar CC Florida (Carrera 65 x Calle 72)', 'velocidad', null, 60, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.575589, 6.271337)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.586398, 6.215575)::geography, 'Radar Terminal Sur (Carrera 65 x Calle 8B)', 'velocidad', null, 60, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.586398, 6.215575)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.591565, 6.225806)::geography, 'Radar Aeroparque (Carrera 70 x Calle 25)', 'velocidad', null, 60, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.591565, 6.225806)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.596122, 6.21286)::geography, 'Radar Las Américas (Diagonal 75B x Calle 2A)', 'velocidad', null, 60, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.596122, 6.21286)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.587162, 6.204535)::geography, 'Radar Puente Av. Guayabal con Av. 80 (IVESUR)', 'velocidad', null, 60, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.587162, 6.204535)::geography, 15));
insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)
select st_makepoint(-75.5703, 6.276098)::geography, 'Radar Barrio Caribe II / Terminal del Norte II (Avenida Regional x Calle 77)', 'velocidad', 193, 80, 'sin_confirmar', 'oficial', 'validada'
where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(-75.5703, 6.276098)::geography, 15));
