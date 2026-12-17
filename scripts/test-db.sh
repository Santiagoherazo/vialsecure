#!/usr/bin/env bash
# Prueba las migraciones de Supabase contra un PostgreSQL local con PostGIS.
# Requiere postgresql + postgis instalados y permiso de superusuario (usuario postgres).
set -euo pipefail
cd "$(dirname "$0")/.."
DB=conductor_test
PSQL="psql -q -v ON_ERROR_STOP=1 -d $DB"
# Levanta el clúster local si no está corriendo (Debian/Ubuntu).
if command -v pg_ctlcluster >/dev/null && ! pg_isready -q 2>/dev/null; then
  pg_ctlcluster "$(ls /usr/lib/postgresql | sort -V | tail -1)" main start 2>/dev/null || true
  for _ in 1 2 3 4 5 6 7 8 9 10; do pg_isready -q 2>/dev/null && break; sleep 1; done
fi
run() { if [ "$(id -u)" = "0" ]; then su postgres -c "$*"; else sh -c "$*"; fi; }

run "psql -q -c 'drop database if exists $DB' -c 'create database $DB'" 2>/dev/null
for f in supabase/tests/00_supabase_stubs.sql supabase/migrations/0001_init.sql supabase/migrations/0002_reportes_y_validacion.sql supabase/migrations/0003_asistente.sql supabase/migrations/0004_apk_releases.sql supabase/tests/01_reportes.test.sql supabase/tests/02_asistente.test.sql supabase/tests/03_apk.test.sql; do
  echo ">> $f"
  run "$PSQL -f $(pwd)/$f" 2>&1 | grep -E "NOTICE|ERROR|DETAIL|CONTEXT|TODAS|PASARON" | sed -E "s#^psql:[^ ]+ ##; s#NOTICE:  ##" || true
done
