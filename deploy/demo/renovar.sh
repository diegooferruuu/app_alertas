#!/usr/bin/env bash
# Deja la demostración lista para mostrarse.
#
#   ssh oracle '~/alertas-demo/renovar.sh'
#   ssh oracle '~/alertas-demo/renovar.sh otro@correo'
#
# Hace dos cosas, en una sola transacción:
#
# 1. Borra la cuenta de pruebas: la del carnet `CI_PRUEBAS` (el de Diego, con el
#    que se registra en vivo), con todo su rastro. Así el registro del documento
#    se puede mostrar otra vez: sin esto, el carnet choca con la unicidad de
#    `ci_hash` («este documento ya está registrado en otra cuenta») y el correo
#    con la de `email`. Si se pasa un correo, también borra la cuenta que lo
#    tenga, aunque no haya llegado a registrar el documento (un ensayo que se
#    cortó en el OCR deja la cuenta con el correo, pero sin carnet).
#
# 2. Vuelve a poner en difusión los casos de `tools/datos-demo.sh`, que se
#    difunden 24 horas (12 el de Caro, que no es familiar) desde que se firmaron;
#    el planificador los marca vencidos al cumplirse el plazo.
#
# El paso 2 solo toca las denuncias de las cuentas `@demo.bo` que siguen
# difundiéndose o vencieron, incluidas las que se hayan creado en un ensayo con
# esas cuentas. No reabre una cerrada («La encontramos») ni una invalidada («Esta
# denuncia es falsa»), ni borra la falta que esta deja: para volver al punto de
# partida está `cargar.sh`. Y deja vencida la de Caro sobre su padre, que existe
# justamente para mostrar una alerta vencida: es la única cuyo plazo terminó a la
# hora de la firma (si en un ensayo se la volvió a mostrar, ya no lo es).
set -euo pipefail
cd "$(dirname "$0")"

# Nunca contra producción: esta base solo existe en la pila de demostración, y el
# paso 1 desactiva los disparadores de solo inserción para poder borrar.
if [ "$(basename "$PWD")" != alertas-demo ]; then
  echo "Este guion es solo para ~/alertas-demo, no para $PWD." >&2
  exit 2
fi

CI_PRUEBAS=${CI_PRUEBAS:-8737666}
CORREO_PRUEBAS=${1:-}

if ! [[ "$CI_PRUEBAS" =~ ^[0-9]{5,12}$ ]]; then
  echo "CI_PRUEBAS tiene que ser un número de carnet, solo dígitos." >&2
  exit 2
fi
if [ -n "$CORREO_PRUEBAS" ]; then
  if ! [[ "$CORREO_PRUEBAS" =~ ^[^@[:space:]]+@[^@[:space:]]+$ ]]; then
    echo "«$CORREO_PRUEBAS» no es un correo." >&2
    exit 2
  fi
  if [[ "${CORREO_PRUEBAS,,}" == *@demo.bo ]]; then
    echo "Las cuentas @demo.bo son las de la demostración: este guion no las borra." >&2
    exit 2
  fi
fi

# El mismo resumen que calcula el servidor (`hashDeDocumento`): SHA-256 del
# número solo, porque el carnet de pruebas no tiene complemento.
CI_HASH=$(printf '%s' "$CI_PRUEBAS" | sha256sum | cut -d' ' -f1)

sudo docker compose exec -T -e CI_HASH="$CI_HASH" -e CORREO="$CORREO_PRUEBAS" demo-db sh -c \
  'psql -q -v ON_ERROR_STOP=1 -v ci_hash="$CI_HASH" -v correo="$CORREO" -U "$POSTGRES_USER" -d "$POSTGRES_DB" -At' <<'SQL'
BEGIN;

-- 1. La cuenta de pruebas y todo su rastro.
--
-- Lo mismo que `limpiar_usuarios` de `tools/datos-demo.sh`, por los dos caminos:
-- por cuenta y por hash del documento. Una cuenta eliminada desde la app sigue
-- aquí con su carnet (solo se borran sus datos personales), y también se va. Las
-- denuncias sobre ese carnet se van aunque las haya presentado otra cuenta.
CREATE TEMP TABLE pruebas_cuentas ON COMMIT DROP AS
  SELECT id, email FROM users
   WHERE ci_hash = :'ci_hash'
      OR (:'correo' <> '' AND lower(email) = lower(:'correo'));

CREATE TEMP TABLE pruebas_hashes ON COMMIT DROP AS
  SELECT ci_hash FROM users
   WHERE id IN (SELECT id FROM pruebas_cuentas) AND ci_hash IS NOT NULL
  UNION SELECT :'ci_hash';

CREATE TEMP TABLE pruebas_denuncias ON COMMIT DROP AS
  SELECT id FROM denuncias
   WHERE denunciante_id IN (SELECT id FROM pruebas_cuentas)
      OR ci_hash_persona_buscada IN (SELECT ci_hash FROM pruebas_hashes);

-- Si por un error de dedo el carnet o el correo fueran los de una cuenta de la
-- demostración, se para aquí y el ROLLBACK no deja nada a medias.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pruebas_cuentas WHERE email LIKE '%@demo.bo') THEN
    RAISE EXCEPTION 'El carnet o el correo de pruebas son de una cuenta @demo.bo: no se borra nada.';
  END IF;
END $$;

SELECT 'Cuenta de pruebas: ' || CASE count(*) WHEN 0 THEN 'no había ninguna'
                                               ELSE count(*) || ' borrada(s)' END
  FROM pruebas_cuentas;
SELECT 'Denuncias de la cuenta de pruebas o sobre su carnet, borradas: ' || count(*)
  FROM pruebas_denuncias;

-- Declaraciones, prolongaciones, cierres, faltas, claves y moderación son de solo
-- inserción, y un disparador lo impone. Se desactivan solo aquí y dentro de esta
-- transacción: si algo falla, el ROLLBACK los deja activos. La cadena de hashes
-- es global, así que borrar una declaración deja un hueco si después de ella se
-- firmó otra; nada de la app recorre la cadena entera, y cada constancia sigue
-- verificándose sola.
ALTER TABLE declaraciones_juradas DISABLE TRIGGER trg_declaraciones_solo_insercion;
ALTER TABLE prolongaciones DISABLE TRIGGER trg_prolongaciones_solo_insercion;
ALTER TABLE cierres DISABLE TRIGGER trg_cierres_solo_insercion;
ALTER TABLE faltas DISABLE TRIGGER trg_faltas_solo_insercion;
ALTER TABLE claves_dispositivo DISABLE TRIGGER trg_claves_dispositivo_solo_insercion;
ALTER TABLE reportes_contenido DISABLE TRIGGER trg_reportes_contenido_solo_insercion;
ALTER TABLE ocultamientos_contenido DISABLE TRIGGER trg_ocultamientos_contenido_solo_insercion;

DELETE FROM solicitudes_constancia
 WHERE solicitante_id IN (SELECT id FROM pruebas_cuentas)
    OR denuncia_id IN (SELECT id FROM pruebas_denuncias);
DELETE FROM ocultamientos_contenido
 WHERE denuncia_id IN (SELECT id FROM pruebas_denuncias);
DELETE FROM reportes_contenido
 WHERE usuario_id IN (SELECT id FROM pruebas_cuentas)
    OR denuncia_id IN (SELECT id FROM pruebas_denuncias);
DELETE FROM cierres
 WHERE ci_hash_denunciante IN (SELECT ci_hash FROM pruebas_hashes)
    OR ci_hash_persona_buscada IN (SELECT ci_hash FROM pruebas_hashes)
    OR denuncia_id IN (SELECT id FROM pruebas_denuncias);
DELETE FROM faltas
 WHERE usuario_id IN (SELECT id FROM pruebas_cuentas)
    OR denuncia_id IN (SELECT id FROM pruebas_denuncias);
DELETE FROM declaraciones_juradas
 WHERE usuario_id IN (SELECT id FROM pruebas_cuentas)
    OR denuncia_id IN (SELECT id FROM pruebas_denuncias);
DELETE FROM prolongaciones
 WHERE usuario_id IN (SELECT id FROM pruebas_cuentas)
    OR denuncia_id IN (SELECT id FROM pruebas_denuncias);
DELETE FROM claves_dispositivo WHERE usuario_id IN (SELECT id FROM pruebas_cuentas);
DELETE FROM documentos_bloqueados
 WHERE usuario_id IN (SELECT id FROM pruebas_cuentas)
    OR ci_hash IN (SELECT ci_hash FROM pruebas_hashes);

-- Las denuncias se van con sus emisiones, entregas, fotos y usos del canal; la
-- cuenta, con sus dispositivos y sesiones.
DELETE FROM denuncias WHERE id IN (SELECT id FROM pruebas_denuncias);
DELETE FROM users WHERE id IN (SELECT id FROM pruebas_cuentas);

ALTER TABLE declaraciones_juradas ENABLE TRIGGER trg_declaraciones_solo_insercion;
ALTER TABLE prolongaciones ENABLE TRIGGER trg_prolongaciones_solo_insercion;
ALTER TABLE cierres ENABLE TRIGGER trg_cierres_solo_insercion;
ALTER TABLE faltas ENABLE TRIGGER trg_faltas_solo_insercion;
ALTER TABLE claves_dispositivo ENABLE TRIGGER trg_claves_dispositivo_solo_insercion;
ALTER TABLE reportes_contenido ENABLE TRIGGER trg_reportes_contenido_solo_insercion;
ALTER TABLE ocultamientos_contenido ENABLE TRIGGER trg_ocultamientos_contenido_solo_insercion;

-- 2. Los casos de demostración, difundiéndose otra vez con su plazo completo.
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

COMMIT;
SQL
