-- ============================================================
-- DATOS DE PRUEBA — SOLO PARA DESARROLLO LOCAL.
-- Las cámaras de abajo son FICTICIAS (coordenadas inventadas en Medellín)
-- para poder probar el mapa y el flujo de planes. NO son cámaras reales
-- y no deben cargarse en producción.
-- ============================================================

insert into public.cameras (location, address, camera_type, status, signage_reported, certification_verified, operator_licensed)
values
  (st_makepoint(-75.5700, 6.2500)::geography, '[PRUEBA] Punto A', 'velocidad', 'sin_confirmar', false, null, null),
  (st_makepoint(-75.5900, 6.2400)::geography, '[PRUEBA] Punto B', 'semaforo',  'activa',        true,  true, null);

-- Abogado ficticio de turno, para probar el escalamiento urgente.
insert into public.lawyers (full_name, license_number, specialties, is_on_call)
values ('[PRUEBA] Abogado de turno', 'TP-0000', '{transito,siniestros}', true);

-- Contenido neutro (sin afirmaciones legales) para ver la pestaña Aprende.
insert into public.education_content (title, body, driver_types, topic, published_at)
values ('Bienvenido a la app',
        'Aquí irá contenido corto y revisado por abogados sobre tus derechos como conductor.',
        '{}', 'general', now());
