import { MigrationInterface, QueryRunner } from "typeorm";
import { createHash } from "crypto";
import {
    TEXTO_LEGAL_V5,
    VERSION_FOTOGRAFIA_MENOR,
    VERSION_SIN_REFERENCIAS_PENALES,
} from "../../declaraciones/texto-legal";

/**
 * Texto de la declaración v5, sin referencias penales (2026-12-18).
 *
 * Solo agrega la versión y la deja vigente. Las anteriores se quedan como
 * están, no vigentes: las declaraciones firmadas con ellas siguen verificando
 * contra su propio texto. Las nuevas se firman con la v5.
 */
export class DeclaracionSinReferenciasPenales1797685200000 implements MigrationInterface {
    name = 'DeclaracionSinReferenciasPenales1797685200000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Primero se retira la vigente, porque el índice permite solo una.
        const hash = createHash('sha256').update(TEXTO_LEGAL_V5, 'utf8').digest('hex');
        await queryRunner.query(`UPDATE "versiones_texto_legal" SET "vigente" = false WHERE "vigente" = true`);
        await queryRunner.query(
            `INSERT INTO "versiones_texto_legal" ("version", "texto", "hash_texto", "vigente")
             VALUES ($1, $2, $3, true)
             ON CONFLICT ("version") DO UPDATE SET "vigente" = true`,
            [VERSION_SIN_REFERENCIAS_PENALES, TEXTO_LEGAL_V5, hash],
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Vuelve a regir la v4. La v5 se borra solo si nadie firmó con ella; si
        // alguien lo hizo, queda —no vigente— porque su declaración la referencia.
        await queryRunner.query(`UPDATE "versiones_texto_legal" SET "vigente" = false WHERE "version" = $1`, [VERSION_SIN_REFERENCIAS_PENALES]);
        await queryRunner.query(`UPDATE "versiones_texto_legal" SET "vigente" = true WHERE "version" = $1`, [VERSION_FOTOGRAFIA_MENOR]);
        await queryRunner.query(
            `DELETE FROM "versiones_texto_legal" v
              WHERE v."version" = $1
                AND NOT EXISTS (SELECT 1 FROM "declaraciones_juradas" d WHERE d."version_texto_legal_id" = v."id")
                AND NOT EXISTS (SELECT 1 FROM "prolongaciones" p WHERE p."version_texto_legal_id" = v."id")`,
            [VERSION_SIN_REFERENCIAS_PENALES],
        );
    }

}
