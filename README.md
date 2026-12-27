# VialSecure — mapa de fotodetección, asistente y Código de Tránsito

![React Native](https://img.shields.io/badge/React%20Native-Expo-000020?logo=expo&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%C2%B7%20RLS-3ecf8e?logo=supabase&logoColor=white)
![MapLibre](https://img.shields.io/badge/MapLibre-GL-%23396cb0?logo=maplibre&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-green)

**VialSecure** es el nombre del proyecto (internamente, Conductor v3; el paquete y el `slug` siguen
siendo `conductor-app`). App móvil (React Native + Expo) para Medellín. Tres pestañas:

- **Mapa:** íconos de cámara; al tocar uno aparece su ficha (límite, sentido, origen, confirmaciones,
  señalización). Modo conducción con avisos antes de cada punto. Reporte y validación por la comunidad.
- **Asistente:** chat local que entiende narraciones ("me chocaron"), busca por tema, palabra o número
  de artículo y responde citando el Código. Funciona sin conexión. Desde ahí se abre el lector completo.
- **Perfil:** cuenta y ajustes (voz, vibración, anticipación del aviso, permisos).

Casos, abogados y ayuda urgente están en pausa (código en `archive/`).

## Requisitos importantes

- **No funciona en Expo Go.** MapLibre y la ubicación en segundo plano son nativos: necesitas un
  *development build* (`npx expo prebuild` + `npx expo run:android`, o EAS Build).
- **iOS:** para avisar con la app cerrada, el usuario debe conceder la ubicación "Siempre".
- Cambia `com.conductor.app` (en `app.json`) por tu identificador antes de publicar.

## Puesta en marcha

**Proyecto en la nube:** `VialSecure` (ref `nqrgihblkwzejldgehqm`, región `us-east-1`) está vinculado con
`supabase link`. Las migraciones `0001`–`0004` ya están aplicadas y cargan los **60 puntos** y los **169 artículos**
del Código de 2007. El `.env` local apunta a la nube; no cargues `supabase/seed.sql`, que es de prueba.

**Auth en la nube:** el registro tiene la confirmación de correo desactivada (`mailer_autoconfirm=true`) porque
el SMTP por defecto de Supabase no entrega correos a usuarios externos; así `signUp` devuelve sesión de una vez y
el trigger crea el perfil. `site_url` apunta a <https://vialsecure-one.vercel.app>. Para exigir confirmación de
correo haría falta configurar un SMTP propio.

1. Crea un proyecto en Supabase; copia `.env.example` a `.env` (URL y anon key).
2. En el SQL Editor ejecuta, en orden: `supabase/migrations/0001_init.sql` y `0002_reportes_y_validacion.sql`.
   (`0003_asistente.sql` solo hace falta para la variante servidor, que no está conectada.)
3. Carga los **puntos de cámaras** (ver "Datos").
4. `npm install --legacy-peer-deps` y `npx expo run:android`.
   El asistente no necesita servidor ni secretos: usa el Código que viene en la app.

## Web y APK

- **Web (Vercel):** <https://vialsecure-one.vercel.app> (cuenta personal `herazopsantiago-6389`). El mismo código corre en web con
  `react-native-web` y un mapa MapLibre GL JS (`src/features/map/MapCanvas.web.tsx`); en Android/iOS
  se usa MapLibre Native (`MapCanvas.tsx`). `vercel.json` ejecuta
  `npx expo export --platform web` y publica `dist/` con rewrites SPA. Las variables
  `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_ANON_KEY` están configuradas en el proyecto
  de Vercel (`herazopsantiago-6389s-projects/vialsecure`).
- **APK Android y autoactualización:** workflow `.github/workflows/android-apk.yml` (`workflow_dispatch`
  o tags `v*`). Usa Node 22, JDK 17 y el SDK preinstalado del runner (instala `platforms;android-37.0`,
  `build-tools;37.0.0` y `ndk;27.1.12297006`), corre `npm ci --legacy-peer-deps`,
  `npx expo prebuild --platform android --clean --no-install` y
  `./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a` (solo `arm64-v8a`: el plan
  gratuito de Supabase limita cada archivo a 50 MB y un APK con dos ABI pesa ~67 MB). El workflow calcula
  `versionName`/`versionCode` (vía `app.config.js`), sube el APK al bucket público **`apk`** de
  Supabase Storage y registra la versión en la tabla **`apk_releases`** (migración `0004`). Usa los
  secretos `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY`
  en GitHub Actions. El APK se descarga desde
  `https://nqrgihblkwzejldgehqm.supabase.co/storage/v1/object/public/apk/vialsecure-<versionCode>.apk`.

  La app Android (`src/features/update/`) revisa sola al abrirse (y desde **Perfil → Buscar
  actualización**), compara el `versionCode` instalado (`expo-application`) contra la última versión
  activa, descarga el APK con progreso, verifica su **SHA-256** y abre el instalador de Android con
  `expo-intent-launcher` y el `contentUri` de `expo-file-system` (requiere el permiso
  `REQUEST_INSTALL_PACKAGES`). Android siempre pide confirmación para instalar el APK.
  El APK release se firma con la keystore de debug de Expo (instalable, pero no apta para Play Store;
  falta generar una keystore propia). La cuota de artifacts de GitHub Actions está llena, por eso se
  usa Supabase Storage y no `upload-artifact`.

## Mapa (abierto, sin API key)

MapLibre + estilo de **OpenFreeMap** (datos de OpenStreetMap): sin registro, sin API key, sin límites
de uso. Solo exige atribución, que MapLibre muestra sola (no la ocultes). El servicio público se ofrece
"tal cual": la URL vive en `src/lib/mapStyle.ts` para poder cambiarla (otro estilo, o uno propio con PMTiles).

Los íconos (`assets/map/`) se generan con `npm run iconos` (oficial = ámbar, confirmado = azul, pendiente = gris).

## Avisos (`src/features/alerts/`)

- **Por tiempo, no por metros fijos:** distancia = velocidad × segundos, con mínimo y máximo. A 50 km/h, 20 m son
  1,4 s y el GPS ya se equivoca 5-10 m: llega tarde. "Normal" avisa a ~200 m y de nuevo a ~80 m
  (Medellín señaliza a 200 y 100 m). Hay "Más temprano" y "Más tarde" en Perfil.
- Solo avisa de puntos **adelante** y en el **sentido** vigilado; no avisa a pie, detenido, con GPS impreciso
  ni sin rumbo válido. No depende de internet (usa los puntos guardados en el teléfono).
- Con la app abierta: voz, vibración y banner. Con la app cerrada: tarea en segundo plano + notificación.
- La voz se calienta en silencio al abrir la app y se mide su latencia real: el disparo se adelanta lo que el carro
  avanza hasta que empieza a sonar, y se programa la locución para que suene en el hito (300 m / 120 m) y no después.
- Se llaman "puntos de fotodetección", no "cámaras": en Medellín los equipos rotan.

## Reportar y validar (`supabase/migrations/0002_*.sql`)

- Nuevo punto → **pendiente**, no avisa hasta que **3 conductores distintos** lo confirmen; con 3 "no la vi" se rechaza.
- Punto oficial → nunca se elimina por votos; con 5+ "no la vi" se marca `needs_review`.
- Un voto por persona y punto, a menos de 150 m, máximo 30 reportes/24 h; un reporte a <30 m de un punto existente
  cuenta como voto. Solo se reporta con el vehículo detenido. El cliente no puede insertar reportes directo.

## Asistente (`src/lib/asistente.ts`)

Funciona **en el teléfono, sin red ni API keys**. La conversación no se envía a ningún servidor.

- Detecta el tema con raíces de palabras: "me chocaron", "choqué", "me pusieron una fotomulta",
  "se llevaron mi moto a los patios". Las raíces ambiguas ("pare", "moto", "seguro") exigen la palabra completa.
- Cada tema cita primero un grupo curado de artículos (choque → 143, 144, 148; velocidad → 106, 107, 74);
  si no alcanzan, busca por palabras. Las definiciones solo se citan si se piden.
- Busca por tema, por palabras o por número de artículo ("106" abre el artículo directo).
- Responde con orientación, una pregunta de seguimiento y tarjetas a los artículos citados.
- Las respuestas cortas heredan el tema anterior: a "¿cuál es el límite de velocidad?" + "fue en carretera"
  responde con el límite del artículo 107 (80 km/h en el texto de 2007) y cita 106, 107 y 74.
- No repite la última pregunta si el usuario acaba de responderla; al empezar una conversación nueva,
  la vista vuelve arriba para dejar visible el aviso de texto histórico.
- `src/features/assistant/api.ts` es un adaptador local con la misma forma de respuesta que usaba la
  versión servidor, para no acoplar la pantalla al motor.

La variante con Claude sigue en `supabase/functions/asistente/` (migración `0003`, pruebas Deno), pero
**no está conectada**. Para usarla haría falta cargar el texto real del Código y configurar
`ANTHROPIC_API_KEY`; con datos de prueba la función se niega a responder. La app ya no la llama.

Límite conocido: la búsqueda local es por palabras clave, no semántica.

## Datos

- **Puntos de cámaras:** `supabase/camaras-medellin.csv` trae **60 puntos Operando** en Medellín: las **41 de la
  ANSV** (corte 2026-12-14), **5 de la capa operativa de la Alcaldía** que no tenían coincidencia ANSV (La Iguana,
  Mall Campestre, Tugo y el Túnel de Occidente en ambos sentidos) y los **14 radares fijos** de la hoja `Radares` del
  mismo Excel. Las 5 de la Alcaldía usan identificadores `ALC-*` y los radares `RAD-<ID de la hoja>`; el CSV conserva
  `codigo_unico`, tecnología, `sentido_grados`, `nombre_alcaldia`, `limite_fuente`, `estado_mapa_publico`,
  `senalizacion_puntos`, `senalizacion_senales` y `observacion` para trazabilidad. Los **límites de velocidad** salen
  de la capa oficial de la Alcaldía (`Base de datos de fotodetección Medellín.xlsx`): 36 puntos a 60 km/h, 12 a
  50 km/h y 7 a 80 km/h; 5 puntos Operando no tienen límite verificado y el aviso omite la velocidad en ese caso.
  Los 14 radares no publican sentido: se infirió el rumbo de la calzada OSM cuando es de un solo sentido (5 casos,
  p. ej. Avenida Regional sur) y se dejó nulo en los otros 9 para no perder avisos en vías de doble sentido. No hay
  duplicados: el radar más cercano a una cámara existente queda a 236 m (IVESUR) y el par Barrio Caribe 12/1201,
  a 156 m entre sí, corresponde a Terminal del Norte I/II sobre la calzada sur de Avenida Regional.
  Ojo: La Iguana, Mall Campestre y Tugo figuran `Inactiva` en el mapa público, y los túneles aparecen como
  "Autorizada instalar" en la ANSV; se incluyen porque la capa operativa de la Alcaldía los marca `OPERANDO`.
  La hoja `Ubicación exacta` del Excel del 2026-12-17 validó los **41 rumbos ANSV** (coinciden al grado) y
  recomendó coordenadas de la capa de la Alcaldía para **9 puntos**; el CSV adoptó esos ajustes de 5–22 m.
  Quedan **9 cámaras `Revisar`**, **3 `Sin contraste`** y **1 `Parcial`** a la espera de verificación en campo;
  no se cambiaron sus rumbos porque el sentido ANSV es el de la autorización. El mapa público rotula los 14
  radares como "Radar portátil" y la capa oficial como "radar estático": se cargan como puntos fijos de despliegue.
  `supabase/seed-camaras.sql` es el SQL generado con
  `npm run --silent import:camaras -- supabase/camaras-medellin.csv > supabase/seed-camaras.sql`. Solo se cargan puntos **Operando**: las
  "Autorizada instalar" de la ANSV aún no operan y las vencidas no deben alertar. El mapa es público, pero los términos de la
  ANSV restringen la redistribución: revisa la licencia antes de publicar la app con estos datos.
  Para otra ciudad, llena `supabase/camaras-plantilla.csv` y corre
  `npm run --silent import:camaras -- puntos.csv > supabase/seed-camaras.sql`. Valida rangos y no duplica a <15 m.
  `supabase/seed.sql` es de **prueba** (ficticio): no lo cargues en producción.
- **Código de Tránsito:** está cargado el texto real consolidado de la Secretaría del Senado **al 22 de junio de 2007**
  (169 artículos; se excluyó el 128, declarado inexequible). Es una versión **histórica**: no incluye la Ley 1383 de
  2010 ni reformas posteriores, y la app lo advierte en el asistente y en el lector.
  Para reemplazarlo por la versión vigente:
  `npm run import:codigo -- texto.txt --ley "Ley 769 de 2002" --fuente "..." --actualizado AAAA-MM-DD`.
  Añade `--historico` solo si es una versión anterior y `--exclude 128` para omitir artículos inexequibles.
  No descarga nada a propósito: las compilaciones con "notas de vigencia" suelen reservar derechos sobre esas notas.
  La ley de 2002 está **modificada** por normas posteriores: usa un texto consolidado vigente y haz que un abogado lo revise.

## Verificación

`npm run typecheck` · `npm test` (**88 pruebas**: motor de alertas, derivación de velocidad/rumbo desde el GPS,
fichas, importadores, contenido del Código, temas y respuestas del asistente local, y comparación/formato de
versiones del APK) · `npm run test:db` (migraciones y reglas de validación/antifraude/búsqueda/
permisos en un PostgreSQL con PostGIS real) · `npm run test:deno` (la variante servidor contra un Supabase falso y
un Claude simulado; requiere Deno y no la usa la app).

**Verificado:** tipos, lint, bundle de Android (export), proyecto nativo (permisos y plugins), migraciones y reglas
en Postgres real, motor de alertas con simulaciones, asistente local con 76 pruebas y contenido del Código sin
pies de página ni artículos inexequibles. Varias pruebas se comprobaron rompiendo el código a propósito.

**Verificado en Supabase en la nube (2026-12-17):** migraciones `0001`–`0004`, 60 cámaras oficiales, 169 artículos
del Código, RPC `cameras_nearby` autenticado devolviendo 60 puntos y rechazo a `anon` con 401. Bucket público `apk`
con subida y descarga pública de prueba; `apk_releases` rechaza a `anon` con 401. Usuarios temporales
creados y eliminados en las pruebas.

**APK publicado en Supabase (2026-12-17):** versión **1.0.6 (build 1006)**, `vialsecure-1006.apk`, **45.307.511 bytes**
(~43,2 MiB), SHA-256 `9b48fe7160fe40abb77e807be8f669f594ad86737bb0812be63ad562073f5285`, descargable en
<https://nqrgihblkwzejldgehqm.supabase.co/storage/v1/object/public/apk/vialsecure-1006.apk>. La consulta autenticada
a `apk_releases` devuelve esa versión. El APK se compila solo para `arm64-v8a` porque el plan gratuito de Supabase
limita cada archivo a 50 MB (el build con dos ABI pesaba 67 MB y Storage respondió 413). Desinstalada la app local
1.0.0 del Vivo V2109 e instalada esta versión publicada (misma firma debug de Expo); la app abre en la pantalla de
inicio de sesión sin fallos. Queda pendiente probar en el teléfono el flujo completo de una actualización a un
`versionCode` mayor.

**Verificado en web (2026-12-17):** export estático con `npx expo export --platform web`, login real
contra Supabase nube, mapa con los 60 puntos y ficha al tocar un marcador en Chromium (Playwright),
tanto en local como en <https://vialsecure-one.vercel.app> (usuario temporal creado y eliminado). El proyecto anterior en el equipo `maisonpastrana` fue eliminado.
`maplibre-gl` está fijado en 5.24.2 para evitar el problema del worker de la v6 en web.

**NO verificado (requiere dispositivo o servicios reales):** el aspecto real en pantalla de esta versión; MapLibre y
la ubicación en segundo plano en teléfonos reales; la voz `es-CO`; la variante servidor con Claude (solo simulada).

## Pendiente

- Cargar los puntos oficiales reales y el **texto vigente** del Código (hoy está el consolidado de 2007); revisión legal del contenido.
- Calibrar las distancias con pruebas de manejo; probar el asistente con preguntas reales y medir su precisión.
- Moderación de `needs_review` y de puntos rechazados (hoy solo se marcan).
- Reputación de usuarios; embeddings para el asistente; notificaciones push remotas si se quieren.
