import { MigrationInterface, QueryRunner } from "typeorm";
import { createHash } from "crypto";
import { TEXTO_LEGAL_V4, VERSION_FOTOGRAFIA_MENOR } from "../../declaraciones/texto-legal";

/**
 * La fotografía de un menor, autorizada por quien lo representa (2026-12-18).
 *
 *  - `denuncias.fotografia_menor_autorizada`: quien denuncia activó «Difundir
 *    su fotografía». Falso en todas las existentes, que es lo que eran: hasta
 *    hoy la foto de un menor no se admitía. Entra en la fórmula 3 del sellado;
 *    las denuncias ya firmadas conservan la suya y siguen verificando.
 *  - Motivo de reporte `menor_sin_autorizacion`: la salida de la madre, el
 *    padre o el tutor real cuando otra persona difundió la foto.
 *  - Texto legal v4, con la cláusula de la autorización.
 */
export class FotografiaDeMenorAutorizada1797598800000 implements MigrationInterface {
    name = 'FotografiaDeMenorAutorizada1797598800000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "denuncias" ADD "fotografia_menor_autorizada" boolean NOT NULL DEFAULT false`);

        await queryRunner.query(`ALTER TABLE "reportes_contenido" DROP CONSTRAINT "chk_reportes_contenido_motivo"`);
        await queryRunner.query(`ALTER TABLE "reportes_contenido" ADD CONSTRAINT "chk_reportes_contenido_motivo" CHECK (((motivo)::text = ANY ((ARRAY['imagen_inapropiada'::character varying, 'contenido_ofensivo'::character varying, 'no_es_una_desaparicion'::character varying, 'menor_sin_autorizacion'::character varying, 'otro'::character varying])::text[])))`);

        // Primero se retira la vigente, porque el índice permite solo una.
        const hash = createHash('sha256').update(TEXTO_LEGAL_V4, 'utf8').digest('hex');
        await queryRunner.query(`UPDATE "versiones_texto_legal" SET "vigente" = false WHERE "vigente" = true`);
        await queryRunner.query(
            `INSERT INTO "versiones_texto_legal" ("version", "texto", "hash_texto", "vigente")
             VALUES ($1, $2, $3, true)
             ON CONFLICT ("version") DO UPDATE SET "vigente" = true`,
            [VERSION_FOTOGRAFIA_MENOR, TEXTO_LEGAL_V4, hash],
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Vuelve a regir la v3. La v4 se borra solo si nadie firmó con ella; si
        // alguien lo hizo, queda —no vigente— porque su declaración la referencia.
        await queryRunner.query(`UPDATE "versiones_texto_legal" SET "vigente" = false WHERE "version" = $1`, [VERSION_FOTOGRAFIA_MENOR]);
        await queryRunner.query(`UPDATE "versiones_texto_legal" SET "vigente" = true WHERE "version" = 'v3'`);
        await queryRunner.query(
            `DELETE FROM "versiones_texto_legal" v
              WHERE v."version" = $1
                AND NOT EXISTS (SELECT 1 FROM "declaraciones_juradas" d WHERE d."version_texto_legal_id" = v."id")`,
            [VERSION_FOTOGRAFIA_MENOR],
        );

        // Los reportes con el motivo nuevo son de solo inserción: no se pueden
        // reescribir, así que si los hay la restricción vieja no se puede volver
        // a poner. Se deja la nueva antes que borrar historia.
        const [{ hay }] = await queryRunner.query(
            `SELECT EXISTS (SELECT 1 FROM "reportes_contenido" WHERE "motivo" = 'menor_sin_autorizacion') AS hay`,
        );
        if (!hay) {
            await queryRunner.query(`ALTER TABLE "reportes_contenido" DROP CONSTRAINT "chk_reportes_contenido_motivo"`);
            await queryRunner.query(`ALTER TABLE "reportes_contenido" ADD CONSTRAINT "chk_reportes_contenido_motivo" CHECK (((motivo)::text = ANY ((ARRAY['imagen_inapropiada'::character varying, 'contenido_ofensivo'::character varying, 'no_es_una_desaparicion'::character varying, 'otro'::character varying])::text[])))`);
        }

        // Las fotos de menores que entraron con autorización no pueden quedarse
        // sin ella: el esquema anterior no las admite. Las denuncias firmadas
        // con la fórmula 3 dejan de verificar sin la columna: este `down` es
        // para desarrollo, no para una base con declaraciones reales.
        await queryRunner.query(`DELETE FROM "fotografias_denuncia" f USING "denuncias" d WHERE f."denuncia_id" = d."id" AND d."fotografia_menor_autorizada"`);
        await queryRunner.query(`ALTER TABLE "denuncias" DROP COLUMN "fotografia_menor_autorizada"`);
    }

}
