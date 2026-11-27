#!/usr/bin/env bash
# Deja la demostración como recién cargada, para mostrarla otra vez.
#
#   ssh oracle '~/alertas-demo/renovar.sh'
#   ssh oracle '~/alertas-demo/renovar.sh otro@correo'
#
# Hace tres cosas, en una sola transacción:
#
# 1. Borra la cuenta de pruebas: la del carnet `CI_PRUEBAS` (el de Diego, con el
#    que se registra en vivo), con todo su rastro. Así el registro del documento
#    se puede mostrar otra vez: sin esto, el carnet choca con la unicidad de
#    `ci_hash` («este documento ya está registrado en otra cuenta») y el correo
#    con la de `email`. Si se pasa un correo, también borra la cuenta que lo
#    tenga, aunque no haya llegado a registrar el documento (un ensayo que se
#    cortó en el OCR deja la cuenta con el correo, pero sin carnet).
#
# 2. Deshace lo que se ensayó con las cuentas `@demo.bo`. A los seis casos de
#    `tools/datos-demo.sh` les quita los cierres («Esta denuncia es falsa»,
#    «Estoy bien», «La encontramos»), las faltas y la suspensión que dejaron,
#    las prolongaciones y los reportes de contenido; y borra las denuncias que
#    esas cuentas presentaron después. Así la sanción se puede mostrar otra vez:
#    la denuncia de Ana sobre Luis vuelve a difundirse, Luis puede volver a
#    declararla falsa y Ana no arrastra la falta del ensayo, que la dejaría 7
#    días sin denunciar ni prolongar. Una denuncia nueva del ensayo, además,
#    ocuparía uno de los dos lugares de alertas a la vez de su cuenta.
#
# 3. Vuelve a poner en difusión esos casos con su plazo completo: 24 horas, 12
#    el de Daniela (Caro no es familiar). Menos el de Jorge, el padre de Caro,
#    que existe para mostrar una alerta vencida: queda vencida aunque en un
#    ensayo se la haya vuelto a mostrar.
#
# Los casos de los datos son las denuncias que se crearon junto con las cuentas
# `@demo.bo`: el guion las presenta segundos después de registrarlas. Lo que
# esas cuentas presentaron más tarde es de un ensayo.
#
# No deshace que se elimine una cuenta `@demo.bo` desde la app ni los cambios a
# sus datos: para eso está `cargar.sh`. Los pedidos de constancia y los usos del
# canal de avistamiento se quedan, porque no impiden repetir nada.
set -euo pipefail
cd "$(dirname "$0")"

# Nunca contra producción: esta base solo existe en la pila de demostración, y el
# guion desactiva los disparadores de solo inserción para poder borrar.
if [ "$(basename "$PWD")" != alertas-demo ]; then
  echo "Este guion es solo para ~/alertas-demo, no para $PWD." >&2
  exit 2
fi

CI_PRUEBAS=${CI_PRUEBAS:-8737666}
# El carnet de Jorge en `tools/datos-demo.sh`. Su alerta se reconoce por la
# persona y no por el plazo: «Volver a mostrar la alerta» se lo alarga.
CI_VENCIDA=${CI_VENCIDA:-4000004}
CORREO_PRUEBAS=${1:-}

for ci in "$CI_PRUEBAS" "$CI_VENCIDA"; do
  if ! [[ "$ci" =~ ^[0-9]{5,12}$ ]]; then
    echo "«$ci» no es un número de carnet: solo dígitos." >&2
    exit 2
  fi
done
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
# número solo, porque estos carnets no tienen complemento.
resumen() { printf '%s' "$1" | sha256sum | cut -d' ' -f1; }
CI_HASH=$(resumen "$CI_PRUEBAS")
CI_HASH_VENCIDA=$(resumen "$CI_VENCIDA")

sudo docker compose exec -T -e CI_HASH="$CI_HASH" -e CI_HASH_VENCIDA="$CI_HASH_VENCIDA" \
  -e CORREO="$CORREO_PRUEBAS" demo-db sh -c \
  'psql -q -v ON_ERROR_STOP=1 -v ci_hash="$CI_HASH" -v ci_hash_vencida="$CI_HASH_VENCIDA" -v correo="$CORREO" -U "$POSTGRES_USER" -d "$POSTGRES_DB" -At' <<'SQL'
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

-- 2. Lo que se ensayó con las cuentas de la demostración.
--
-- Los casos de los datos se presentan a los segundos de registrar las cuentas;
-- dos minutos de margen dejan fuera cualquier denuncia hecha desde un teléfono,
-- que llega después de copiar y cargar el volcado.
CREATE TEMP TABLE demo_casos ON COMMIT DROP AS
  SELECT d.id, d.estado AS estado_antes,
         d.ci_hash_persona_buscada = :'ci_hash_vencida' AS vencida
    FROM denuncias d JOIN users u ON u.id = d.denunciante_id
   WHERE u.email LIKE '%@demo.bo'
     AND d.created_at <= (SELECT max(created_at) FROM users WHERE email LIKE '%@demo.bo')
                         + interval '2 minutes';

CREATE TEMP TABLE demo_ensayadas ON COMMIT DROP AS
  SELECT d.id FROM denuncias d JOIN users u ON u.id = d.denunciante_id
   WHERE u.email LIKE '%@demo.bo'
     AND d.id NOT IN (SELECT id FROM demo_casos);

CREATE TEMP TABLE demo_todas ON COMMIT DROP AS
  SELECT id FROM demo_casos UNION SELECT id FROM demo_ensayadas;

SELECT 'Denuncias nuevas de los ensayos, borradas: ' || count(*) FROM demo_ensayadas;
SELECT 'Casos cerrados en un ensayo, reabiertos: ' || count(*)
  FROM demo_casos WHERE estado_antes IN ('INVALIDADA', 'CERRADA');

DELETE FROM solicitudes_constancia WHERE denuncia_id IN (SELECT id FROM demo_ensayadas);
DELETE FROM ocultamientos_contenido WHERE denuncia_id IN (SELECT id FROM demo_todas);
DELETE FROM reportes_contenido WHERE denuncia_id IN (SELECT id FROM demo_todas);
-- Con el cierre se va también el bloqueo de volver a denunciar a esa persona.
DELETE FROM cierres WHERE denuncia_id IN (SELECT id FROM demo_todas);
-- La suspensión de unos días se deriva de la fecha de la última falta: sin la
-- falta, no queda.
WITH borradas AS (
  DELETE FROM faltas WHERE denuncia_id IN (SELECT id FROM demo_todas) RETURNING 1
)
SELECT 'Faltas de los ensayos, borradas: ' || count(*) FROM borradas;
WITH borradas AS (
  DELETE FROM prolongaciones WHERE denuncia_id IN (SELECT id FROM demo_todas) RETURNING 1
)
SELECT 'Prolongaciones de los ensayos, deshechas: ' || count(*) FROM borradas;
DELETE FROM declaraciones_juradas WHERE denuncia_id IN (SELECT id FROM demo_ensayadas);
DELETE FROM denuncias WHERE id IN (SELECT id FROM demo_ensayadas);

ALTER TABLE declaraciones_juradas ENABLE TRIGGER trg_declaraciones_solo_insercion;
ALTER TABLE prolongaciones ENABLE TRIGGER trg_prolongaciones_solo_insercion;
ALTER TABLE cierres ENABLE TRIGGER trg_cierres_solo_insercion;
ALTER TABLE faltas ENABLE TRIGGER trg_faltas_solo_insercion;
ALTER TABLE claves_dispositivo ENABLE TRIGGER trg_claves_dispositivo_solo_insercion;
ALTER TABLE reportes_contenido ENABLE TRIGGER trg_reportes_contenido_solo_insercion;
ALTER TABLE ocultamientos_contenido ENABLE TRIGGER trg_ocultamientos_contenido_solo_insercion;

-- La definitiva exige dos personas distintas, y sus cierres ya no están.
DELETE FROM documentos_bloqueados
 WHERE usuario_id IN (SELECT id FROM users WHERE email LIKE '%@demo.bo')
    OR ci_hash IN (SELECT ci_hash FROM users WHERE email LIKE '%@demo.bo');
WITH reactivadas AS (
  UPDATE users SET estado_cuenta = 'ACTIVA'
   WHERE email LIKE '%@demo.bo' AND estado_cuenta = 'SUSPENDIDA'
  RETURNING 1
)
SELECT 'Cuentas suspendidas en un ensayo, reactivadas: ' || count(*) FROM reactivadas;

-- 3. Los casos de demostración, como recién firmados.
WITH renovadas AS (
  UPDATE denuncias d
     SET estado = CASE WHEN c.vencida THEN 'CADUCADA' ELSE 'ACTIVA' END,
         cerrada_en = NULL,
         prolongaciones = 0,
         expira_en = CASE
           WHEN c.vencida THEN least(d.expira_en, now())
           WHEN dj.vinculo_declarado = 'TERCERO_NO_FAMILIAR' THEN now() + interval '12 hours'
           ELSE now() + interval '24 hours'
         END
    FROM demo_casos c, declaraciones_juradas dj
   WHERE c.id = d.id
     AND dj.denuncia_id = d.id
     AND dj.tipo = 'original'
  RETURNING c.vencida
)
SELECT 'Casos de demostración difundiéndose otra vez: ' || count(*) FILTER (WHERE NOT vencida)
       || E'\nAlerta vencida (la del padre de Caro): ' || count(*) FILTER (WHERE vencida)
  FROM renovadas;

COMMIT;
SQL
