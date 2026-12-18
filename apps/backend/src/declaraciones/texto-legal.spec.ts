import { createHash } from 'crypto';
import {
  TEXTO_LEGAL_V1,
  TEXTO_LEGAL_V2,
  TEXTO_LEGAL_V3,
  TEXTO_LEGAL_V4,
  TEXTO_LEGAL_V5,
  VERSION_SIN_REFERENCIAS_PENALES,
} from './texto-legal';
import {
  DIAS_SUSPENSION_TEMPORAL_POR_DEFECTO,
  MAX_PROLONGACIONES_POR_DEFECTO,
  PERSONAS_PARA_SUSPENSION_POR_DEFECTO,
} from '../config/denuncias.config';

const sha256 = (texto: string) => createHash('sha256').update(texto, 'utf8').digest('hex');

describe('Texto de la declaración jurada', () => {
  describe('las versiones publicadas no cambian', () => {
    // Cada hash está guardado en la base y en cada declaración firmada con esa
    // versión. Si uno de estos falla, alguien editó un texto publicado: esas
    // constancias dejarían de verificar. Se deshace el cambio y se publica una
    // versión nueva.
    it.each([
      ['v1', TEXTO_LEGAL_V1, '10a005f99e2ac3de3809d08089ba0c3016952e0106e82e480f94dfcb48b0f4de'],
      ['v2', TEXTO_LEGAL_V2, '1d8b3ca1d92a2fc957a4ad331ae03998509438c533d52407cdb3391b1002f094'],
      ['v3', TEXTO_LEGAL_V3, '5051db5d9995218625f1e786ff4c462a9a5d6fb04767ac4f3b6d3eeb39cb9a79'],
      ['v4', TEXTO_LEGAL_V4, '600b2762641081008b22b07dc72ffacf2d92585db5896c8b877484a129718a81'],
      ['v5', TEXTO_LEGAL_V5, '3aec5540b08f58c3fd812137d027f432f8684f06f3dfba7e26e93add51aa0898'],
    ])('la %s conserva su hash', (_version, texto, hash) => {
      expect(sha256(texto)).toBe(hash);
    });
  });

  describe('la v5, sin referencias penales', () => {
    it('es la quinta versión', () => {
      expect(VERSION_SIN_REFERENCIAS_PENALES).toBe('v5');
    });

    it('no menciona responsabilidad penal, delitos, leyes ni pruebas ante una autoridad', () => {
      expect(TEXTO_LEGAL_V5).not.toMatch(
        /penal|delito|legislaci[oó]n|\bley\b|art[ií]culo|juramento|prueba|probatori|juez|fiscal/i,
      );
    });

    it('dice que la declaración queda atribuida a quien la firma, sin verificar que sea cierta', () => {
      expect(TEXTO_LEGAL_V5).toMatch(/queda atribuida a mí/);
      expect(TEXTO_LEGAL_V5).toMatch(/la firmo desde mi teléfono, queda vinculada a mi documento registrado/);
      expect(TEXTO_LEGAL_V5).toMatch(/no puede modificarse después de firmarla/);
      expect(TEXTO_LEGAL_V5).toMatch(/no verifica que lo declarado sea cierto: lo atribuye/);
    });

    it('no le atribuye efectos legales a la constancia ni se presenta como denuncia ante una autoridad', () => {
      expect(TEXTO_LEGAL_V5).toMatch(/no le atribuye efectos legales propios/);
      expect(TEXTO_LEGAL_V5).toMatch(/no constituye una denuncia ante una autoridad/);
      expect(TEXTO_LEGAL_V5).toMatch(/no reemplaza la denuncia ante la Policía/);
    });

    it('las sanciones que nombra son las de la aplicación', () => {
      expect(TEXTO_LEGAL_V5).toMatch(/SANCIONES DE LA APLICACIÓN/);
      expect(TEXTO_LEGAL_V5).toMatch(/Recibiré una falta/);
      expect(TEXTO_LEGAL_V5).toMatch(/No podré volver a denunciar a esa persona/);
      expect(TEXTO_LEGAL_V5).toMatch(/suspendida de forma definitiva y mi documento quedará bloqueado/);
    });

    it('conserva palabra por palabra la cláusula de la fotografía de un menor de la v4', () => {
      const inicio = TEXTO_LEGAL_V4.indexOf('FOTOGRAFÍA DE UNA PERSONA MENOR DE EDAD');
      const fin = TEXTO_LEGAL_V4.indexOf('Declaro haber leído');
      const clausula = TEXTO_LEGAL_V4.slice(inicio, fin);

      expect(inicio).toBeGreaterThan(0);
      expect(TEXTO_LEGAL_V5).toContain(clausula);
    });

    it('nombra el vínculo una vez, con el marcador que la app reemplaza', () => {
      expect(TEXTO_LEGAL_V5.split('{{VINCULO}}')).toHaveLength(2);
    });

    it('los números que escribe son los del régimen que aplica el servidor', () => {
      // El texto firmado escribe los números con letras y no puede cambiar
      // después de publicarse. Si cambia un valor por defecto, esta prueba
      // falla: corresponde publicar otra versión con el número nuevo, no
      // editar la v5.
      const enLetras: Record<number, string> = {
        2: 'dos',
        3: 'tres',
        4: 'cuatro',
        5: 'cinco',
        6: 'seis',
        7: 'siete',
        8: 'ocho',
        9: 'nueve',
        10: 'diez',
      };

      expect(TEXTO_LEGAL_V5).toContain(
        `Durante ${enLetras[DIAS_SUSPENSION_TEMPORAL_POR_DEFECTO]} días no podré`,
      );
      expect(TEXTO_LEGAL_V5).toContain(
        `Si ${enLetras[PERSONAS_PARA_SUSPENSION_POR_DEFECTO]} personas distintas`,
      );
      expect(TEXTO_LEGAL_V5).toContain(
        `hasta ${enLetras[MAX_PROLONGACIONES_POR_DEFECTO]} veces`,
      );
    });
  });
});
