#!/usr/bin/env bash
# Deja vigentes otra vez los casos de demostración.
#
#   ssh oracle '~/alertas-demo/renovar.sh'
#
# Los casos de `tools/datos-demo.sh` se difunden 24 horas (12 la de Caro, que no
# es familiar) desde que se firmaron, y el planificador los marca vencidos al
# cumplirse el plazo. Correr esto la mañana de la exposición los vuelve a dejar
# difundiéndose con su plazo completo.
#
# Solo toca las denuncias de las cuentas `@demo.bo`: un caso que se cree en vivo
# durante la exposición sigue su curso. Y deja vencida la de Caro sobre su padre,
# que existe justamente para mostrar una alerta vencida: es la única cuyo plazo
# terminó a la hora de la firma.
set -euo pipefail
cd "$(dirname "$0")"

# Nunca contra producción: esta base solo existe en la pila de demostración.
if [ "$(basename "$PWD")" != alertas-demo ]; then
  echo "Este guion es solo para ~/alertas-demo, no para $PWD." >&2
  exit 2
fi

sudo docker compose exec -T demo-db sh -c \
  'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -At' <<'SQL'
WITH renovadas AS (
  UPDATE denuncias d
     SET estado = 'ACTIVA',
         expira_en = now() + CASE WHEN dj.vinculo_declarado = 'TERCERO_NO_FAMILIAR'
                                  THEN interval '12 hours'
                                  ELSE interval '24 hours' END
    FROM declaraciones_juradas dj, users u
   WHERE dj.denuncia_id = d.id
     AND dj.tipo = 'original'
     AND u.id = d.denunciante_id
     AND u.email LIKE '%@demo.bo'
     AND d.estado IN ('ACTIVA', 'CADUCADA')
     AND d.expira_en - dj.firmada_en > interval '1 hour'
  RETURNING d.id
)
SELECT 'Casos de demostración vigentes otra vez: ' || count(*) FROM renovadas;
SQL
