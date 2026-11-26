#!/usr/bin/env bash
# Reemplaza la base de la demo por un volcado hecho en el Mac.
#
#   ssh oracle '~/alertas-demo/cargar.sh ~/alertas-demo/datos-demo.dump'
#
# El volcado sale de una base local preparada con `tools/datos-demo.sh` (ver
# `LEEME.md`). Ese guion solo corre contra una máquina de desarrollo, y así se
# queda: los datos se arman en el Mac y aquí solo se cargan.
#
# Borra la base de la demo entera antes de cargar. La de producción no la ve:
# vive en otra pila, con otro volumen.
set -euo pipefail
cd "$(dirname "$0")"

if [ "$(basename "$PWD")" != alertas-demo ]; then
  echo "Este guion es solo para ~/alertas-demo, no para $PWD." >&2
  exit 2
fi
volcado=${1:?Uso: ./cargar.sh <volcado .dump>}
[ -s "$volcado" ] || { echo "No existe o está vacío: $volcado" >&2; exit 2; }

# Sin backend mientras se reemplaza la base: no puede emitir a medio cargar.
sudo docker compose stop demo-backend 2>/dev/null || true
sudo docker compose up -d --wait demo-db

sudo docker compose exec -T demo-db sh -c '
  psql -v ON_ERROR_STOP=1 -q -U "$POSTGRES_USER" -d postgres \
       -c "DROP DATABASE IF EXISTS \"$POSTGRES_DB\" WITH (FORCE)" \
       -c "CREATE DATABASE \"$POSTGRES_DB\" OWNER \"$POSTGRES_USER\""'
sudo docker compose exec -T demo-db sh -c \
  'pg_restore --no-owner --no-privileges --exit-on-error -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < "$volcado"

# Las migraciones no deberían encontrar nada pendiente: el volcado trae su tabla.
sudo docker compose up -d
sudo docker compose ps --format '{{.Service}}: {{.Status}}'
